// Walking on the floor plan: each path's args resolved from its marks, from
// where its actor stands; the path's crossings of openings, timed; and the
// floor plan's rules on the solved story (one path at a time, no wall
// crossed, no solid entered, carried props fit, doors open where crossed and
// swung from beside them, a drive only at the wheel, and a place move ends
// inside its new place).
//
//   resolvePaths(world, plan, byName, resolved, restOf, known) -> { resolved, choices }
//   timedCrossings(plan, solvedEvent) -> [{ opening, seconds, from, into }]
//   checkPlaceMoves(world, plan, times, moves) -> a path's last place move ends inside its region
//   checkWalking(world, plan, times, stateBefore)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { MARK_PATH_LAWS, PATH_LAWS } from "./laws.mjs";
import { parseMoveRef } from "./machines.mjs";
import { outsidePlace, pathSolid, placeRegion, propsCarriedBy, propsHeldBy, solidsAt, standsOn } from "./physics.mjs";
import { resolveDeedStep } from "./deed.mjs";
import { checkShyArgs } from "./reactions.mjs";
import { resolveFling } from "./tumbles.mjs";

const ROLE = "director";

// The paths: each path event's args resolved from its marks, from where
// its actor stands: the end of its last path, or where its last shy left it
// (`known.shyEnds`, from the shy simulation: solveStory solves again once it
// is known), or its first place's mark. The dog's deed (deed.mjs) is resolved
// here too, in the story's order, from where the tumbles leave the ornaments
// (`restOf`, their rest points, time-free) and where he sets the fetched one
// down: `choices`, event name -> the machine its query chose. `resolved`
// comes in holding the tumbles' args (tumbles.mjs) and goes out with every
// path's too.
export function resolvePaths(world, plan, byName, resolved, restOf, { shyEnds, floorProps, lieSolids }) {
  const choices = new Map();
  for (const e of byName.values()) {
    if ("facing" in e && !plan.marks.has(e.facing)) fail(ROLE, `event "${e.name}": faces "${e.facing}", which isn't a mark of the floor plan`);
    if ("facing" in e && !world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} faces a mark but has no place machine`);
  }
  for (const e of byName.values()) if (e.law === "shy") checkShyArgs(world, e);
  const standsAt = new Map();
  for (const [actor, m] of world.placeMachineOf) standsAt.set(actor, plan.marks.get(m.places.get(m.initial)));
  const ctx = { world, plan, restOf, standsAt, resolved, choices, floorProps, lieSolids, taken: new Set(), fetchedBy: new Map(), placedAt: new Map() };
  for (const e of byName.values()) {
    if (e.law === "shy" && shyEnds.has(e.name)) standsAt.set(e.actor, shyEnds.get(e.name));
    if (e.law === "fling") { resolveFling(ctx, e); continue; }
    if (!PATH_LAWS.includes(e.law) && e.law !== "set down") continue;
    const label = `event "${e.name}"`;
    if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `${label}: ${e.actor} walks a path but has no place machine`);
    const args = e.args ?? {};
    if (resolveDeedStep(ctx, e, label, args)) continue;
    if (!MARK_PATH_LAWS.includes(e.law)) continue;
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["to"]);
    if (!Array.isArray(args.to) || args.to.length === 0) fail(ROLE, `${label}: a path's args are { to: [marks] }`);
    const points = args.to.map((mark) => {
      if (!plan.marks.has(mark)) fail(ROLE, `${label}: its path names "${mark}", which isn't a mark of the floor plan`);
      // Nothing flies: every mark a path walks to is one to stand on (physics.mjs).
      if (standsOn(plan, plan.marks.get(mark)) === null) fail(ROLE, `${label}: its path walks to "${mark}", ${plan.marks.get(mark)[2]} m up, on no surface; nothing flies: an actor stands on the floor or a surface the plan gives`);
      return plan.marks.get(mark);
    });
    resolved.set(e.name, { path: [standsAt.get(e.actor), ...points] });
    standsAt.set(e.actor, points[points.length - 1]);
  }
  return { resolved, choices };
}

// A path event's crossings of openings, timed: { opening, seconds, into }.
export function timedCrossings(plan, solvedEvent) {
  const { law, startSeconds } = solvedEvent;
  let room = plan.roomAt(law.path.points[0]);
  return plan.openingCrossings(law.path).map(({ opening, metres }) => {
    const into = opening.rooms.find((r) => r !== room);
    const out = { opening, seconds: startSeconds + (metres / law.path.lengthMetres) * law.lengthSeconds, from: room, into };
    room = into;
    return out;
  });
}

// Carried size through openings: everything the walker carries at a
// crossing, held or worn (physics.mjs propsCarriedBy), has a width in its
// state then (machines.mjs, `widths`), and it fits the opening's span. The
// opened tree is wider than the front door, so it jams, in his arms or on his back.
export function checkCarriedFits(world, label, actor, crossing, stateBefore) {
  const { opening, seconds } = crossing;
  const openingMetres = opening.b - opening.a;
  for (const prop of propsCarriedBy(world, (name) => stateBefore(name, seconds), actor)) {
    const wm = world.widthMachineOf.get(prop);
    if (!wm) fail("set and props", `${label}: ${actor} carries ${prop} through the ${opening.name}, but ${prop} has no width; give one of its machines widths`);
    const state = stateBefore(wm.name, seconds), metres = wm.widths.get(state);
    if (metres > openingMetres) fail(ROLE, `${label}: ${actor} carries ${prop} through the ${opening.name} at ${seconds.toFixed(3)} s, but ${prop} is ${metres} m wide (${wm.name}: ${state}) and the ${opening.name} is ${openingMetres} m wide; it jams`);
  }
}

// The floor plan's rules on the solved story: one path (or shy) at a time per actor,
// no wall crossed, no fixture entered, carried props fit the openings they
// pass, doors open where crossed, and doors swung from beside them. Each
// reads the world as it stood just before its moment, like a guard
// (`stateBefore`): a door swung shut at the very moment of a crossing is
// already in his way. (A path's rooms match its actor's place by construction: every
// crossing carries a place move, and every place move a crossing.)
export function checkWalking(world, plan, times, stateBefore) {
  const lastPathOf = new Map();
  for (const t of times.values()) {
    if (!PATH_LAWS.includes(t.event.law) && t.event.law !== "shy") continue;
    const last = lastPathOf.get(t.event.actor);
    if (last && t.startSeconds < last.endSeconds) fail(ROLE, `event "${t.name}": starts at ${t.startSeconds.toFixed(3)} s, before ${t.event.actor}'s ${last.event.law === "shy" ? "shy" : "path"} "${last.name}" ends at ${last.endSeconds.toFixed(3)} s; an actor walks one path at a time, in the story's order`);
    lastPathOf.set(t.event.actor, t);
  }
  for (const t of times.values()) {
    const { name, event, law, startSeconds } = t, label = `event "${name}"`;
    if (PATH_LAWS.includes(event.law)) {
      // Only a driver drives: a drive goes at a vehicle's pace, so its actor
      // holds the vehicle in both hands (the wheel) as it starts.
      if (event.law === "drive" && !propsHeldBy(world, (m) => stateBefore(m, startSeconds), event.actor).some((h) => h.hands === 2)) fail(ROLE, `${label}: ${event.actor} drives, but holds no vehicle in both hands at the wheel as it starts; only a driver goes at a drive's pace`);
      const walls = plan.wallsCrossed(law.path);
      if (walls.length > 0) fail(ROLE, `${label}: its path crosses the ${walls[0].room}'s wall at ${walls[0].x !== undefined ? `x ${walls[0].x}` : `z ${walls[0].z}`}`);
      const solid = pathSolid(solidsAt(world, plan, (name) => stateBefore(name, startSeconds)), law.path.points);
      if (solid) fail(ROLE, `${label}: its path runs through the ${solid}; solids are solid, so walk around it`);
      for (const c of timedCrossings(plan, t)) {
        checkCarriedFits(world, label, event.actor, c, stateBefore);
        if (c.opening.door === null) continue;
        const state = stateBefore(c.opening.door.name, c.seconds);
        if (!c.opening.door.openStates.has(state)) fail(ROLE, `${label}: crosses the ${c.opening.name} at ${c.seconds.toFixed(3)} s, while ${c.opening.door.name} is "${state}"`);
      }
    }
    const doors = (event.moves ?? []).map((m) => parseMoveRef(ROLE, label, typeof m === "string" ? m : m.move).machine).filter((m) => world.machines.get(m).openStates !== null);
    for (const door of doors) {
      if (event.law !== "swing") fail(ROLE, `${label}: moves the door ${door}, which moves only by a character's swing (law "swing")`);
      const hung = plan.doorPlace(world.machines.get(door));
      const beside = hung.opening ? { name: hung.opening.name, rooms: hung.opening.rooms } : { name: hung.enclosure.fixture, rooms: [hung.enclosure.room] };
      const placeMachine = world.placeMachineOf.get(event.actor);
      const room = placeMachine ? plan.roomOfPlace(placeMachine, stateBefore(placeMachine.name, startSeconds)) : null;
      if (!beside.rooms.includes(room)) fail(ROLE, `${label}: ${event.actor} swings ${door} from ${room ? `the ${room}` : "nowhere on the plan"}, not from beside the ${beside.name} (the ${beside.rooms.join(" or the ")})`);
    }
  }
}

// One source of truth for an actor's place: a path's last place move leaves
// the body, at the path's end, inside its new state's region (physics.mjs
// placeRegion; the audit holds it at every sample the actor is at rest).
export function checkPlaceMoves(world, plan, times, moves) {
  for (const { name, event, law } of times.values()) {
    if (!PATH_LAWS.includes(event.law)) continue;
    const pm = world.placeMachineOf.get(event.actor);
    const placeMoves = moves.filter((mv) => mv.event.name === name && world.machines.get(mv.machine) === pm);
    if (placeMoves.length === 0) continue;
    const lastMove = placeMoves[placeMoves.length - 1], end = law.at(1);
    const off = outsidePlace(plan, placeRegion(plan, pm, lastMove.to), end);
    if (off) fail(ROLE, `event "${name}": ${lastMove.key}, but its path ends at [${end.point.map((v) => v.toFixed(2)).join(", ")}], ${off}; a place state holds where the body is, so walk to "${pm.places.get(lastMove.to)}" or make no place move`);
  }
}
