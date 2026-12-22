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
//   steered(was, hand, edges) -> tree     the same, but steered clear of `edges` (wall edges
//                                         [x, z], each with its `clear`, metres): see below

import { TREE_HALF, LENGTH, radiusOf, lowest, tipAt } from "../../props/tree.mjs";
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

// Steered (Steve: "His grip should be strong enough so that when he twists
// the tree a little bit, the tip of the tree can slide on the ground"):
// he holds the butt up in his fist, so he can turn the tree about his hand,
// its bagged tip sliding sideways on the floor. Through a doorway he pivots
// it round the jamb: where the tree, trailing, would pass into a wall's
// edge, he turns it the least that keeps it clear, its line grazing a
// circle round the edge (the edge's `clear`, and the bundle's own reach
// there, its hull's corners, square across: radius times SQUARE). Trig:
// the tangent from his hand to that circle. An edge beyond the tree's
// length, or behind his hand, is no matter.
const SQUARE = Math.SQRT2;
export function steered(was, hand, edges) {
  const H = [hand[0], hand[2]], tail = sub(tipAt(was), H);
  let away = Math.atan2(tail[0], tail[1]);
  for (const e of edges) {
    const k = sub(e.at, H), d = Math.hypot(...k);
    if (d < 1e-6 || d > LENGTH - GRIP) continue;
    // (His hand is GRIP up the tree from its base: the edge is d further along it.)
    const toward = Math.atan2(k[0], k[1]), c = e.clear + radiusOf(GRIP + d) * SQUARE;
    if (c >= d) throw new Error(`[drag] his hand is too close to a wall's edge (${e.at.map((v) => v.toFixed(2))}) to steer the tree past it`);
    const half = Math.asin(c / d), off = Math.atan2(Math.sin(away - toward), Math.cos(away - toward));
    if (Math.abs(off) < half) away = toward + Math.sign(off || 1) * half;
  }
  return held(hand, Math.atan2(-Math.sin(away), -Math.cos(away)), was);
}
