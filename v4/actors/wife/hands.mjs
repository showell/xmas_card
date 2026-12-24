// Her hands where she puts them, as her rig takes them (world/robot_pose.mjs:
// her pose's `hands` 1, each hand a point of her own frame, her units, 100 to
// the metre times her scale: size.mjs), and the least bend that brings them there: her back first, as
// far as LEAN_MOST, then her knees too, her hips down to LOWEST. A hand is a
// world point [x, y, z], metres, or null, hanging. She reaches no further
// than ARM from her shoulder, a hair short of straight (her rig would draw a
// robot's forearm longer: world/robot_rig.mjs FOREARM_REACH; her plans don't
// lean on it).
//
//   ARM                                   her reach, metres
//   toWorld(me, [f, u, s]) -> [x, y, z]   a point of her own frame (forward, up, right) in the world
//   handsPose(me, [left, right], elbow?) -> pose numbers   her hands at those points (null: hanging),
//                                         her elbows the way `elbow` says (ELBOWS; out if not given; a
//                                         pair [left, right], each its own way)
//   ELBOWS                                { down, out }
//   bendFor(me, [left, right]) -> { lean, hip }   the least bend that reaches them; throws if none does
//   restOf(me, bend) -> [left, right]     where her hands hang, bent so (where a plan ends, so her rig's
//                                         own hanging takes over where the plan left them)
//   PLANNED                               pose rates for numbers a plan moves itself (no easing)

import { robotPose } from "../../world/robot_pose.mjs";
import { armsOf } from "../../world/robot_rig.mjs";
import { inFrame } from "../../world/body_frame.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { len, sub } from "../../world/vectors.mjs";
import { SCALE } from "./size.mjs";

// Her units to the metre.
const UNITS = 100 / SCALE;

export const ARM = ((SIZE.upper + SIZE.fore) / UNITS) * 0.97;
// Her hips' height standing (her rig's), and as low as she bends them, her units; her back's most lean, radians.
const STANDING = 52, LOWEST = 40, LEAN_MOST = 0.7;
// Which way her elbows go, [forward, up, out]: down by her sides and a little back, carrying
// something as she walks (out, walking along a counter, one would catch it); out to her sides,
// level and a little back, working over a counter (lower, a forearm reaching over a worktop would
// dip into it).
export const ELBOWS = { down: [-0.3, -1, 0.25], out: [-0.3, 0, 1] };
export const PLANNED = Object.fromEntries(["hands", "lean", "hip", "headTilt", "mouth", ...[0, 1].flatMap((i) => ["x", "y", "s", "ex", "ey", "es"].map((k) => `h${i}${k}`))].map((k) => [k, Infinity]));

export const toWorld = (me, [f, u, s]) => { const dx = Math.sin(me.heading), dz = Math.cos(me.heading); return [me.x + f * dx + s * dz, u, me.z + f * dz - s * dx]; };

const armsAt = (me, { lean, hip }) => { const o = { x: me.x, z: me.z, heading: me.heading, speed: 0, odometer: 0, pose: { lean, hip, hands: 0 } }; return armsOf(o, robotPose("wife", o, SCALE), SCALE); };

export function handsPose(me, hands, elbow = ELBOWS.out) {
  const pose = { hands: 1 };
  hands.forEach((h, i) => {
    if (!h) { Object.assign(pose, { [`h${i}free`]: 1 }); return; }
    const [f, u, s] = inFrame(me, h);
    const [ef, eu, es] = Array.isArray(elbow[0]) ? elbow[i] : elbow, side = i === 0 ? -1 : 1;
    Object.assign(pose, { [`h${i}x`]: f * UNITS, [`h${i}y`]: -u * UNITS, [`h${i}s`]: s * UNITS, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: ef, [`h${i}ey`]: eu, [`h${i}es`]: es * side, [`h${i}elbow`]: null });
  });
  return pose;
}

export function bendFor(me, hands) {
  const reaches = (lean, hip) => { const arms = armsAt(me, { lean, hip }); return hands.every((h, i) => !h || len(sub(h, arms[i].shoulder)) <= ARM); };
  // (At each height of her hips, her deepest lean first: if even that doesn't reach, lower; else the
  // least lean that does, by hundredths, found in tenths and then hundredths.)
  for (let hip = STANDING; hip >= LOWEST; hip -= 1) {
    if (!reaches(LEAN_MOST, hip)) continue;
    let lean = 0;
    while (lean + 0.1 <= LEAN_MOST && !reaches(lean, hip)) lean += 0.1;
    for (let back = Math.max(0, lean - 0.09); back <= lean + 1e-9; back += 0.01) if (reaches(back, hip)) return { lean: Number(back.toFixed(2)), hip };
    return { lean: Number(LEAN_MOST.toFixed(2)), hip };
  }
  throw new Error(`[wife] standing at [${me.x.toFixed(2)}, ${me.z.toFixed(2)}], her hands' marks are past her reach however she bends`);
}

export const restOf = (me, bend) => armsAt(me, bend).map((a) => a.hand);
export const STANDING_BEND = { lean: 0, hip: STANDING };
