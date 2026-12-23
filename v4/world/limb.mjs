// A limb of two bones, any body's (an arm: upper arm and forearm; a leg:
// thigh and shin), from its root to its end, the joint between solved so
// each bone keeps its length. The robots' rig draws with it
// (draw/robot/rig.mjs), and the husband's plans place his elbows with it
// (husband/pull_plan.mjs, slide_off_plan.mjs, routine_arms.mjs). Lengths and
// points are in the caller's units (the rig's art units, the plans' metres).
//
//   twoBone(root, end, l1, l2, hint, most?) -> { joint, end }   points [x, y, z]
//     the joint goes out toward `hint` (a direction), square to the line from root to end.
//     An end further than `most` from the root is reached toward, the limb stopping there
//     (`end` the point it reaches); with no `most`, an end past the limb's length throws.
//   planar(a, b, l1, l2, bend) -> { joint, end }   the same in a plane, points { x, y }: `bend`
//     +1 or -1 picks which side the joint goes; an end out of reach is reached toward, the
//     limb stopping half a unit short of straight (the rig's legs)

import { clamp } from "./numbers.mjs";
import { add, sub, mul, dot, len, unit } from "./vectors.mjs";

export function twoBone(root, end, l1, l2, hint, most) {
  let v = sub(end, root), d = len(v), reached = end;
  if (most === undefined) {
    if (d > l1 + l2) throw new Error(`[limb] its end ${d.toFixed(2)} from its root: past its reach (${(l1 + l2).toFixed(2)})`);
  } else if (d > most) { v = v.map((x) => (x * most) / d); d = most; reached = add(root, v); }
  d = Math.max(d, 1e-3);
  const a = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), n = unit(v);
  const q = sub(hint, mul(n, dot(hint, n))), p = mul(q, 1 / (len(q) || 1));
  return { joint: add(add(root, mul(n, a)), mul(p, h)), end: reached };
}

export function planar(a, b, l1, l2, bend) {
  let dx = b.x - a.x, dy = b.y - a.y;
  let d = Math.hypot(dx, dy);
  const longest = l1 + l2 - 0.5;
  if (d > longest) { dx *= longest / d; dy *= longest / d; d = longest; }
  d = Math.max(d, 1e-3);
  const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const th = Math.atan2(dy, dx) + bend * Math.acos(cos);
  return { joint: { x: a.x + l1 * Math.cos(th), y: a.y + l1 * Math.sin(th) }, end: { x: a.x + dx, y: a.y + dy } };
}
