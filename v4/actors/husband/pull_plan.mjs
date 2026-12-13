// The pull, planned as two poses (Steve's): the tree lies in the bed, its
// tip a little east of centre; he stands behind the bed's end, a little
// left of the tree's axis, so the tree comes out past his right hip.
//
//   1. Reach: feet square to the truck, leaning down REACH_LEAN, his left
//      hand braced on the bed's end, his right hand on the bundle's top as
//      far in as that lean reaches.
//   2. Pulled: his right foot a long stride (STEP) straight back and his
//      stance turned to his right (more side-on to the truck), his right
//      hand drawn back along the axis by the pull's length, his left hand
//      off the brace; his lean whatever his arm then needs.
//
// In both his right forearm lies level along the tree's axis (Steve: "the
// forearm pulls along the same axis as the pulled object"), the elbow a
// forearm behind the hand, and his upper arm reaches it exactly, so the
// elbow can only bend the way an elbow does.
//
// One pull, straight along the tree's axis, draws it till its centre of
// gravity is EDGE_MARGIN inside the bed's end. The bed carries the tree's
// weight; his hand only slides it. Between the poses everything is lerped.
//
// Worked in the truck's frame: the truck at the origin facing north (x
// east, z north, y up; its rear wheel at the origin), metres. His body is
// PHYSIQUE (world/robot_body.mjs SIZE at his scale, rebuilt for lifting:
// longer arms, a smaller head).
//
//   planPull() -> { truck, tree: { start, end }, drawn, poses: [reach, pulled], clearance }
//     pose: { name, heading, lean, feet: [left, right] [x, z], hips, shoulders: [l, r],
//             elbows: [l, r], hands: [l, r], head } points [x, y, z]
//     clearance: the least gap between the tree and his right hip and right
//                knee over both poses and the stroke between, metres

import { SIZE } from "../../world/robot_body.mjs";
import { LENGTH, TREE_HALF, CG_FROM_BASE, radiusOf, pointAt, restOn } from "../../props/tree.mjs";
import { bedSupport, cgInside, EDGE_MARGIN } from "../../props/tree_carry.mjs";
// The study's lifted truck (props/truck_size.mjs LIFTED).
import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { SCALE } from "./size.mjs";

// His body for lifting, his units (100 to the metre, times SCALE), in human proportions (Steve:
// "rebalance him to human proportions"): legs to his hips about 1.1 m, a shorter torso, arms about
// 0.95 m, his head 70% with its eyes as big as ever (bulging: the cartoon's charm, and seen from the
// side); about 2.07 m to his antenna's tip, under the front door's 2.2 m.
export const PHYSIQUE = { ...SIZE, thigh: 41, shin: 41, torso: 34, upper: 35, fore: 35, headW: 21, headH: 18, headDepth: 17 };
// Standing, his hips' height, his units (his knees a little soft).
export const STANDING_HIP = 80;
// The tree's tip lies this far east of the bed's middle line, its butt on it, metres: none, it lies
// as it rode, along the bed (Steve: "pull the tree off using the original axis").
export const TIP_EAST = 0;
// His right foot steps this far back; his stance turns this far to his right as he pulls, radians;
// he leans this far at the end of the pull.
export const STEP = 0.9, TURN = 0.7;
// He leans this far to reach in (Steve: "leaning down"), radians.
export const REACH_LEAN = 0.9;
// The tree clears his body by TOLERANCE, metres.
export const TOLERANCE = 0.05;
// He stands with his toes this far behind the bed's end, metres.
const TOES_BACK = 0.35;
// His left hand braces this far along the bed's left rail from its rear end, metres.
const BRACE_IN = 0.7;

const M = SCALE / 100, P = PHYSIQUE;
const T = (P.torso - 8) * M, U = P.upper * M, F = P.fore * M, SH = P.shoulder * M, W = (P.width / 2) * M;
const HIP = STANDING_HIP * M, LEG = (P.thigh + P.shin) * M, FOOT = (P.hipSpread + 1) * M, PALM = 5 * M;
// His hand rests on what it holds: its middle half his limb's thickness (robot/figure.mjs draws
// limbs 10 units thick) above the surface, his forearm level from it.
const ON_TOP = 5 * M;

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / len(a));
// Facing heading a (0 north): forward and right, as [x, y, z].
const forwardOf = (a) => [Math.sin(a), 0, Math.cos(a)], rightOf = (a) => [Math.cos(a), 0, -Math.sin(a)];

// The least lean that puts his right shoulder an upper arm U from his elbow, the elbow `d` ahead of
// his hips, `y` up from the ground, `q` to the side of his right shoulder (his own frame): with
// e = y less his hips' height (`hip`), d sin λ + e cos λ = K = (T² + d² + e² + q² − U²) / 2T, so
// λ = atan2(d, e) − acos(K / ρ), ρ = √(d² + e²). Throws if none does.
function leanFor(d, y, q, when, hip = HIP) {
  const e = y - hip, K = (T * T + d * d + e * e + q * q - U * U) / (2 * T), rho = Math.hypot(d, e);
  if (Math.abs(K / rho) > 1) throw new Error(`[pull plan] his upper arm can't reach his elbow ${when}`);
  return Math.max(0, Math.atan2(d, e) - Math.acos(K / rho));
}

// An arm from shoulder S to hand H, bent at the elbow toward `hint`, its two bones U and F.
function bent(S, H, hint) {
  const v = sub(H, S), d = len(v);
  if (d > U + F) throw new Error(`[pull plan] a hand ${d.toFixed(2)} m from its shoulder: past his arm (${(U + F).toFixed(2)} m)`);
  const a = (d * d + U * U - F * F) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), n = unit(v);
  const p = unit(sub(hint, mul(n, dot(hint, n))));
  return add(add(S, mul(n, a)), mul(p, h));
}

// The body standing at `hips` ([x, z], its height `hip`) facing `heading`, leaned `lean`.
function bodyAt(hips, heading, lean, hip = HIP) {
  const f = forwardOf(heading), r = rightOf(heading), H = [hips[0], hip, hips[1]];
  const neck = add(H, add(mul(f, T * Math.sin(lean)), [0, T * Math.cos(lean), 0]));
  const head = add(neck, add(mul(f, (P.neck + P.headH / 2) * M * Math.sin(lean * 0.7)), [0, (P.neck + P.headH / 2) * M * Math.cos(lean * 0.7), 0]));
  return { hips: H, shoulders: [add(neck, mul(r, -SH)), add(neck, mul(r, SH))], head, forward: f, right: r };
}

// His body's numbers and the trig above, for the plans that follow the pull (husband/gather_plan.mjs).
export const BODY_MATH = { M, T, U, F, SH, W, HIP, LEG, FOOT, ON_TOP };
export { bodyAt, bent, leanFor, forwardOf, rightOf };

export function planPull() {
  const truck = { x: 0, z: 0, heading: 0, size: TRUCK };
  const END = -TRUCK.wheelToTailgate, support = bedSupport(truck);
  // The tree as it lies: its butt against the bed's front wall on the middle line, its tip TIP_EAST east.
  const heading = -Math.asin(TIP_EAST / LENGTH), dir = [Math.sin(heading), Math.cos(heading)];
  // (Turned, its butt's edge swings toward the wall by its radius times the turn's sine: set back by that too.)
  const baseZ = -(TRUCK.wheelToBedFront + 0.02 + radiusOf(0) * Math.abs(Math.sin(heading)));
  const lying = (c) => { const t = { x: c[0], y: 0, z: c[1], heading, pitch: 0 }; return { ...t, ...restOn(t, support) }; };
  const start = lying([-dir[0] * TREE_HALF, baseZ - dir[1] * TREE_HALF]);
  // Drawn along itself (toward its tip, -dir) till its centre of gravity is EDGE_MARGIN inside the bed's end.
  const drawn = (cgInside(start, truck) - EDGE_MARGIN) / dir[1];
  const end = lying([start.x - dir[0] * drawn, start.z - dir[1] * drawn]);
  const back3 = [-dir[0], 0, -dir[1]];

  // Where he stands: his toes TOES_BACK behind the bed's end, left of the axis by his half width, the
  // bundle where it passes him, and TOLERANCE. Where his hand ends falls out of his pulled pose, and it
  // starts `drawn` further in; how far he leans to reach it falls out too (below).
  const axisX = (tr, z) => { const b = pointAt(tr, 0); return b[0] + (z - b[2]) * (dir[0] / dir[1]); };
  const topAt = (tr, z) => { const b = pointAt(tr, 0), st = (b[2] - z) / dir[1]; const p = pointAt(tr, st); return { st, p: [p[0], p[1] + radiusOf(st) + ON_TOP, p[2]] }; };
  const topOf = (tr, st) => { const p = pointAt(tr, st); return [p[0], p[1] + radiusOf(st) + ON_TOP, p[2]]; };
  const zc = END - TOES_BACK - (P.footLength / 2) * M;
  let rPass = 0;
  for (let st = 0; st <= LENGTH; st += 0.02) { const p = pointAt(end, st); if (p[2] <= zc + 0.3 && p[2] >= zc - STEP - 0.3) rPass = Math.max(rPass, radiusOf(st)); }
  const xc = axisX(end, zc) - (W + rPass + TOLERANCE);
  const feet1 = [[xc - FOOT, zc], [xc + FOOT, zc]], feet2 = [feet1[0], [feet1[1][0], zc - STEP]];
  const hips2 = [(feet2[0][0] + feet2[1][0]) / 2, (feet2[0][1] + feet2[1][1]) / 2];
  // The pull ends where his right elbow, on the tree's axis at his hand's height (the forearm level
  // along it, Steve: "the forearm pulls along the same axis as the pulled object"), is an upper arm
  // back from his pulled shoulder: the line's far root of that sphere. His hand is a forearm ahead of
  // it; the hand's height is the bundle's top under it (a few rounds, each from the last).
  // Pose 1 leans REACH_LEAN and his hand takes hold as far in as that lean reaches: his right elbow on
  // the tree's axis at his hand's height, an upper arm from his shoulder (the line's near root of that
  // sphere), his hand a forearm further in; the hand's height the bundle's top under it (a few rounds).
  const S1 = bodyAt([xc, zc], 0, REACH_LEAN).shoulders[1], a0 = pointAt(start, 0);
  let g1 = topAt(start, zc + 0.8);
  for (let i = 0; i < 6; i++) {
    const o = [a0[0] - S1[0], g1.p[1] - S1[1], a0[2] - S1[2]], b = o[0] * back3[0] + o[2] * back3[2], disc = b * b - (dot(o, o) - U * U);
    if (disc < 0) throw new Error(`[pull plan] the tree's axis passes out of his upper arm's reach as he leans in (shoulder ${S1.map((v) => v.toFixed(2))}, hand height ${g1.p[1].toFixed(2)})`);
    const t = -b - Math.sqrt(disc), E = [a0[0] + t * back3[0], g1.p[1], a0[2] + t * back3[2]];
    g1 = topAt(start, E[2] - F * back3[2]);
  }
  // The same point of the tree, pulled: his hand `drawn` back along the axis, the forearm still level.
  const g2 = { st: g1.st, p: topOf(end, g1.st) }, elbow1 = add(g1.p, mul(back3, F)), elbow2 = add(g2.p, mul(back3, F));
  // Pose 2's lean: the least that puts his right shoulder an upper arm from that elbow, in his turned frame.
  // His feet a stride apart, his hips come down till each leg reaches its foot (LEG, a hair short).
  const hip2 = Math.min(HIP, 0.99 * Math.sqrt(LEG * LEG - (STEP / 2) ** 2));
  const rel2 = sub(elbow2, [hips2[0], hip2, hips2[1]]), f2 = forwardOf(TURN), r2 = rightOf(TURN);
  const lean2 = leanFor(dot(rel2, f2), elbow2[1], dot(rel2, r2) - SH, "at the end of the pull", hip2);
  const body2 = bodyAt(hips2, TURN, lean2, hip2);
  // Pose 1's lean, exactly: the least that puts his right shoulder an upper arm from that elbow
  // (λ from d sin λ + e cos λ = K, in his own forward/up/side).
  const rel = sub(elbow1, [xc, HIP, zc]), lean1 = leanFor(rel[2], elbow1[1], rel[0] - SH, "at the start of the pull");
  const body1 = bodyAt([xc, zc], 0, lean1);
  // His left hand braced on the top of the bed's left wall, BRACE_IN along it from its rear end (a hand
  // on a pickup's rail, out in front of his shoulder, the arm nearly straight, its elbow out and back at
  // about the rail's height, so the forearm comes onto the rail from above, not through the wall).
  const brace = [-TRUCK.bedHalfWidth - 0.06, TRUCK.bedWallTop + PALM + 0.02, END + BRACE_IN];
  const reach = {
    name: "1. reach", heading: 0, lean: lean1, feet: feet1, ...body1,
    elbows: [bent(body1.shoulders[0], brace, [-0.5, 0.2, -1]), elbow1], hands: [brace, g1.p],
  };
  // Pose 2: his left hand hangs a little forward; his right forearm level along the axis, as in pose 1.
  const hang = add(body2.shoulders[0], add([0, -0.93 * (U + F), 0], mul(body2.forward, 0.1)));
  const pulled = {
    name: "2. pulled", heading: TURN, lean: lean2, feet: feet2, ...body2, hangs: [true, false],
    elbows: [bent(body2.shoulders[0], hang, mul(body2.forward, -1)), elbow2], hands: [hang, g2.p],
  };

  // The tree's gap to his right hip and right knee, at each of 21 steps of the stroke, both lerped.
  let clearance = Infinity;
  for (let i = 0; i <= 20; i++) {
    const k = i / 20, tr = { ...start, x: start.x + (end.x - start.x) * k, z: start.z + (end.z - start.z) * k, y: start.y + (end.y - start.y) * k, pitch: start.pitch + (end.pitch - start.pitch) * k };
    const hips = add(reach.hips, mul(sub(pulled.hips, reach.hips), k)), r = add(mul(rightOf(0), 1 - k), mul(rightOf(TURN), k));
    const rightHip = add(hips, mul(unit(r), W)), knee = add(add(hips, [0, -0.3, 0]), mul(unit(r), FOOT));
    for (let st = 0; st <= LENGTH; st += 0.02) {
      const p = pointAt(tr, st);
      for (const b of [rightHip, knee]) clearance = Math.min(clearance, len(sub(b, p)) - radiusOf(st));
    }
  }
  return { truck, tree: { start, end }, drawn, grip: g1.st, poses: [reach, pulled], clearance, physique: { upper: U, fore: F, torso: T, shoulder: SH, hips: HIP } };
}
