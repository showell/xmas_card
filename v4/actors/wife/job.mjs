// One piece of her kitchen work at one place: she walks there, what her
// hands hold coming with them (`carry`), turns to face its way, and her
// handwork there, planned whole once she stands there, plays out
// (hand_plan.mjs), its last frame kept (world/directions.mjs `keep`). Her
// kitchen jobs are each one of these (feeds_cat.mjs, clears_up.mjs, ...).
//
//   job(gait, spec) -> task(me, view, s, mem)
//     spec(me, view, s) -> { stance? [x, z] (none: where she stands), facing, via? [[x, z]] (on the way),
//       carry?(me) -> { hands [left, right] (world points, as she walks), bend? (her bend with them
//       there: standing, if it doesn't say), elbows? (her elbows' ways with them there, [left, right],
//       where her handwork starts), ...things (what they hold, where) }, moves(me, view) ->
//       hand_plan.mjs moves (from her hands as they come: carrying, else
//       hanging), free? (her left hand hangs free all through, at her side as she bends), holds?
//       (true: her hands stay where the last move leaves them, what they hold still in them), turns? (true:
//       her handwork starts as she turns to face its way, not after; with no `facing`, she stays as she
//       is; a number: as she comes round within that many radians of it), elbows? (her elbows' way as
//       her hands work: hands.mjs ELBOWS, out unless it says) }
//   play(me, mem, holds, heading?, elbow?) -> decision   the planned handwork's next frame (`mem.frames`, `mem.k`): her
//                            hands, bend, head and mouth, and what the frame carries
//   WALK                     her walking speed, m/s

import { followPath } from "../../pace/follow_path.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { wrap } from "../../world/ground.mjs";
import { handsPose, restOf, STANDING_BEND, PLANNED, ELBOWS } from "./hands.mjs";
import { handPlan } from "./hand_plan.mjs";

export const WALK = 1.1;

export function play(me, mem, holds = false, heading = me.heading, elbow) {
  const f = mem.frames[mem.k++], last = mem.k >= mem.frames.length;
  const { hands, bend, headTilt, events, sounds, mouth, elbows, ...things } = f;
  return { walk: { speed: 0, heading }, pose: { ...(last && !holds ? { hands: 0 } : handsPose(me, hands, elbows ?? elbow)), ...bend, headTilt, mouth: mouth ?? 0 }, poseRates: PLANNED, ...things, events: events ?? [], sounds: sounds ?? [], done: last, keep: last };
}

export const job = (gait, spec) => (me, view, s, mem) => {
  const j = (mem.spec = mem.spec ?? spec(me, view, s));
  const holding = () => {
    if (!j.carry) return { pose: { hands: 0, lean: 0, hip: 52, headTilt: 0 }, poseRates: PLANNED };
    const { hands, bend = STANDING_BEND, elbows, ...things } = j.carry(me);
    return { pose: { ...handsPose(me, hands, ELBOWS.down), ...bend, headTilt: 0.1 }, poseRates: PLANNED, ...things };
  };
  if (!mem.there && !j.stance) mem.there = true;
  if (!mem.there) {
    mem.points = mem.points ?? [...(j.via ?? []), j.stance];
    const out = followPath(me, mem.points, mem, WALK, gait);
    if (out.done) mem.there = true;
    else return { walk: out, ...holding() };
  }
  // (Her handwork waits till she faces its way, unless it says it `turns` as she does, or as she comes
  // round within that many radians of it.)
  if (!mem.facing && j.turns !== true) {
    const near = typeof j.turns === "number" && Math.abs(wrap(j.facing - me.heading)) < j.turns;
    if (!near && !turnedTo(me, j.facing, 0.03, 0.1)) return { walk: { speed: 0, heading: j.facing }, ...holding() };
    mem.facing = true;
  }
  if (!mem.frames) {
    const rest = restOf(me, STANDING_BEND), c = j.carry?.(me);
    mem.frames = handPlan(me, { hands: c ? c.hands : j.free ? [null, rest[1]] : rest, bend: c?.bend ?? STANDING_BEND, headTilt: c ? 0.1 : 0, elbows: c?.elbows }, j.moves(me, view));
    mem.k = 0;
  }
  return play(me, mem, j.holds, j.turns ? (j.facing ?? me.heading) : me.heading, j.elbows);
};
