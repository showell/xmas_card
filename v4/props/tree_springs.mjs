// The tree springing open, its bow pulled: each tier, netted tight, flies
// out to its open spread and overshoots a little, a damped spring, the
// base's tiers first and the tip's a moment later. The bag, its rope gone
// slack, slides off over the tip and lies crumpled on the floor past it.
// A free object: the sim steps it each frame (step 1) once it has sprung
// (`sprungFor`, seconds since the bow came undone), and it settles as a
// lying tree does on its new, wider tiers (tree.mjs restOn).
//
//   spreadAt(tree, f) -> spread    its tiers' spread `f` of the way from base to tip
//                                  (tree_art.mjs: Tree.wrapped netted, 1 fully open)
//   springs(tree) -> tree          the tree let spring this frame (`sprungFor` 0)
//   step(world)                    one frame: `sprungFor` on, the tree resting on its tiers, the bag sliding
//   SETTLED                        seconds after which it has stopped moving
//   BAG                            how far past the tip the bag comes to rest, metres

import { DT } from "../world/clock.mjs";
import { Tree } from "./tree_art.mjs";
import { restOn, pointAt, LENGTH } from "./tree.mjs";

// The spring: its time constant and period, seconds; the base's tiers lead
// the tip's by LAG.
const TAU = 0.13, PERIOD = 0.36, LAG = 0.12;
export const SETTLED = LAG + 6 * TAU;
export const BAG = 0.6;
const BAG_SLIDE = 0.4;

export function spreadAt(tree, f) {
  if (tree.sprungFor === undefined) return Tree.wrapped;
  const t = tree.sprungFor - LAG * f;
  if (t <= 0) return Tree.wrapped;
  return 1 - (1 - Tree.wrapped) * Math.exp(-t / TAU) * Math.cos((2 * Math.PI * t) / PERIOD);
}

export const springs = (tree) => ({ ...tree, sprungFor: 0, bow: false });

const floor = () => 0;
export function step(world) {
  const tr = world.tree;
  if (tr?.sprungFor === undefined || tr.sprungFor > SETTLED + DT) return;
  const t = { ...tr, sprungFor: Number((tr.sprungFor + DT).toFixed(6)) };
  const rest = restOn(t, floor);
  world.tree = { ...t, y: rest.y, pitch: rest.pitch };
  // The bag, off over the tip and along the floor, coming to rest past it.
  const tip = pointAt(world.tree, LENGTH), base = pointAt(world.tree, 0), d = [tip[0] - base[0], tip[2] - base[2]], n = Math.hypot(...d);
  const k = Math.min(1, world.tree.sprungFor / BAG_SLIDE), slide = BAG * (1 - (1 - k) * (1 - k));
  world.bag = { x: tip[0] + (d[0] / n) * slide, z: tip[2] + (d[1] / n) * slide, heading: Math.atan2(d[0], d[1]), off: k };
}
