// The pose a dog is in, from his poses (poses.mjs): sitting; or standing
// blended toward lying by `pose.down`, and lying toward propped (up on his
// front legs, his back legs still folded) by `pose.rise`.

import { POSES } from "./poses.mjs";

const lerp = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => {
  if (typeof a === "number") return lerp(a, b, k);
  return a.map((v, i) => blend(v, b[i], k));
};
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
