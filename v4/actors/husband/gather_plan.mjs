// The gather, planned as two poses after the pull (Steve's): a stutter step
// squares him up facing the bed, the tree tight along his right ribs, and
// his right arm makes a cradle round it like a rolled-up rug: the upper arm
// over its top and down its outside, the elbow below its outer side, the
// forearm level under it, the hand at his right hip. His left hand reaches
// in to the bundle's top on its left side, deeper toward its butt (pose 3,
// reach), and pulls it straight back along its axis till its centre of
// gravity sits in the cradle (pose 4, gathered). The cradle's hole is the
// bundle's radius there less SQUASH (Steve: "the tree can compress"): loose
// round the thinner part as the left hand starts, snug when the fat part
// arrives. Held, the tree is level, its axis as high at the cradle as it
// lay there.
//
// Each pose's lean is the least that brings his left hand within COMFORT of
// his arm (one equation, as world/robot_reach.mjs); his hips' height then
// is what puts his right shoulder an upper arm from the cradle's elbow
// (knees bent to scoop), a few rounds since each moves the other.
//
//   planGather(pull) -> { poses: [reach, gathered], tree: { start, end }, drawn }
//     pull: pull_plan.mjs planPull(); poses as its poses (truck frame)

import { CG_FROM_BASE, LENGTH, radiusOf, pointAt } from "../../props/tree.mjs";
import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { SQUASH } from "./hands.mjs";
import { BODY_MATH, bodyAt, bent } from "./pull_plan.mjs";

const { M, T, U, F, SH, W, HIP, FOOT, ON_TOP } = BODY_MATH;
// His left hand takes hold this far ahead of his hips, metres; it reaches within COMFORT of his arm.
const REACH_IN = 0.85, COMFORT = 0.9;
// Held, the tree clears the bed's floor by this much, metres.
const CLEAR = 0.02;
// A limb's half thickness, metres (robot/figure.mjs draws limbs 10 units thick).
const PAD = 5 * M;

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k);

// The least lean that brings his left shoulder within COMFORT of his arm of `hand`, his hips at `hips`
// ([x, y, z]), facing north (λ = φ + asin(K / ρ), as world/robot_reach.mjs leanToReach).
function leanToReach(hips, hand) {
  const a2 = (COMFORT * (U + F)) ** 2 - (hand[0] - (hips[0] - SH)) ** 2, d = hand[2] - hips[2], h = hips[1] - hand[1], rho = Math.hypot(d, h);
  if (a2 <= 0 || rho > T + Math.sqrt(a2)) throw new Error("[gather plan] the bundle is out of his left hand's reach");
  const K = (rho * rho + T * T - a2) / (2 * T);
  return Math.max(0, Math.atan2(h, d) + Math.asin(Math.max(-1, Math.min(1, K / rho))));
}
// His hips' height that puts his right shoulder, leaned `lean`, an upper arm from elbow E.
function hipFor(hipsXZ, lean, E) {
  const S = [hipsXZ[0] + SH, 0, hipsXZ[1] + T * Math.sin(lean)], flat = (S[0] - E[0]) ** 2 + (S[2] - E[2]) ** 2;
  if (flat > U * U) throw new Error("[gather plan] his right shoulder is too far from the cradle's elbow");
  return E[1] + Math.sqrt(U * U - flat) - T * Math.cos(lean);
}

export function planGather(pull) {
  const before = pull.tree.end, stance = pull.poses[0];
  // The tree's axis (level, along the bed) and the point of it at z.
  const b0 = pointAt(before, 0), tip0 = pointAt(before, 1), dz = tip0[2] - b0[2];
  const axisAt = (tr, z) => { const b = pointAt(tr, 0), st = (b[2] - z) / -dz; return { st, p: pointAt(tr, st) }; };
  // He stands squared up where he reached from, the tree tight along his right ribs at its fat part.
  const rr = radiusOf(CG_FROM_BASE) - SQUASH, zh = stance.feet[0][1];
  // Squared up (pose 3) he stands just clear of the bundle as it lies beside his leaning torso; gathering
  // it he presses it to his ribs (pose 4), his hips shifting over his planted feet.
  const axisX = axisAt(before, zh).p[0], hipsXZ = [axisX - (W + rr), zh];
  let beside = 0;
  for (let z = zh - 0.15; z <= zh + 0.45; z += 0.02) beside = Math.max(beside, radiusOf(axisAt(before, z).st));
  const clearXZ = [axisX - (W + beside + 0.03), zh];
  // Held level, the tree's axis is as high as it lies at the cradle, or as high as keeps its part still
  // over the bed CLEAR off the floor, the higher (the scoop lifts it).
  const cg = pointAt(before, CG_FROM_BASE), drawn = cg[2] - zh, overBed = (st) => pointAt({ ...before, z: before.z - drawn }, st)[2] > -TRUCK.wheelToTailgate;
  let lowest = 0;
  for (let st = 0; st <= LENGTH; st += 0.02) if (overBed(st)) lowest = Math.max(lowest, TRUCK.bedFloor + radiusOf(st) + CLEAR);
  // The cradle, at his hips: the elbow below the bundle's outer side, the forearm level under it, the
  // hand a forearm in, at his right hip.
  const lying = axisAt(before, zh), yc = Math.max(lying.p[1], lowest);
  // The cradle round the bundle with its axis at height y: in pose 3 under it as it lies (its radius
  // there), in pose 4 round its fat part, held (rr).
  const cradle = (y, r) => { const elbow = [axisX + r * 0.6 + PAD, y - r - PAD, zh]; return { elbow, hand: [elbow[0] - F, elbow[1], zh] }; };
  // Held: the tree drawn back along itself till its centre of gravity is at the cradle, level there.
  const after = { ...before, z: before.z - drawn, y: yc, pitch: 0 };
  // His left hand: on the bundle's top, its left side, REACH_IN ahead of his hips; then drawn back with it.
  const grip = axisAt(before, zh + REACH_IN), rg = radiusOf(grip.st);
  const left3 = add(grip.p, [-0.6 * rg, 0.8 * rg + ON_TOP, 0]), left4 = add(left3, [0, yc - grip.p[1], -drawn]);
  const pose = (name, leftHand, { elbow, hand }, at) => {
    let hip = HIP, lean = 0;
    for (let i = 0; i < 4; i++) { lean = leanToReach([at[0], hip, at[1]], leftHand); hip = Math.min(HIP, hipFor(at, lean, elbow)); }
    const body = bodyAt(at, 0, lean, hip);
    return {
      name, heading: 0, lean, feet: [[hipsXZ[0] - FOOT, zh], [hipsXZ[0] + FOOT, zh]], ...body,
      // His left elbow back, up and out, so the forearm comes down onto the bundle's top, not through its side.
      elbows: [bent(body.shoulders[0], leftHand, [-0.6, 0.6, -1]), elbow], hands: [leftHand, hand],
    };
  };
  return { poses: [pose("3. squared, reaching", left3, cradle(lying.p[1], radiusOf(lying.st)), clearXZ), pose("4. gathered", left4, cradle(yc, rr), hipsXZ)], tree: { start: before, end: after }, drawn };
}
