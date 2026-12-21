// The tree dragged by its butt: his palm on the netting's top GRIP from
// its base, its tip end on the ground, its heading trailing. A dragged
// rod's tip slides only along it, so the tree points from where its tip
// was toward where his hand is now. Nothing about it is lerped.
//
//   GRIP                                  his hand takes the butt this far up the tree from its base, metres
//   held(hand, heading, base) -> tree     the tree held at `hand` ([x, y, z]), its base pointing
//                                         `heading`, pitched so its underside just touches the
//                                         ground; `base` its other numbers
//   trailing(was, hand) -> tree           the tree `was` dragged to `hand`

import { TREE_HALF, radiusOf, lowest, tipAt } from "../../props/tree.mjs";
import { headingOf } from "../../world/ground.mjs";
import { sub, mul } from "../../world/vectors.mjs";
import { ON_TOP } from "./lifting_body.mjs";

export const GRIP = 0.15;
const ground = () => 0;

export function held(hand, heading, base) {
  const [dx, dz] = [Math.sin(heading), Math.cos(heading)], k = TREE_HALF - GRIP, r = radiusOf(GRIP) + ON_TOP;
  const at = (p) => {
    const n = [-dx * Math.sin(p), Math.cos(p), -dz * Math.sin(p)], A = sub(hand, mul(n, r));
    return { ...base, x: A[0] - dx * k * Math.cos(p), y: A[1] - k * Math.sin(p), z: A[2] - dz * k * Math.cos(p), heading, pitch: p };
  };
  let lo = -0.3, hi = 1.5;
  if (lowest(at(lo), ground) < 0) throw new Error(`[drag plan] his hand at ${hand.map((v) => v.toFixed(2))} holds the butt too low to drag`);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lowest(at(m), ground) > 0) lo = m; else hi = m; }
  return at(lo);
}

export const trailing = (was, hand) => held(hand, headingOf(sub([hand[0], hand[2]], tipAt(was))), was);
