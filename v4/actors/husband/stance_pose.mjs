// His body and pose numbers from where his hips and feet are in a plan's
// frame: his hips as low as his feet's spread needs (each leg no longer
// than it is), his feet where his pose places them, upright, his hands
// unheld (the caller solves his arms: routine_arms.mjs). One rule for
// both his routines: the tree on the lawn (tree_routine.mjs, its plans in
// the truck's frame) and bringing it in (bring_in/pose_from.mjs, the
// world's own).
//
//   stancePose(s) -> { body, pose, his }
//     s: { me: { x, z, heading } his place in the world; hips [x, z] and feet [[x, z], [x, z]] in the
//          plan's frame; hip, metres (null: standing straight); lean; lift [left, right], metres;
//          walked; speed; headTilt; toWorld: [x, z] of the plan -> [x, y, z] in the world }
//     his(p): a world point in his own frame, his units

import { inFrame } from "../../world/body_frame.mjs";
import { PHYSIQUE, STANDING_HIP, M, LEG } from "./lifting_body.mjs";

export function stancePose({ me, hips, feet, hip, lean, lift, walked, speed, headTilt, toWorld }) {
  const his = (p) => inFrame(me, p).map((v) => v / M);
  const spread = Math.max(...feet.map((f) => Math.hypot(f[0] - hips[0], f[1] - hips[1])));
  const legs = (Math.sqrt(Math.max(0, LEG * LEG - spread * spread)) / M) * 0.99;
  const pose = { hip: Math.min(hip === null ? STANDING_HIP : hip / M, legs), lean, twist: 0, brace: 1, droop: 0, headTurn: 0, headTilt, hands: 0 };
  pose.feet = feet.map((f, i) => { const q = his(toWorld(f)); return { dx: q[0], ds: q[2] - (i === 0 ? -1 : 1) * (PHYSIQUE.hipSpread + 1), lift: lift[i] / M }; });
  const body = { ...me, speed, yaw: 0, odometer: walked, physique: PHYSIQUE };
  return { body, pose, his };
}
