// His body and pose numbers from a frame of a plan in the world's own
// frame (as drag_plan.mjs lists them: hips, feet, lean, hands and so on):
// his feet as his pose places them, his hips as low as his feet spread
// needs, and his arms solved from his shoulders (routine_arms.mjs).
//
//   poseFrom(f, t) -> { body: { x, z, heading, speed, yaw, odometer, physique }, pose }

import { inFrame } from "../../../world/body_frame.mjs";
import { PHYSIQUE, M, LEG } from "../lifting_body.mjs";
import { armsInto } from "../routine_arms.mjs";

const flat = ([x, z]) => [x, 0, z];
const same = (p) => p;

export function poseFrom(f, t) {
  const me = { x: f.hips[0], z: f.hips[1], heading: f.heading };
  const his = (p) => inFrame(me, p).map((v) => v / M);
  const spread = Math.max(...f.feet.map((q) => Math.hypot(q[0] - f.hips[0], q[1] - f.hips[1])));
  const legs = (Math.sqrt(Math.max(0, LEG * LEG - spread * spread)) / M) * 0.99, hip = Math.min(f.hip / M, legs);
  const pose = { hip, lean: f.lean, twist: 0, brace: 1, droop: 0, headTurn: 0, headTilt: 0.15, hands: 0 };
  pose.feet = f.feet.map((q, i) => { const v = his(flat(q)); return { dx: v[0], ds: v[2] - (i === 0 ? -1 : 1) * (PHYSIQUE.hipSpread + 1), lift: f.lift[i] / M }; });
  const body = { ...me, speed: f.speed ?? 0, yaw: 0, odometer: f.walked, physique: PHYSIQUE };
  armsInto(pose, body, { t, parked: same, his, df: f, reach: 1 });
  return { body, pose };
}
