// world(t): the snapshot of a solved story at story second t (architecture.md,
// layer 1), a pure function of the solved story and t, so any moment can be
// drawn on its own. It knows nothing of cameras, panes or frames.
//
//   worldAt(solved, t) -> { seconds, objects: Map(name -> object) }
//
// Every object of the inventory is in it:
//
//   actor    { kind: "actors", states: { machine: state }, place: { room, point },
//              facingRadians, event, gesture, face, hands: { total, free, holding: [props] } }
//   prop     { kind: "props", states, place: { room, point } | { opening, rooms, point }, holder }
//   fixture  { kind: "fixtures", place: { room, point } }   (a room: its centre, and itself)
//
// An actor stands where its paths put it: on a path while walking it, at
// its end after, and at its first place's mark before any. It faces its
// path's heading, or the mark an event of its turns it to (`facing`),
// whichever came last; north (0) before either. Its event is the one it is
// in at t (the latest started, if several), and the gesture and face are
// that event's, by name; drawing them comes later. A prop stands at its
// state's mark, or, held, where its holder stands: `holder` is
// { actor, hands }. A door stands in its opening. One place machine per
// object keeps every prop in one place. While a knock carries a prop (the
// knock law), it is where the law puts it, with its height above the floor.
//
//   count(solved, group, states, t) -> how many of the group's machines are
//                                      in one of the states at t (machines.md 7.1)

import { fail } from "./errors.mjs";
import { PATH_LAWS } from "./laws.mjs";
import { parseMoveRef, propsHeldBy } from "./machines.mjs";

function checkSeconds(solved, t) {
  if (typeof t !== "number" || !Number.isFinite(t) || t < 0) fail("director", `a story time is seconds from 0, got ${JSON.stringify(t)}`);
  if (solved.plan === null) fail("set and props", "world(t) places every object, so the story needs a floor plan");
}

const centreOfBox = (b) => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];

// Where an actor stands and faces at t.
function actorPose(solved, actor, t) {
  const { world, plan } = solved;
  const pm = world.placeMachineOf.get(actor);
  let point = pm ? plan.marks.get(pm.places.get(pm.initial)) : null;
  let facing = { seconds: -Infinity, radians: 0 };
  const facingEvents = [];
  for (const ev of solved.events.values()) {
    if (ev.event.actor !== actor || ev.startSeconds > t) continue;
    if (PATH_LAWS.includes(ev.event.law)) {
      const u = ev.law.lengthSeconds > 0 ? Math.min(1, (t - ev.startSeconds) / ev.law.lengthSeconds) : 1;
      const at = ev.law.at(u);
      point = at.point;
      if (ev.startSeconds >= facing.seconds) facing = { seconds: ev.startSeconds, radians: at.facingRadians };
    }
    if (ev.event.facing !== undefined) facingEvents.push(ev);
  }
  // Paths are walked one at a time, in order, so the last one started holds the point.
  for (const ev of facingEvents.sort((a, b) => a.startSeconds - b.startSeconds)) if (ev.startSeconds >= facing.seconds) {
    const [x, z] = plan.marks.get(ev.event.facing);
    facing = { seconds: ev.startSeconds, radians: Math.atan2(x - point[0], z - point[1]) };
  }
  return { point, room: point ? plan.roomAt(point) : null, facingRadians: facing.radians };
}

// The event an actor is in at t: the latest started that holds t.
function currentEvent(solved, actor, t) {
  let current = null;
  for (const ev of solved.events.values()) {
    if (ev.event.actor !== actor) continue;
    const holds = ev.law.lengthSeconds === 0 ? ev.startSeconds === t : ev.startSeconds <= t && t < ev.endSeconds;
    if (holds && (current === null || ev.startSeconds >= current.startSeconds)) current = ev;
  }
  return current;
}

export function worldAt(solved, t) {
  checkSeconds(solved, t);
  const { world, plan } = solved;
  const stateOf = (machine) => solved.stateAt(machine, t);
  const statesOf = (owner) => Object.fromEntries([...world.machines.values()].filter((m) => m.owner === owner).map((m) => [m.name, stateOf(m.name)]));
  const objects = new Map();

  for (const actor of world.inventory.actors) {
    const pose = actorPose(solved, actor, t);
    const ev = currentEvent(solved, actor, t);
    const holding = propsHeldBy(world, stateOf, actor);
    const total = world.inventory.meansOf(actor).hands;
    objects.set(actor, Object.freeze({
      kind: "actors", states: statesOf(actor), place: { room: pose.room, point: pose.point }, facingRadians: pose.facingRadians,
      event: ev?.name ?? null, gesture: ev?.event.gesture ?? null, face: ev?.event.face ?? null,
      hands: { total, free: total - holding.reduce((n, h) => n + h.hands, 0), holding: holding.map((h) => h.prop) },
    }));
  }

  for (const prop of world.inventory.props) {
    const pm = world.propPlaceMachineOf.get(prop);
    let place, holder = null;
    if (pm.openStates !== null) {
      const o = plan.openings.find((op) => op.door === pm);
      const mid = (o.a + o.b) / 2;
      place = { opening: o.name, rooms: o.rooms, point: o.x !== undefined ? [o.x, mid] : [mid, o.z] };
    } else {
      const p = pm.places.get(stateOf(pm.name));
      if (typeof p === "string") place = { room: plan.roomAt(plan.marks.get(p)), point: plan.marks.get(p) };
      else {
        holder = { actor: p.heldBy, hands: p.hands };
        place = objects.get(p.heldBy).place;
      }
    }
    // While a knock carries it, it is where its law puts it, and how high.
    for (const ev of solved.events.values()) {
      if (ev.event.law !== "knock" || t < ev.startSeconds || t >= ev.endSeconds) continue;
      if (!(ev.event.moves ?? []).some((m) => world.machines.get(parseMoveRef("director", ev.name, typeof m === "string" ? m : m.move).machine).owner === prop)) continue;
      const at = ev.law.at((t - ev.startSeconds) / ev.law.lengthSeconds);
      place = { room: plan.roomAt(at.point), point: at.point, heightMetres: at.heightMetres };
    }
    objects.set(prop, Object.freeze({ kind: "props", states: statesOf(prop), place, holder }));
  }

  for (const fixture of world.inventory.fixtures) {
    const box = plan.rooms.get(fixture) ?? plan.fixturePlaces.get(fixture);
    const room = plan.rooms.has(fixture) ? fixture : box.room;
    objects.set(fixture, Object.freeze({ kind: "fixtures", place: { room, point: centreOfBox(box) } }));
  }
  return Object.freeze({ seconds: t, objects });
}

export function count(solved, group, states, t) {
  const members = solved.world.groups.get(group);
  if (!members) fail("script supervisor", `count: "${group}" isn't a group`);
  if (!Array.isArray(states) || states.length === 0) fail("script supervisor", `count: states is a non-empty list, got ${JSON.stringify(states)}`);
  for (const s of states) if (!members.some((m) => solved.world.machines.get(m).states.has(s))) fail("script supervisor", `count: "${s}" is a state of no machine in group "${group}"`);
  if (typeof t !== "number" || !Number.isFinite(t) || t < 0) fail("director", `a story time is seconds from 0, got ${JSON.stringify(t)}`);
  return members.filter((m) => states.includes(solved.stateAt(m, t))).length;
}
