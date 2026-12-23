// Reaching for something with his hand, as an athlete does it without
// thinking: he comes up as close as what he reaches for lets him stand,
// faces it, and bends no more than brings his hand there: his back first,
// as far as LEAN_MOST, then his knees too. Any routine's (scene decorating's:
// a ball low in its box, a branch's tip at his chest). Metres, in the world.
//
//   standFor(target, from, clear) -> { hips, heading }
//     target [x, y, z]; from [x, z], where he comes from; clear(hips, heading) -> bool, he may
//     stand there: his hips on the line from the target back toward `from`, as near it as he may
//   bendFor(hips, heading, feet, target, side) -> { hip, lean }   the least bend (hips' height,
//     metres; lean, radians) that brings hand `side` (0 left, 1 right) to `target`, his feet
//     where they are; throws if none does
//   clearOf(solids, margin) -> clear(hips, heading)   he may stand there: his legs (each a post from
//     his foot to his hips, his hips' too) apart from every one of `solids` (world/boxes.mjs) by `margin`
//   unwinds(side) -> +1 | -1   the way he turns on out of a reach with hand `side` (0 left, 1 right): a
//     reach brings that shoulder forward, twisting him the other way, and rising out of it he carries
//     on round that way (+1 to his right, -1 his left), unwinding into the turn (Steve 12-23: "We plan
//     our movements efficiently and use our momentum when leaning to carry us through a fairly graceful
//     rotation"); for walk_along.mjs `turning`
//   bendTime(a, b, handWay) -> seconds   from bend a to bend b ({ hip, lean }), his hand going
//     `handWay` metres, at his hurrying limits (limits.mjs HURRYING), eased (its peak 1.5 times its mean)

import { len, sub, add, mul } from "../../world/vectors.mjs";
import { rightOf } from "../../world/ground.mjs";
import { box, apart } from "../../world/boxes.mjs";
import { bodyAt, HIP, U, F, FOOT, legRoom } from "./lifting_body.mjs";
import { HURRYING } from "./limits.mjs";

// His hand reaches this far from his shoulder, a hair short of straight, metres; he bends his back
// as far as LEAN_MOST (radians) before his knees, and his hips come down to LOWEST at most.
const REACH = 0.93 * (U + F), LEAN_MOST = 0.9, LOWEST = 0.6 * HIP;

export function standFor(target, from, clear) {
  const t = [target[0], target[2]], d = [from[0] - t[0], from[1] - t[1]], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L];
  const heading = Math.atan2(-u[0], -u[1]);
  for (let s = 0; s <= L; s += 0.01) { const hips = [t[0] + u[0] * s, t[1] + u[1] * s]; if (clear(hips, heading)) return { hips, heading }; }
  throw new Error(`[reach] nowhere clear to stand between [${from.map((v) => v.toFixed(2))}] and what he reaches for`);
}

export function bendFor(hips, heading, feet, target, side) {
  const top = Math.min(HIP, legRoom(hips, feet));
  for (let hip = top; hip >= LOWEST - 1e-9; hip -= 0.01)
    for (let lean = 0; lean <= LEAN_MOST + 1e-9; lean += 0.01)
      if (len(sub(target, bodyAt(hips, heading, lean, hip).shoulders[side])) <= REACH) return { hip, lean };
  throw new Error(`[reach] [${target.map((v) => v.toFixed(2))}] is past his reach from [${hips.map((v) => v.toFixed(2))}], however he bends`);
}

// A leg's half thickness, metres (robot/figure.mjs draws limbs 10 of his units thick).
const LEG_HALF = 0.07;
export function clearOf(solids, margin) {
  const post = ([x, z]) => box([x, HIP / 2, z], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [LEG_HALF + margin, HIP / 2, LEG_HALF + margin]);
  return (hips, heading) => [hips, add(hips, mul(rightOf(heading), -FOOT)), add(hips, mul(rightOf(heading), FOOT))].every((p) => solids.every((s) => apart(post(p), s)));
}

export const unwinds = (side) => (side === 1 ? -1 : 1);

export const bendTime = (a, b, handWay) => 1.5 * Math.max(Math.abs(b.lean - a.lean) / HURRYING.lean, Math.abs(b.hip - a.hip) / HURRYING.hip, handWay / HURRYING.hand);
