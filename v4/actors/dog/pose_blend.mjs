// The pose a dog is in, from his poses (poses.mjs): sitting; or standing
// blended toward lying by `pose.down`, and lying toward propped (up on his
// front legs, his back legs still folded) by `pose.rise`.
//
//   poseOf(o) -> a pose, shaped as POSES.stand (his own frame, metres)
//
// `o` is the dog's state ({ posture, pose }); `pose.down` and `pose.rise`
// run 0 to 1.

import { blend } from "../../world/blend.mjs";
import { POSES } from "./poses.mjs";

// How far down he is: `pose.down`, or else his posture's.
const downOf = (o) => o.pose.down ?? (o.posture === "lying" ? 1 : 0);

export function poseOf(o) {
  if (o.posture === "sit") return POSES.sit;
  const down = downOf(o), rise = o.pose.rise ?? 0, out = {};
  for (const k of Object.keys(POSES.stand)) {
    const base = blend(POSES.stand[k], POSES.lying[k], down);
    out[k] = rise > 0 ? blend(base, POSES.propped[k], rise) : base;
  }
  return out;
}
