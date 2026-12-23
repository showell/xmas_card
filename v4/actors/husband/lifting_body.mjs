// His body for lifting (the husband's, rebuilt in human proportions) and
// the trig his plans work with: where his shoulders and head are as he
// stands, leans and turns; the least lean that brings an elbow in reach (an
// arm's elbow itself: world/limb.mjs twoBone, with U and F). Metres, in whatever
// frame the plan works in (the truck's, for the tree: pull_plan.mjs).
//
//   PHYSIQUE                  his body's sizes, his units (100 to the metre, times SCALE)
//   STANDING_HIP              standing, his hips' height, his units
//   TOLERANCE                 the tree clears his body by this, metres
//   M, T, U, F, SH, W, HIP, LEG, FOOT, PALM, ON_TOP   his numbers in metres: a unit; torso,
//                             upper arm, forearm; shoulder's and hip's half widths; hips' height
//                             standing; leg; a foot's way out from his middle; a palm; a hand
//                             resting on what it holds, its middle that far above the surface
//   forward3(h), right3(h) -> [x, y, z]   facing heading h (0 north)
//   bodyAt(hips [x, z], heading, lean, hip?) -> { hips, shoulders: [l, r], head, forward, right }
//   leanFor(d, y, q, when, hip?) -> lean  the least lean that puts his right shoulder an
//                             upper arm from an elbow (below)
//   feetBeside(hips [x, z], heading) -> [[x, z], [x, z]]   his feet standing square: left, right
//   legRoom(hips [x, z], feet [[x, z], [x, z]]) -> metres   the highest his hips go over his feet
//                             where they are, each leg reaching its foot a hair short of straight

import { SIZE } from "../../world/robot_body.mjs";
import { add, mul } from "../../world/vectors.mjs";
import { rightOf } from "../../world/ground.mjs";
import { SCALE } from "./size.mjs";

// His body for lifting, his units (100 to the metre, times SCALE), in human proportions (Steve:
// "rebalance him to human proportions"): legs to his hips about 1.1 m, a shorter torso, arms about
// 0.95 m, his head 70% with its eyes as big as ever (bulging: the cartoon's charm, and seen from the
// side); about 2.07 m to his antenna's tip, under the front door's 2.2 m.
export const PHYSIQUE = { ...SIZE, thigh: 41, shin: 41, torso: 34, upper: 35, fore: 35, headW: 21, headH: 18, headDepth: 17 };
// Standing, his hips' height, his units (his knees a little soft).
export const STANDING_HIP = 80;
// The tree clears his body by TOLERANCE, metres.
export const TOLERANCE = 0.05;

const P = PHYSIQUE;
export const M = SCALE / 100;
export const T = (P.torso - 8) * M, U = P.upper * M, F = P.fore * M, SH = P.shoulder * M, W = (P.width / 2) * M;
export const HIP = STANDING_HIP * M, LEG = (P.thigh + P.shin) * M, FOOT = (P.hipSpread + 1) * M, PALM = 5 * M;
// His hand rests on what it holds: its middle half his limb's thickness (robot/figure.mjs draws
// limbs 10 units thick) above the surface, his forearm level from it.
export const ON_TOP = 5 * M;

// Facing heading a (0 north): forward and right, as [x, y, z].
export const forward3 = (a) => [Math.sin(a), 0, Math.cos(a)], right3 = (a) => [Math.cos(a), 0, -Math.sin(a)];

// The least lean that puts his right shoulder an upper arm U from his elbow, the elbow `d` ahead of
// his hips, `y` up from the ground, `q` to the side of his right shoulder (his own frame): with
// e = y less his hips' height (`hip`), d sin λ + e cos λ = K = (T² + d² + e² + q² − U²) / 2T, so
// λ = atan2(d, e) − acos(K / ρ), ρ = √(d² + e²). Throws if none does.
export function leanFor(d, y, q, when, hip = HIP) {
  const e = y - hip, K = (T * T + d * d + e * e + q * q - U * U) / (2 * T), rho = Math.hypot(d, e);
  if (Math.abs(K / rho) > 1) throw new Error(`[his body] his upper arm can't reach his elbow ${when}`);
  return Math.max(0, Math.atan2(d, e) - Math.acos(K / rho));
}

// His feet standing square at `hips`, facing `heading`: left, right.
export const feetBeside = (hips, heading) => [add(hips, mul(rightOf(heading), -FOOT)), add(hips, mul(rightOf(heading), FOOT))];

// The highest his hips go over his feet: each leg reaching its foot, a hair short of straight.
export function legRoom(hips, feet) {
  const spread = Math.max(...feet.map((f) => Math.hypot(f[0] - hips[0], f[1] - hips[1])));
  return 0.99 * Math.sqrt(Math.max(0, LEG * LEG - spread * spread));
}

// The body standing at `hips` ([x, z], its height `hip`) facing `heading`, leaned `lean`.
export function bodyAt(hips, heading, lean, hip = HIP) {
  const f = forward3(heading), r = right3(heading), H = [hips[0], hip, hips[1]];
  const neck = add(H, add(mul(f, T * Math.sin(lean)), [0, T * Math.cos(lean), 0]));
  const head = add(neck, add(mul(f, (P.neck + P.headH / 2) * M * Math.sin(lean * 0.7)), [0, (P.neck + P.headH / 2) * M * Math.cos(lean * 0.7), 0]));
  return { hips: H, shoulders: [add(neck, mul(r, -SH)), add(neck, mul(r, SH))], head, forward: f, right: r };
}
