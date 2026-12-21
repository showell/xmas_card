// Let go by its butt, its tip end on the ground, the tree turns on its tip
// under gravity till it lies on the ground: a rod on its end,
// θ'' = g d cos θ / k², d its centre of gravity from the tip,
// k² = L²/12 + (L/2)², stepped frame by frame (DT). Its pitch is how far
// its tip end is below its base: it falls toward the pitch it rests at.
//
//   dropsOnTip(tree) -> { pivot [x, z], step(), landed() -> bool, tree() -> the tree now }
//     step(): one frame of its turning; landed(): it has come to rest

import { DT } from "../world/clock.mjs";
import { LENGTH, TREE_HALF, CG_FROM_BASE, lowest, restOn, tipAt } from "./tree.mjs";

const G = 9.8;
const ground = () => 0;

export function dropsOnTip(tree) {
  const pivot = tipAt(tree), dCg = LENGTH - CG_FROM_BASE, k2 = (LENGTH * LENGTH) / 12 + TREE_HALF * TREE_HALF;
  const rest = restOn({ ...tree, pitch: 0 }, ground).pitch;
  let theta = tree.pitch, omega = 0;
  // Its tip end on the ground at the pivot; its middle half its length up the slope.
  const lyingAt = (p) => {
    const [dx, dz] = [Math.sin(tree.heading), Math.cos(tree.heading)], tr0 = { ...tree, pitch: p, x: pivot[0] + dx * TREE_HALF * Math.cos(p), z: pivot[1] + dz * TREE_HALF * Math.cos(p), y: 0 };
    return { ...tr0, y: tr0.y - lowest(tr0, ground) };
  };
  return {
    pivot,
    step() {
      omega += ((G * (LENGTH - dCg) * Math.cos(theta)) / k2) * DT;
      theta = Math.max(rest, theta - omega * DT);
    },
    landed: () => theta <= rest,
    tree: () => lyingAt(theta),
  };
}
