// The drag, planned once before he moves (Steve: "do all the trigonometry
// offline once"): the first part of taking the tree off the truck, till just
// under half its weight is off the bed (its centre of gravity EDGE_MARGIN
// inside the bed's end). He stands behind the bed's end just clear of the
// tree's tip, nearly in line with it, and nudges the tip NUDGE to his strong
// side, so its line passes beside him. Then, braced on his other hand on
// the bed's end, he pulls it straight back along its own axis, in equal
// strokes, as few as his reach allows (Steve: "three pulls with less
// stretch vs. two pulls with more stretch"). In each pull his forearm lies
// level along the tree's axis (Steve: "the forearm pulls along the same
// axis as the pulled object"): his elbow a forearm behind his hand on that
// line, at its height; his upper arm reaches from his shoulder to it, which
// fixes how far he leans (one equation, below). A stroke ends with him
// nearly upright (PULLED), his elbow back past his side.
//
// Worked in his own frame where he will stand ([forward, up, side] metres,
// side positive to his right; he faces along the truck), each pose a few
// pivots: his body ({ hip, lean, twist, brace }) and each hand and elbow.
// The step that plays it (husband.mjs "drags it to the edge") goes
// straight from pose to pose.
//
//   planDrag(truck, tree, me) -> { stand: [x, z], heading, poses }
//     poses: [{ name, body, right, left, grip?, release? }]: right and left
//     { hand, elbow } (his frame) or null (hanging); `grip` his strong hand
//     takes hold of the tree where it is at the pose's end, `release` lets go
//
// His lean for an elbow at E: braced, his hips stay over his feet (world/
// robot_body.mjs), so his shoulder is T up his torso from his hips (h above
// the ground), leaned λ: S = [T sin λ, h + T cos λ, ±shoulder]. With
// d = E's forward, e = E's height less h, and q its side from the shoulder,
// |S − E| = upper arm when d sin λ + e cos λ = K = (T² + d² + e² + q² − U²) / 2T,
// so λ = φ − acos(K / ρ), ρ = √(d² + e²), φ = atan2(d, e): the lesser lean.

import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../../props/tree.mjs";
import { EDGE_MARGIN } from "../../props/tree_carry.mjs";
import { SIZE as TRUCK } from "../../props/truck_size.mjs";
import { SIZE as BODY } from "../../world/robot_body.mjs";
import { CONTACT } from "../../world/boxes.mjs";
import { SCALE } from "./size.mjs";
import { STRONG } from "./hands.mjs";
import { walkingLegsAhead } from "./clearance.mjs";

// He nudges the tip this far to his strong side, holding it this far in
// from its end, metres. What the tree brings past him clears him by
// TOLERANCE, metres. He leans at most MOST_LEAN to start a pull, and ends
// one leaned PULLED, radians. His hand goes OVER the bundle this much
// higher, moving to a new hold, metres.
export const NUDGE = 0.3, TIP_HOLD = 0.3, TOLERANCE = 0.05, MOST_LEAN = 1.0, PULLED = 0.35, OVER = 0.1;
// His hips' height, his units: his knees a little bent (Steve: "I bend my knees very slightly and
// lean"), so his shoulder comes down to the bundle's low top (52 is standing straight).
const HIP = 44;
// A palm on the bed's end, how far up from it, his units; how far in from a side wall, metres.
const PALM = 5, HAND_WIDTH = 0.1;

const M = SCALE / 100, T = (BODY.torso - 8) * M, U = BODY.upper * M, F = BODY.fore * M, SH = BODY.shoulder * M;
const W = (BODY.width / 2) * M, FRONT = (BODY.torsoDepth / 2) * M, HIPS = HIP * M;

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / len(a));

// His shoulder, leaned `lean`, braced: `side` -1 left, +1 right.
const shoulder = (lean, side) => [T * Math.sin(lean), HIPS + T * Math.cos(lean), side * SH];
const body = (lean, brace = 1) => ({ hip: HIP, lean, twist: 0, brace });

// The least lean that puts his strong elbow at E (above); throws if none does.
function leanFor(E, what) {
  const d = E[0], e = E[1] - HIPS, q = E[2] - STRONG * SH, rho = Math.hypot(d, e);
  const K = (T * T + d * d + e * e + q * q - U * U) / (2 * T);
  if (Math.abs(K / rho) > 1) return Infinity;
  const lean = Math.atan2(d, e) - Math.acos(K / rho);
  if (lean < -0.05) throw new Error(`[drag plan] his elbow ${what} is too close in for his upper arm`);
  return Math.max(0, lean);
}

// An arm from its shoulder, leaned `lean`, to `hand`, bent at the elbow back and out (as in a push-up).
function bentArm(lean, side, hand) {
  const S = shoulder(lean, side), v = sub(hand, S), d = len(v);
  if (d > U + F) throw new Error(`[drag plan] his ${side === STRONG ? "strong" : "other"} hand can't reach ${hand.map((x) => x.toFixed(2))}`);
  const hint = [-1, 0, side * 0.6], p = unit(sub(hint, mul(unit(v), dot(hint, unit(v))))), h = Math.sqrt(Math.max(0, U * U - (d / 2) ** 2));
  return { hand, elbow: add(add(S, mul(v, 0.5)), mul(p, h)) };
}

// The least lean that brings his strong shoulder within COMFORT of his arm of `hand`, braced (one equation,
// as world/robot_reach.mjs leanToReach: λ = φ + asin(K / ρ)).
const COMFORT = 0.9;
function leanWithin(hand) {
  const a2 = (COMFORT * (U + F)) ** 2 - (hand[2] - STRONG * SH) ** 2, d = hand[0], h = HIPS - hand[1], rho = Math.hypot(d, h);
  if (a2 <= 0 || rho > T + Math.sqrt(a2)) throw new Error("[drag plan] the tip is out of his reach");
  const K = (rho * rho + T * T - a2) / (2 * T);
  return Math.max(0, Math.atan2(h, d) + Math.asin(Math.max(-1, Math.min(1, K / rho))));
}

// The point on the line `p + t·dir` (dir level) at height y, |point − S| = U: the root with t `pick`
// (Math.max or Math.min); null if the line passes out of reach.
function onLine(p, dir, y, S, pick) {
  const o = [p[0] - S[0], y - S[1], p[2] - S[2]], b = o[0] * dir[0] + o[2] * dir[2], c = dot(o, o) - U * U, disc = b * b - c;
  if (disc < 0) return null;
  const t = pick(-b + Math.sqrt(disc), -b - Math.sqrt(disc));
  return [p[0] + t * dir[0], y, p[2] + t * dir[2]];
}

export function planDrag(truck, tree, me) {
  const END = -TRUCK.wheelToTailgate, c = Math.cos(truck.heading), s = Math.sin(truck.heading);
  // World <-> truck frame (x right, z forward, from its wheel).
  const toTruck = ([x, , z]) => { const dx = x - truck.x, dz = z - truck.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const toWorld = ([r, f]) => [truck.x + r * c + f * s, truck.z - r * s + f * c];
  const axisY = (st) => pointAt(tree, st)[1];
  const base0 = toTruck(pointAt(tree, 0)), tip0 = toTruck(pointAt(tree, LENGTH)), hs = LENGTH - TIP_HOLD;
  const along = (b, u, st) => [b[0] - u[0] * st, b[1] - u[1] * st];
  const u0 = unit(sub(base0, tip0)), H0 = along(base0, u0, hs);
  // The nudge: his hold goes to his strong side; the rest trails after it, along the line back to its butt (props/tree_carry.mjs).
  const H1 = [H0[0] + (STRONG * NUDGE * hs) / LENGTH, H0[1]], u1 = unit(sub(base0, H1)), base1 = add(H1, mul(u1, hs));
  // How far along itself it is drawn, toward its tip, till its centre of gravity is EDGE_MARGIN inside the bed's end.
  const D = (along(base1, u1, CG_FROM_BASE)[1] - END - EDGE_MARGIN) / u1[1];
  // He stands behind the bed's end, his striding legs clear of it, and his front clear of the tip as it lies.
  const zc = Math.min(END - walkingLegsAhead(me) - CONTACT, tip0[1] - FRONT - TOLERANCE);
  // Aside of the tree's line (nudged, drawn all the way) by his half width, its radius and TOLERANCE,
  // wherever it passes beside him, from behind him to as far forward as his leaning chest.
  const baseD = sub(base1, mul(u1, D));
  let xc = Infinity;
  for (let st = 0; st <= LENGTH; st += 0.01) {
    const p = along(baseD, u1, st);
    if (p[1] >= zc - FRONT - TOLERANCE && p[1] <= zc + FRONT + T * Math.sin(MOST_LEAN)) xc = Math.min(xc, p[0] - STRONG * (W + radiusOf(st) + TOLERANCE));
  }
  if (STRONG < 0) throw new Error("[drag plan] worked for a right-handed man only");
  // His own frame there: [forward, up, side].
  const his = ([x, z], y) => [z - zc, y, x - xc];
  // Along the tree's axis, toward its tip (toward him), and away.
  const back = [-u1[1], 0, -u1[0]], fwd = mul(back, -1);
  const top = (b, u, st) => his(along(b, u, st), axisY(st) + radiusOf(st));
  const reachTo = (hand, toward) => { const elbow = add(hand, mul(toward, F)); return { hand, elbow }; };
  const poses = [];

  // The tip, low in front of him (the bundle lies tipped toward it): his hand on its top, leaned no
  // more than brings it within COMFORT of his arm, his elbow back and out; then the nudge.
  const tipHand = top(base0, u0, hs), nudgedHand = add(tipHand, [0, 0, (STRONG * NUDGE * hs) / LENGTH]);
  const tipLean = leanWithin(tipHand), nudgeLean = leanWithin(nudgedHand);
  poses.push({ name: "his hand on the tip", body: body(tipLean), right: bentArm(tipLean, STRONG, tipHand), left: null, grip: hs });
  poses.push({ name: "nudges its tip over", body: body(nudgeLean), right: bentArm(nudgeLean, STRONG, nudgedHand), left: null, release: true });

  // His other hand braced on the bed's end, under his other shoulder (within its walls), on its palm.
  const B = TRUCK.bedHalfWidth - HAND_WIDTH, brace = his([Math.max(-B, Math.min(B, xc - STRONG * SH)), END], TRUCK.bedFloor + PALM * M);
  const braced = (lean) => bentArm(lean, -STRONG, brace);

  // The pulls. A stroke ends leaned PULLED, his elbow on the tree's line at his hand's height, back past
  // his shoulder; it starts as far forward as its stroke, his lean what his elbow there needs.
  const lineAt = his(H1, 0);
  // (null if his upper arm can't reach the line there: the bundle's top too low for so short a stroke's end.)
  const endOf = (y) => { const E = onLine(lineAt, back, y, shoulder(PULLED, STRONG), Math.max); return E && { hand: add(E, mul(fwd, F)), elbow: E }; };
  // The height his hand works at for a pull, the bundle's top under a hand `f` metres forward, the tree drawn `drawn` along.
  const heightAt = (handF, drawn) => {
    const bh = his(sub(base1, mul(u1, drawn)), 0), st = Math.max(0, Math.min(LENGTH, (handF - bh[0]) / back[0]));
    return { st, y: axisY(st) + radiusOf(st) };
  };
  // n equal strokes: each ends at the pulled pose, at the height of the bundle's top where his hand
  // started it (his hand stays on that station); null if a start needs more lean than MOST_LEAN.
  const pullsOf = (n) => {
    const stroke = D / n, out = [];
    let last = nudgedHand;
    for (let k = 0; k < n; k++) {
      // (From a first guess: his hand ends the stroke about a forearm ahead of his pulled shoulder.)
      let { st, y: h } = heightAt(T * Math.sin(PULLED) + F + stroke * fwd[0], k * stroke);
      for (let i = 0; i < 12; i++) { const e = endOf(h); if (!e) return null; ({ st, y: h } = heightAt(e.hand[0] + stroke * fwd[0], k * stroke)); }
      const end = endOf(h);
      if (!end) return null;
      const start = reachTo(add(end.hand, mul(fwd, stroke)), back), lean = leanFor(start.elbow, `starting pull ${k + 1}`);
      if (lean > MOST_LEAN) return null;
      const over = mul(add(last, start.hand), 0.5); over[1] = Math.max(last[1], start.hand[1]) + OVER;
      out.push({ name: `his hand over the bundle (pull ${k + 1})`, body: body(lean), right: reachTo(over, back), left: braced(lean) });
      out.push({ name: `onto its top (pull ${k + 1})`, body: body(lean), right: start, left: braced(lean), grip: st });
      out.push({ name: `pulls it (pull ${k + 1})`, body: body(PULLED), right: end, left: braced(PULLED), release: true });
      last = end.hand;
    }
    return out;
  };
  // As few as his reach allows.
  let n = 1, pulls;
  while (!(pulls = pullsOf(n))) if (++n > 4) throw new Error("[drag plan] more than four pulls: he stands too far off");
  poses.push(...pulls, { name: "straightens", body: body(0, 0), right: null, left: null });
  return { stand: toWorld([xc, zc]), heading: truck.heading, poses, drawn: D, strokes: n };
}
