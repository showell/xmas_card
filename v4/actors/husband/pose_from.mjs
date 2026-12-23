// His body and pose numbers from a frame of a plan in the world's own
// frame (as drag_plan.mjs lists them: hips, feet, lean, hands and so on):
// his stance (../stance_pose.mjs), and his arms solved from his shoulders
// (routine_arms.mjs).
//
//   poseFrom(f, t) -> { body: { x, z, heading, speed, yaw, odometer, physique }, pose }
//   speedOf(f, p) -> metres a second: his hips' way from frame p to frame f, along
//                    f's heading (backing, negative)

import { stancePose } from "./stance_pose.mjs";
import { armsInto } from "./routine_arms.mjs";
import { DT } from "../../world/clock.mjs";

const flat = ([x, z]) => [x, 0, z];
const same = (p) => p;
// His head tipped a little down, at his work, radians.
const HEAD_TILT = 0.15;

export function poseFrom(f, t) {
  const me = { x: f.hips[0], z: f.hips[1], heading: f.heading };
  const { body, pose, his } = stancePose({ me, hips: f.hips, feet: f.feet, hip: f.hip, lean: f.lean, lift: f.lift, walked: f.walked, speed: f.speed ?? 0, headTilt: HEAD_TILT, toWorld: flat });
  armsInto(pose, body, { t, parked: same, his, df: f, reach: 1 });
  return { body, pose };
}

export const speedOf = (f, p) => ((f.hips[0] - p.hips[0]) * Math.sin(f.heading) + (f.hips[1] - p.hips[1]) * Math.cos(f.heading)) / DT;
