// A robot's rig in the world: where every part of him is, from his place
// and heading (`o`: { x, z, heading }) and his pose, his knees and elbows
// worked out as v1's art works out its joints (limb.mjs), in three
// dimensions. The drawing (draw/robot/) and the bodies' solids (bodies_indoors.mjs,
// hulls.mjs) are built on it; his plans read his arms from it.
//
// His own frame: [forward, up, side] in his units (100 to the metre, times
// `k`, his scale), side positive to his right, origin between his feet.
// His body bends like any back (world/spine.mjs): his upper body (torso,
// arms, head) turns on his hips by `twist`, at the waist; his head turns on
// his shoulders by `headTurn` (radians, to his right positive) and tips
// forward with half his lean and `headTilt`.
//
//   pose: { hip (its height), lean (radians, forward positive), twist,
//           headTurn, headTilt (radians), droop (0 to 1, the antenna),
//           feet: [left, right] { dx (forward), lift },
//           hands: [left, right] null (hanging, swung by `armSwing`, -1 to 1)
//           or { x, y, s, w, elbow } (forward, up negative, side; w 0 to 1, the
//           elbow wrapped out and over what the hand holds; elbow, if given,
//           the way the elbow goes, [forward, up, side]; elbowAt, if given,
//           where the elbow is, [forward, up negative, side]),
//           tuck: [left, right] 0 .. 1, a hanging hand tucked in (TUCKED) }, lengths in his units
//
//   rig(o, pose, k) -> { at, upper, torsoAt, headAt, head, torso, legs, arms, neck }
//   armsOf(o, pose, k) -> arms   his arms alone (as rig's), for a plan that needs only them
//                                (husband/routine_arms.mjs)
//   FOREARM_REACH   how far a forearm extends, at most, times its length (a robot's liberty)
//   kneeOf(S, hipU, foot, side) -> [forward, up, side]   a leg's knee in his own frame, his units: hips
//     at height hipU over the origin, the foot { dx, lift, ds? } as pose.feet has it, side -1 or 1
//     (a plan that puts a hand on his knee: husband/opens_oven.mjs)
//   at(f, u, s), upper(f, u, s), torsoAt(f, u, s), headAt(f, u, s) -> [x, y, z] metres: a point
//     of his own frame with his hips, of his upper body, of his torso ([forward from its
//     middle, up from its base, side]), of his head (below);
//   legs [{ side, hip, knee, foot, heel, toe }], arms [{ side, shoulder,
//     elbow, hand }]: world points, left (side -1) first;
//   torso { base, height, up, fore }, head { neck, up, fore, droop }, neck:
//     in his own [forward, up] (f, u), his units.

import { planar, twoBone } from "./limb.mjs";
import { SIZE, hipOf, shoulderOf } from "./robot_body.mjs";
import { bodyPoint } from "./spine.mjs";

// How far his forearm extends at most, times its length.
export const FOREARM_REACH = 1.3;

// A knee: hip to foot, bent forward (v1's reach, in a plane), a little out from the hip.
const kneeAt = (S, hip, f, side) => {
  const r = planar({ x: hip.f, y: -hip.u }, { x: f.dx, y: -(f.lift ?? 0) }, S.thigh, S.shin, -1);
  return [r.joint.x, -r.joint.y, side * S.hipSpread * 1.1 + (f.ds ?? 0) / 2];
};
export const kneeOf = (S, hipU, foot, side) => kneeAt(S, { f: 0, u: hipU }, foot, side);

// His own frame in the world: his sizes and scale, his lean, his hips, and a point of his
// own frame in the world [x, y, z], with his hips (`at`) or with his upper body, turned on
// them at the waist (`upper`).
function frameOf(o, pose, k) {
  const S = pose.physique ?? SIZE, m = k / 100;
  const lean = pose.lean ?? 0, hip = hipOf(pose);
  const body = { x: o.x, z: o.z, heading: o.heading, bend: pose.twist ?? 0 };
  const at = (f, u, s) => bodyPoint(body, f * m, u * m, s * m, "hind", hip.f * m);
  const upper = (f, u, s) => bodyPoint(body, f * m, u * m, s * m, "front", hip.f * m);
  return { S, lean, hip, at, upper };
}

export const armsOf = (o, pose, k) => armsIn(frameOf(o, pose, k), pose);

export function rig(o, pose, k) {
  const F = frameOf(o, pose, k), { S, lean, hip, at, upper } = F;
  const up = { f: Math.sin(lean), u: Math.cos(lean) }, fore = { f: Math.cos(lean), u: -Math.sin(lean) };
  const along = (base, d) => ({ f: base.f + up.f * d, u: base.u + up.u * d });
  const neck = along(hip, S.torso + S.neck);
  // The torso: a rounded box from just below the hip to its top.
  const torso = { base: along(hip, -4), height: S.torso + 4, up, fore };
  const torsoAt = (f, u, s) => upper(torso.base.f + torso.fore.f * f + torso.up.f * u, torso.base.u + torso.fore.u * f + torso.up.u * u, s);
  // The head: on the neck, tipped forward with half his lean and its own tilt.
  const tip = lean * 0.5 + (pose.headTilt ?? 0);
  const head = { neck, up: { f: Math.sin(tip), u: Math.cos(tip) }, fore: { f: Math.cos(tip), u: -Math.sin(tip) }, droop: pose.droop ?? 0 };
  // A point of his head ([forward, up from the neck, side], his head's own
  // frame), in the world: tipped, then turned on his neck.
  const turn = pose.headTurn ?? 0, ct = Math.cos(turn), st = Math.sin(turn);
  const headAt = (f, u, s) => {
    const hf = head.fore.f * f + head.up.f * u, hu = head.fore.u * f + head.up.u * u;
    return upper(neck.f + hf * ct - s * st, neck.u + hu, hf * st + s * ct);
  };
  // The legs: hip to foot, the knee bent forward (v1's reach, in a plane).
  const legs = [-1, 1].map((side, i) => {
    // A foot `ds` further to his right than its place under his hip (a planted foot as he turns).
    const f = (pose.feet ?? [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }])[i], foot = { x: f.dx, y: -f.lift }, fs = side * (S.hipSpread + 1) + (f.ds ?? 0);
    return { side, hip: at(hip.f, hip.u, side * S.hipSpread), knee: at(...kneeAt(S, hip, f, side)), foot: at(foot.x, -foot.y, fs), heel: at(foot.x - S.footLength / 2, -foot.y, fs), toe: at(foot.x + S.footLength / 2, -foot.y, fs) };
  });
  return { at, upper, torsoAt, headAt, head, torso, legs, arms: armsIn(F, pose), neck };
}

// A hanging hand tucked in (pose.tuck, 0 .. 1 a hand, left first), as a person passing a doorway
// tucks in an arm: before the waist, a little to its own side, its elbow down at the side.
const TUCKED = { x: 18, y: -62, s: 2, elbow: [0, -1, -0.3] };

// The arms: shoulder to hand, in three dimensions; a hand hangs, swinging
// with the stride (tucked in by `pose.tuck`), or goes where his pose puts it.
function armsIn({ S, upper }, pose) {
  const shoulder = shoulderOf(pose);
  return [-1, 1].map((side, i) => {
    const hand = (pose.hands ?? [])[i], tuck = hand ? 0 : pose.tuck?.[i] ?? 0, mix = (a, b) => a + (b - a) * tuck;
    const swing = pose.armSwing ? pose.armSwing * (i === 0 ? 1 : -1) * (1 - tuck) : 0;
    // Hanging: nearly straight down, its hand 4 units short of the arm's length below the shoulder.
    const target = hand ? { x: hand.x, y: hand.y } : { x: mix(shoulder.f + swing * 14, TUCKED.x), y: mix(-shoulder.u + S.upper + S.fore - 4, TUCKED.y) };
    const s = hand?.s ?? side * mix(S.shoulder + 4, TUCKED.s);
    // The elbow goes out to his side and behind; wrapped (w), out and down round what the hand
    // holds; reaching across his middle, forward and down, clear of his chest.
    const w = hand?.w ?? 0, across = Math.max(0, Math.min(1, (-s * side) / S.shoulder));
    const back = [-0.5 + 0.5 * w, -0.2 - 0.8 * w, side * (1 + 0.1 * w)], hint = back.map((v, j) => v + ([0.8, -0.2, side * 1.2][j] - v) * across);
    // Told the way round what it holds, unless it reaches across his middle.
    const round = hand?.elbow ?? null;
    const tucked = [TUCKED.elbow[0], TUCKED.elbow[1], side * TUCKED.elbow[2]];
    const way = round ? round.map((v, j) => v + (hint[j] - v) * across) : tuck ? hint.map((v, j) => v + (tucked[j] - v) * tuck) : hint;
    // A robot's forearm extends (Steve: "industrial robots often have
    // extendible arms"): a hold past his arm draws it longer, up to
    // FOREARM_REACH times its length.
    // Told where the elbow is (`elbowAt`, [forward, up negative, side]), it is there: the
    // arm is drawn through it as given (a planned pose, husband/drag_plan.mjs).
    if (hand?.elbowAt) { const [ex, ey, es] = hand.elbowAt; return { side, shoulder: upper(shoulder.f, shoulder.u, side * S.shoulder), elbow: upper(ex, -ey, es), hand: upper(target.x, -target.y, s) }; }
    const want = Math.hypot(target.x - shoulder.f, -target.y - shoulder.u, s - side * S.shoulder);
    const fore = Math.min(S.fore * FOREARM_REACH, Math.max(S.fore, want - S.upper + 0.5));
    // (A hold past his reach is reached toward, his arm half a unit short of straight.)
    const r = twoBone([shoulder.f, shoulder.u, side * S.shoulder], [target.x, -target.y, s], S.upper, fore, way, S.upper + fore - 0.5);
    return { side, shoulder: upper(shoulder.f, shoulder.u, side * S.shoulder), elbow: upper(...r.joint), hand: upper(...r.end) };
  });
}
