// Reactions that aren't closed form: the dog shying away from the ornaments
// during the strike (characters.md, the dog 4). Where he steps depends on
// where the ornaments were a moment before, so his motion is simulated, once,
// when the story is solved, at a fixed time step and with no randomness; the
// trajectory is stored as a table, and world(t) samples it, so any frame is
// still drawn on its own.
//
// The shy lasts until the last ornament of its group comes to rest (laws.mjs).
// Each step, the dog steps away from the nearest ornament still moving (one
// of the group his shy event names, between its tumble's start and rest) if
// it is within his alert distance, at his own speed, staying inside his
// room, out of every fixture, and within a short scoot of where he lay. He faces the nearest ornament that has been swatted.
//
// The ornaments ending at his paws is an outcome, not an aim: the script
// supervisor checks it afterward on the snapshots (checkRestNear, in
// snapshot.mjs).
//
//   simulateReactions(solved, poseAt) -> Map(shy event name -> { stepSeconds, startSeconds, points, facings })
//   sampleReaction(table, t) -> { point, facingRadians } at the last step at or before t
//   checkShyArgs(world, e) -> a shy event's args name a group, and its actor has a place
//   shyUntil(world, byName, e, startSeconds, solveEvent) -> when the shy ends
//   shiesBeforePaths(byName) -> the shies a later path of the same actor starts from

import { fail, refuseUnknownFields } from "./errors.mjs";
import { PATH_LAWS } from "./laws.mjs";
import { solidAt, solidsAt } from "./physics.mjs";
import { tumbleCarries, tumblesOf } from "./tumbles.mjs";

const ROLE = "director";

export const REACTION_STEP_SECONDS = 1 / 60;
export const DOG_SHY_METRES_PER_SECOND = 0.8;
export const DOG_ALERT_METRES = 0.9;
export const DOG_WALL_MARGIN_METRES = 0.3;
// He scoots back only a little: never farther than this from where he lay.
export const DOG_SHY_MAX_METRES = 0.4;

const pointOfTumble = (ev, t) => ev.law.at((t - ev.startSeconds) / ev.law.lengthSeconds).point;

// `poseAt(actor, t)` gives where the actor stands as the step starts.
export function simulateReactions(solved, poseAt) {
  const tables = new Map();
  const shies = [...solved.events.values()].filter((ev) => ev.event.law === "shy").sort((a, b) => a.startSeconds - b.startSeconds);
  for (const ev of shies) {
    const group = solved.world.groups.get(ev.event.args.awayFrom);
    const tumbles = tumblesOf(solved, group);
    const start = poseAt(ev.event.actor, ev.startSeconds, tables);
    const room = solved.plan.rooms.get(solved.plan.roomAt(start.point));
    // Whole steps that end within the shy: the table never runs past it, so
    // the sample just before its end is its last point.
    const steps = Math.floor(ev.law.lengthSeconds / REACTION_STEP_SECONDS + 1e-9);
    let p = start.point, facing = start.facingRadians;
    const points = [p], facings = [facing];
    for (let i = 1; i <= steps; i++) {
      const t = ev.startSeconds + (i - 1) * REACTION_STEP_SECONDS;
      let nearestMoving = null, nearestSeen = null;
      for (const { ev: tv } of tumbles) {
        if (t < tv.startSeconds) continue;
        const q = t < tv.endSeconds ? pointOfTumble(tv, t) : tv.law.restPoint;
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (!nearestSeen || d < nearestSeen.d) nearestSeen = { q, d };
        if (t < tv.endSeconds && (!nearestMoving || d < nearestMoving.d)) nearestMoving = { q, d };
      }
      if (nearestMoving && nearestMoving.d < DOG_ALERT_METRES && nearestMoving.d > 0) {
        const step = DOG_SHY_METRES_PER_SECOND * REACTION_STEP_SECONDS;
        const x = p[0] + ((p[0] - nearestMoving.q[0]) / nearestMoving.d) * step, z = p[1] + ((p[1] - nearestMoving.q[1]) / nearestMoving.d) * step;
        const m = DOG_WALL_MARGIN_METRES;
        let q = [Math.min(room.x1 - m, Math.max(room.x0 + m, x)), Math.min(room.z1 - m, Math.max(room.z0 + m, z))];
        const off = Math.hypot(q[0] - start.point[0], q[1] - start.point[1]);
        if (off > DOG_SHY_MAX_METRES) q = [start.point[0] + ((q[0] - start.point[0]) / off) * DOG_SHY_MAX_METRES, start.point[1] + ((q[1] - start.point[1]) / off) * DOG_SHY_MAX_METRES];
        // Solids are solid (physics.mjs): a step that would take him into one isn't taken.
        const solids = solidsAt(solved.world, solved.plan, (machine) => solved.stateAt(machine, t));
        if (!solidAt(solids, [q[0], q[1], start.heightMetres ?? 0])) p = q;
      }
      if (nearestSeen && nearestSeen.d > 0) facing = Math.atan2(nearestSeen.q[0] - p[0], nearestSeen.q[1] - p[1]);
      points.push(p); facings.push(facing);
    }
    tables.set(ev.name, Object.freeze({ stepSeconds: REACTION_STEP_SECONDS, startSeconds: ev.startSeconds, points: Object.freeze(points), facings: Object.freeze(facings) }));
  }
  return tables;
}

export function sampleReaction(table, t) {
  const i = Math.max(0, Math.min(table.points.length - 1, Math.floor((t - table.startSeconds) / table.stepSeconds + 1e-9)));
  return { point: table.points[i], facingRadians: table.facings[i] };
}


// The dog stops retreating when the last ornament of his shy's group comes
// to rest (characters.md, the dog 5): the latest end of the group's tumbles.
export function shyUntil(world, byName, e, startSeconds, solveEvent) {
  const label = `event "${e.name}"`, group = e.args?.awayFrom;
  const members = world.groups.get(group) ?? [];
  let last = null;
  for (const other of byName.values()) {
    if (members.includes(tumbleCarries(other))) last = Math.max(last ?? -Infinity, solveEvent(other.name).endSeconds);
  }
  if (last === null) fail(ROLE, `${label}: shies from "${group}" until the last of it comes to rest, but none of it tumbles`);
  if (!(last > startSeconds)) fail(ROLE, `${label}: starts at ${startSeconds.toFixed(3)} s, when the last of "${group}" has already come to rest (${last.toFixed(3)} s); he shies only while they move`);
  return last;
}

// The shies an actor's later path starts from, in the story's order.
export function shiesBeforePaths(byName) {
  const lastShyOf = new Map(), out = new Set();
  for (const e of byName.values()) {
    if (e.law === "shy") lastShyOf.set(e.actor, e.name);
    else if (PATH_LAWS.includes(e.law)) {
      if (lastShyOf.has(e.actor)) out.add(lastShyOf.get(e.actor));
      lastShyOf.delete(e.actor);
    }
  }
  return out;
}

// A shy event's args: { awayFrom: group }; its actor has a place machine.
export function checkShyArgs(world, e) {
  refuseUnknownFields(ROLE, `event "${e.name}", its args`, e.args ?? {}, ["awayFrom"]);
  if (!world.groups.has(e.args?.awayFrom)) fail(ROLE, `event "${e.name}": shies away from ${JSON.stringify(e.args?.awayFrom)}, which isn't a group`);
  if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} shies but has no place machine`);
}
