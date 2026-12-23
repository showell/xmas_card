// His body dragging the tree by its butt: where his right hand carries it
// (behind his right shoulder, at his hips' height, out to his right so the
// butt swings clear of his right leg), how low his hips come for where his
// feet are, the least lean that brings a hand in reach, and his arms
// hanging or drawn back. In the plans' frame (lifting_body.mjs), metres.
//
//   DRAG_LEAN                              how far he leans into it, radians
//   carryHand(hips, h, lean, hip) -> [x, y, z]   his right hand dragging, for a body at
//                                          hips [x, z] (height hip), heading h, leaned lean
//   hipFor(hips, feet) -> metres           his hips' height, his feet where they are
//   leanTo(hand, hips, h, hip) -> radians  the least lean that brings `hand` within his reach
//   hang(body) -> [x, y, z]                his left hand hanging, a little forward
//   hangRight(body) -> [x, y, z]           his right hand the same
//   elbowBack(body) -> [x, y, z]           an elbow bent back (world/limb.mjs twoBone's hint)
//   outward(body) -> [x, y, z]             an elbow out to his right and back, a little up

import { radiusOf } from "../../props/tree.mjs";
import { add, sub, mul, len } from "../../world/vectors.mjs";
import { U, F, SH, W, M, HIP, LEG, TOLERANCE, bodyAt } from "./lifting_body.mjs";

// Dragging, his hand is behind his right shoulder (BEHIND), at the height of his hips (CARRY_Y), metres,
// and out to his right far enough that the butt, below it, swings clear of his right leg as it strides:
// the tree's axis past his hip's side (W), a limb's half thickness (robot/figure.mjs draws limbs 10 units
// thick) and the butt end's widest (its first half metre), by TOLERANCE. He leans into it (DRAG_LEAN, radians).
export const BEHIND = 0.3;
const CARRY_Y = 0.85;
export const DRAG_LEAN = 0.15;
const BUTT_END = Math.max(...Array.from({ length: 11 }, (_, i) => radiusOf(i * 0.05)));
const SIDE = W + 5 * M + BUTT_END + TOLERANCE;

export function carryHand(hips, h, lean, hip) {
  const b = bodyAt(hips, h, lean, hip), S = b.shoulders[1];
  const H = [S[0] - b.forward[0] * BEHIND + b.right[0] * (SIDE - SH), CARRY_Y, S[2] - b.forward[2] * BEHIND + b.right[2] * (SIDE - SH)];
  if (len(sub(H, S)) > 0.95 * (U + F)) throw new Error("[drag plan] dragging, his hand is past his arm's reach");
  return H;
}
// (Each leg reaching its foot, a hair short.)
export function hipFor(hips, feet) {
  const spread = Math.max(...feet.map((f) => Math.hypot(f[0] - hips[0], f[1] - hips[1])));
  return Math.min(HIP, 0.99 * Math.sqrt(Math.max(0, LEG * LEG - spread * spread)));
}
export function leanTo(hand, hips, h, hip) {
  for (let lean = 0; lean < 1.2; lean += 0.01) if (len(sub(hand, bodyAt(hips, h, lean, hip).shoulders[1])) <= 0.93 * (U + F)) return lean;
  throw new Error("[drag plan] the butt is past his reach, however he leans");
}
export const hang = (b) => add(b.shoulders[0], add([0, -0.93 * (U + F), 0], mul(b.forward, 0.1)));
export const hangRight = (b) => add(b.shoulders[1], add([0, -0.93 * (U + F), 0], mul(b.forward, 0.1)));
export const elbowBack = (b) => mul(b.forward, -1);
export const outward = (b) => add(mul(b.right, 0.6), add(mul(b.forward, -0.6), [0, 0.3, 0]));
