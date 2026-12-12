// world(t): the snapshot of a solved story at story second t (architecture.md,
// layer 1), a pure function of the solved story and t, so any moment can be
// drawn on its own. It knows nothing of cameras, panes or frames. It shares
// nothing mutable with the plan or the solved story: every place and point
// in it is a frozen copy (the plan's marks, rooms and fixtures are frozen
// too), so a caller changing a snapshot changes no other.
//
//   worldAt(solved, t) -> { seconds, objects: Map(name -> object) }
//
// Every object of the inventory is in it:
//
//   actor    { kind: "actors", states: { machine: state }, place: { room, point },
//              facingRadians, event, gesture, face, hands: { total, free, holding: [props] } }
//   prop     { kind: "props", states, place: { room, point } | { inside, room, point }
//              | { opening, rooms, point } | { enclosure, room, point }, holder }
//   fixture  { kind: "fixtures", place: { room, point } }   (a room: its centre, and itself)
//
// An actor stands where its paths put it: on a path while walking it, at
// its end after, and at its first place's mark before any. It faces its
// path's heading, or the mark an event of its turns it to (`facing`),
// whichever came last; north (0) before either. Its event is the one it is
// in at t (the latest started, if several), and the gesture and face are
// that event's, by name; drawing them comes later. A prop stands at its
// state's mark, or, held, where its holder stands: `holder` is
// { actor, hands }, or { actor, mouth: true } in a mouth. A prop inside an enclosure stands at its centre. A door
// stands in its opening, or at the enclosure it shuts. One place machine per
// object keeps every prop in one place. While a tumble carries a prop (the
// tumble law), it is where the law puts it, with its height above the floor;
// a resting one is where its last tumble stopped (restingPoint, which the
// guards in events.mjs read too). An actor's path after a shy starts where
// the shy left it.
//
//   count(solved, group, states, t) -> how many of the group's machines are
//                                      in one of the states at t (machines.md 7.1)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { PATH_LAWS } from "./laws.mjs";
import { parseMoveRef, propsHeldBy } from "./machines.mjs";
import { sampleReaction, tumblesOf } from "./reactions.mjs";

// How near the dog an ornament rests to count as at his paws.
export const AT_THE_PAWS_METRES = 1.0;

function checkSeconds(solved, t) {
  if (typeof t !== "number" || !Number.isFinite(t) || t < 0) fail("director", `a story time is seconds from 0, got ${JSON.stringify(t)}`);
  if (solved.plan === null) fail("set and props", "world(t) places every object, so the story needs a floor plan");
}

const centreOfBox = (b) => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];

// Where an actor stands and faces at t: from the latest started of its
// paths, its shy reactions (sampled from their tables; `tables` defaults to
// the solved story's), and, for facing, its events' facing marks.
export function actorPose(solved, actor, t, tables = solved.reactions) {
  const { world, plan } = solved;
  const pm = world.placeMachineOf.get(actor);
  let point = pm ? plan.marks.get(pm.places.get(pm.initial)) : null, facing = 0;
  const mine = [...solved.events.values()].filter((ev) => ev.event.actor === actor && ev.startSeconds <= t).sort((p, q) => p.startSeconds - q.startSeconds);
  for (const ev of mine) {
    if (PATH_LAWS.includes(ev.event.law)) {
      const u = ev.law.lengthSeconds > 0 ? Math.min(1, (t - ev.startSeconds) / ev.law.lengthSeconds) : 1;
      const at = ev.law.at(u);
      point = at.point; facing = at.facingRadians;
    } else if (ev.event.law === "shy" && tables?.has(ev.name)) {
      const at = sampleReaction(tables.get(ev.name), t);
      point = at.point; facing = at.facingRadians;
    }
    if (ev.event.facing !== undefined) {
      const [x, z] = plan.marks.get(ev.event.facing);
      facing = Math.atan2(x - point[0], z - point[1]);
    }
  }
  return { point, room: point ? plan.roomAt(point) : null, facingRadians: facing };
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

// Whether an event moves a machine of `prop`.
function movesProp(world, ev, prop) {
  return (ev.event.moves ?? []).some((m) => world.machines.get(parseMoveRef("director", ev.name, typeof m === "string" ? m : m.move).machine).owner === prop);
}

// Where a resting prop stopped at t: its last tumble's rest point, or null
// if no tumble has carried it. `events` is the solved story's events.
export function restingPoint(world, events, prop, t) {
  const last = [...events.values()].filter((ev) => ev.event.law === "tumble" && ev.startSeconds <= t && movesProp(world, ev, prop)).sort((x, y) => x.startSeconds - y.startSeconds).pop();
  return last ? last.law.restPoint : null;
}

// Where a prop is at t, given its machines' states (`stateOf`) and where
// each actor stands (`placeOfActor(actor) -> { room, point }`): the one rule
// for a prop's place, read by world(t) and by the contact rule (contact.mjs).
// -> { place, holder }.
export function propPlace(solved, prop, stateOf, t, placeOfActor) {
  const { world, plan } = solved;
  const pm = world.propPlaceMachineOf.get(prop);
  let place, holder = null;
  if (pm.openStates !== null) {
    const hung = plan.doorPlace(pm), o = hung.opening;
    if (o) {
      const mid = (o.a + o.b) / 2;
      place = { opening: o.name, rooms: o.rooms, point: o.x !== undefined ? [o.x, mid] : [mid, o.z] };
    } else place = { enclosure: hung.enclosure.fixture, room: hung.enclosure.room, point: hung.enclosure.point };
  } else {
    const p = pm.places.get(stateOf(pm.name));
    if (typeof p === "string") place = { room: plan.roomAt(plan.marks.get(p)), point: plan.marks.get(p) };
    else if (p.inside !== undefined) { const e = plan.enclosures.get(p.inside); place = { inside: e.fixture, room: e.room, point: e.point }; }
    else if (p.resting) {
      // Where its last tumble stopped.
      const rest = restingPoint(world, solved.events, prop, t);
      if (!rest) fail("director", `${prop} is "${stateOf(pm.name)}", resting where it stopped, but no tumble has carried it`);
      place = { room: plan.roomAt(rest), point: rest };
    } else {
      holder = p.mouth ? { actor: p.heldBy, mouth: true } : { actor: p.heldBy, hands: p.hands };
      place = placeOfActor(p.heldBy);
    }
  }
  // While a tumble carries it, it is where its law puts it, and how high.
  for (const ev of solved.events.values()) {
    if (ev.event.law !== "tumble" || t < ev.startSeconds || t >= ev.endSeconds || !movesProp(world, ev, prop)) continue;
    const at = ev.law.at((t - ev.startSeconds) / ev.law.lengthSeconds);
    place = { room: plan.roomAt(at.point), point: at.point, heightMetres: at.heightMetres };
  }
  return { place, holder };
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
      kind: "actors", states: statesOf(actor), place: Object.freeze({ room: pose.room, point: Object.freeze([...pose.point]) }), facingRadians: pose.facingRadians,
      event: ev?.name ?? null, gesture: ev?.event.gesture ?? null, face: ev?.event.face ?? null,
      hands: { total, free: total - holding.reduce((n, h) => n + h.hands, 0), holding: holding.map((h) => h.prop) },
    }));
  }

  for (const prop of world.inventory.props) {
    const { place, holder } = propPlace(solved, prop, stateOf, t, (actor) => objects.get(actor).place);
    objects.set(prop, Object.freeze({ kind: "props", states: statesOf(prop), place: Object.freeze({ ...place, point: Object.freeze([...place.point]) }), holder: holder && Object.freeze(holder) }));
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
// The script supervisor's outcome check on the snapshots: at the story's
// end, every tumbled member of `group` lies within AT_THE_PAWS_METRES of
// `actor` where he lies (the knocked ornaments at the dog's paws, C3, F; the
// fetched one where he set it down). An outcome, not an aim: no law aims at
// it, so a miss is the director's blocking (the swat's aim, the dog's place).
export function checkRestNear(solved, spec) {
  const role = "script supervisor";
  refuseUnknownFields(role, "rest check", spec, ["group", "actor", "why"]);
  const group = solved.world.groups.get(spec.group);
  if (!group) fail(role, `rest check: "${spec.group}" isn't a group`);
  if (solved.world.inventory.kindOf(spec.actor) !== "actors") fail(role, `rest check: "${spec.actor}" isn't an actor`);
  if (typeof spec.why !== "string" || !spec.why.trim()) fail(role, "rest check: says why, citing the story");
  const tumbles = tumblesOf(solved, group);
  if (tumbles.length === 0) fail("director", `rest check: no member of "${spec.group}" tumbles, so none rests by ${spec.actor} (${spec.why})`);
  const end = worldAt(solved, solved.endSeconds);
  const at = end.objects.get(spec.actor).place.point;
  for (const { machine } of tumbles) {
    const [x, z] = end.objects.get(solved.world.machines.get(machine).owner).place.point, d = Math.hypot(x - at[0], z - at[1]);
    if (d > AT_THE_PAWS_METRES) fail("director", `rest check: ${machine} rests at [${x.toFixed(2)}, ${z.toFixed(2)}], ${d.toFixed(2)} m from ${spec.actor}, beyond ${AT_THE_PAWS_METRES} m (${spec.why})`);
  }
}
