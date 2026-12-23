// The tree's tiers springing open, its bow pulled: each, netted tight, flies
// out to its open spread and overshoots a little, a damped spring, the
// base's tiers first and the tip's a moment later. Its own module so that
// tree.mjs (a sprung tree's radius) and tree_springs.mjs (the tree let
// spring, stepped) both read it and neither imports the other.
//
//   spreadAt(tree, f) -> spread    its tiers' spread `f` of the way from base to tip
//                                  (tree_art.mjs: Tree.wrapped netted, 1 fully open)
//   SETTLED                        seconds after which it has stopped moving

import { Tree } from "./tree_art.mjs";

// The spring: its time constant and period, seconds; the base's tiers lead
// the tip's by LAG.
const TAU = 0.13, PERIOD = 0.36, LAG = 0.12;
export const SETTLED = LAG + 6 * TAU;

export function spreadAt(tree, f) {
  if (tree.sprungFor === undefined) return Tree.wrapped;
  const t = tree.sprungFor - LAG * f;
  if (t <= 0) return Tree.wrapped;
  return 1 - (1 - Tree.wrapped) * Math.exp(-t / TAU) * Math.cos((2 * Math.PI * t) / PERIOD);
}
