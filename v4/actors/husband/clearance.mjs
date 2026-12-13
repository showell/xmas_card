// Where his body fits, worked out from his body (docs/depth-order.md): his
// hull (draw/hulls.mjs, from his rig) in a pose, at a place, against the
// solids round him (the truck's parts, the tree on the ground). Every
// spot he goes to close to a solid is found this way, so the sim's check
// (world/solids.mjs) can't find him in it.
//
//   bodyAt(me, pose, at, heading, parts?) -> [solid]   his pieces, posed `pose`
//     (pose numbers over his own), standing at `at` ([x, z]) facing
//     `heading`; `parts` keeps only the pieces whose names match it
//   clearOf(pieces, solids) -> boolean     no piece passes into any solid
//   backOff(fits, most, step) -> metres     the least distance, in `step`s up
//     to `most`, at which fits(d) holds; throws if none does
//   walkingHalfWidth(me) -> metres         how far to either side of his
//     middle any part of him reaches as he walks, his arms swinging
//   standingHalfWidth(me) -> metres        the same, standing, his arms at his sides
//   walkingReachAhead(me, above) -> metres  how far ahead his legs reach as he
//     walks, above `above` metres from the ground

import { apart } from "../../world/boxes.mjs";
import { robotHull } from "../../draw/hulls.mjs";
import { robotPose } from "../../draw/figures.mjs";
import { SCALE } from "./size.mjs";

export function bodyAt(me, pose, at, heading, parts = /./) {
  const o = { ...me, x: at[0], z: at[1], heading, speed: 0, pose: { ...me.pose, ...pose } };
  return robotHull(o, robotPose("husband", o, SCALE), SCALE).filter((p) => parts.test(p.name));
}

export const clearOf = (pieces, solids) => pieces.every((p) => solids.every((s) => apart(p, s)));

export function backOff(fits, most, step = 0.01) {
  for (let d = 0; d <= most + 1e-9; d += step) if (fits(d)) return d;
  throw new Error(`[husband] nowhere within ${most} m does he fit`);
}

// A stride's phases, walking: he swings his arms and legs with his odometer.
const STRIDE = 1.6, PHASES = 12;
// His hull's corners over a stride, standing at the origin facing north.
function strideCorners(me) {
  const out = [];
  for (let i = 0; i < PHASES; i++) {
    const o = { ...me, x: 0, z: 0, heading: 0, speed: 1.5, odometer: (STRIDE * i) / PHASES, pose: { ...me.pose, hands: 0 } };
    for (const p of robotHull(o, robotPose("husband", o, SCALE), SCALE)) out.push(...p.pts.map((q) => ({ q, name: p.name })));
  }
  return out;
}
export const walkingHalfWidth = (me) => Math.max(...strideCorners(me).map(({ q }) => Math.abs(q[0])));
// How far to either side of his middle he reaches standing, his arms at his sides.
export const standingHalfWidth = (me) => Math.max(...bodyAt(me, { hands: 0 }, [0, 0], 0).flatMap((p) => p.pts.map((q) => Math.abs(q[0]))));
// How far ahead of his middle his legs reach as he walks, above `above`
// metres from the ground (a bumper's underside: his toes go under it).
export const walkingReachAhead = (me, above) => Math.max(...strideCorners(me).filter(({ q, name }) => /thigh|shin/.test(name) && q[1] > above).map(({ q }) => q[2]));
