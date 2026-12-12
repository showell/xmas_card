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

import { parseMoveRef } from "./machines.mjs";

export const REACTION_STEP_SECONDS = 1 / 60;
export const DOG_SHY_METRES_PER_SECOND = 0.8;
export const DOG_ALERT_METRES = 0.9;
export const DOG_WALL_MARGIN_METRES = 0.3;
// He scoots back only a little: never farther than this from where he lay.
export const DOG_SHY_MAX_METRES = 0.4;

// The machine a tumble event carries, or null for any other event: the one
// home of "which prop does this tumble carry" (a tumble makes exactly one
// move, its prop's to rest: events.mjs). Read by the shy, the fetch, the
// rest points, world(t) and the audit.
export function tumbleCarries(event) {
  if (event.law !== "tumble") return null;
  const entry = (event.moves ?? [])[0];
  const text = typeof entry === "string" ? entry : entry?.move;
  return typeof text === "string" ? parseMoveRef("director", `event "${event.name}"`, text).machine : null;
}

// The tumble events that carry each machine of a group: [{ machine, ev }].
export function tumblesOf(solved, group) {
  const out = [];
  for (const ev of solved.events.values()) {
    const machine = tumbleCarries(ev.event);
    if (machine !== null && group.includes(machine)) out.push({ machine, ev });
  }
  return out;
}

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
        // Fixtures are solid: a step that would take him into one isn't taken.
        if (!solved.plan.solidAt(q, start.heightMetres ?? 0)) p = q;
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

