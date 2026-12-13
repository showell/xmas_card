// A two-bone limb reaching for a point (a leg for its foot, an arm for its
// hand), in a plane: `a` the root, `b` the target, `l1` and `l2` the bones'
// lengths; `bend` +1 or -1 picks which side the joint goes. A target out of
// reach is reached toward, the limb stopping half a unit short of straight.
// Lengths and points are in the caller's units: the robots' art units
// (100 to the metre, times their scale), so half a unit is a few
// millimetres.
//
//   reach(a, b, l1, l2, bend) -> { joint, end }   points { x, y }

import { clamp } from "../../world/numbers.mjs";

export function reach(a, b, l1, l2, bend) {
  let dx = b.x - a.x, dy = b.y - a.y;
  let d = Math.hypot(dx, dy);
  const longest = l1 + l2 - 0.5;
  if (d > longest) { dx *= longest / d; dy *= longest / d; d = longest; }
  d = Math.max(d, 1e-3);
  const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const th = Math.atan2(dy, dx) + bend * Math.acos(cos);
  return { joint: { x: a.x + l1 * Math.cos(th), y: a.y + l1 * Math.sin(th) }, end: { x: a.x + dx, y: a.y + dy } };
}
