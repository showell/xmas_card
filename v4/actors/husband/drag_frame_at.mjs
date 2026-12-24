// The drag's frames (drag_plan.mjs) played at any pace: frame k, a frame
// count; between two frames, played quicker, the two lerped (its sounds
// only on a frame itself; the tree's tip end, on the ground at both
// frames, on it between them too).
//
//   dragFrameAt(frames, k) -> frame

import { lowest } from "../../props/tree.mjs";
import { lerp } from "../../world/milestones.mjs";

const mix = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : typeof a === "number" ? lerp(a, b, u) : a);

export function dragFrameAt(DF, k) {
  const i = Math.min(DF.length - 1, Math.max(0, Math.floor(k + 1e-6))), u = Math.max(0, k - i);
  if (i === DF.length - 1 || u < 1e-6) return DF[i];
  const a = DF[i], b = DF[i + 1], out = { ...a, sounds: [] };
  for (const key of ["hips", "hip", "heading", "lean", "feet", "lift", "walked", "shoulders", "hands", "bends", "droop"]) out[key] = mix(a[key], b[key], u);
  out.tree = { ...a.tree, ...Object.fromEntries(["x", "y", "z", "heading", "pitch"].map((n) => [n, lerp(a.tree[n], b.tree[n], u)])) };
  out.tree.y -= Math.min(0, lowest(out.tree, () => 0));
  return out;
}
