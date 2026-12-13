// The husband's hands on the tree: his pose's hand numbers (h0x..h1s, his
// art units in his own frame, and h0w, h1w, how far each arm wraps round
// what it holds; draw/figures.mjs gives them to his robot rig) for his two
// hands on the bundle.
//
// He is right-handed: he takes the tree on his right (STRONG), and does the
// heavy work with his right hand.
//
// How his hands are on it is a contact for each, eight numbers, his strong
// hand first: [along, up, out, wrap] each. `along` is metres from the grip's
// station toward the tree's base; `up` and `out` say where round the
// bundle the hand is (up: over it, -1 under; out: on its far side from
// him, -1 its near side), the hand on the bundle's surface there; `wrap`
// (0 to 1) takes the arm's elbow out and over the bundle, as an arm
// clamping it against the ribs does; and each elbow goes round the bundle,
// out the way its hand holds it (`h0ex`..`h1es`, a direction); a `wrap` below 0 lets the hand go,
// easing it from the bundle to hang at his side (at -1 it is free: it
// hangs and swings as he walks: `h0free`/`h1free`, 0 holding to 1 free). Contacts are numbers so a task can
// ease from one way of holding to the next (pace/eased_move.mjs).
//
// His hands' numbers are in his upper body's frame: twisted at the waist,
// it turns with them (world/robot_body.mjs toUpper).
//
// While he holds the tree, the sim writes these into his pose every frame,
// after the tree is placed (holdsTree, his cast's hook): his hands are where
// the tree is, by construction. Reaching for it, his tasks ease his pose
// toward them.
//
//   handsOn(me, tree, station, contacts) -> pose numbers { hands: 1, h0x, h0y, h0s, h0w, h1x, ... }
//   holdsTree(me, tree) -> the same, at the tree's grip
//   hanging(pose) -> pose numbers for his hands hanging at his sides
//   STRONG            +1: his strong hand, and the side he carries it on, is his right
//   TIP_GRIP          contacts: his strong hand alone on top of it, his other free
//   PULLING, LIFTING, SETTING, UNDER_ARM_HANDS   contacts: drawing it along
//                     the bed (both hands over the trunk); lifting it (beside
//                     it, his strong arm hooked over it, the hand on its far
//                     side, his other hand on its near side, squeezing it; straddling
//                     its centre of gravity); setting it down (a hand
//                     either side of it, squeezing); tucked under his arm (his
//                     strong upper arm down its outside, clamping it to his
//                     ribs, the forearm under it; his other hand free)
//   SQUASH            how far the bundle gives where his arm and ribs clamp it, metres
//   HOOK              how far it gives under an arm hooked over it, metres
//   UNDER_ARM         [forward, up, side] metres: the grip's hold that
//                     carries it tucked under his strong arm, where it hides
//                     only his torso: his face and his legs show

import { SIZE, shoulderOf, toUpper } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../../props/tree.mjs";
import { inFrame } from "../../props/tree_carry.mjs";

// Metres to one of his art units.
const M = SCALE / 100;
// How far out in front of him a hand swings, letting go or taking hold, his units.
const LET_GO_ARC = 20;

export const STRONG = 1;
export const TIP_GRIP = [0, 1, 0, 0, 0, 0, 0, -1];
export const PULLING = [0.24, 1, 0.3, 0, 0.0, 1, -0.3, 0];
export const LIFTING = [0.08, 0.6, 0.8, 1, -0.12, 0.3, -1, 0];
export const SETTING = [0.12, 0.2, 1, 0, -0.12, 0.7, -0.7, 0];
export const UNDER_ARM_HANDS = [0.1, -0.5, 0.95, 1, 0.0, 0.0, 0.0, -1];

const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
// v less its part along unit u.
const square = (v, u) => { const k = dot(v, u); return v.map((x, i) => x - k * u[i]); };

export function handsOn(me, tree, station, contacts) {
  const out = { hands: 1 };
  for (const c of [0, 1]) {
    // Contact 0 is his strong hand's: h1, his right, while he is right-handed.
    const i = (c === 0) === (STRONG > 0) ? 1 : 0, [along, up, away, wrap] = contacts.slice(c * 4, c * 4 + 4);
    const st = Math.max(0.05, Math.min(LENGTH - 0.05, station - along));
    const a = inFrame(me, pointAt(tree, st)), b = inFrame(me, pointAt(tree, st + 0.1)), ax = unit(a.map((v, j) => v - b[j]));
    // Square to the trunk: up, and out (away from his middle line).
    const u = unit(square([0, 1, 0], ax)), o = unit(square(square([0, 0, Math.sign(a[2]) || -1], ax), u));
    const d = unit(u.map((v, j) => v * up + o[j] * away)), r = radiusOf(st);
    const on = toUpper(me.pose, a.map((v, j) => v + d[j] * r), M).map((v) => v / M);
    // Its elbow goes round the bundle, never through it: out the way the hand
    // holds it, from the trunk's axis (in his upper body's frame).
    const o0 = toUpper(me.pose, [0, 0, 0], M), o1 = toUpper(me.pose, d, M), e = o1.map((v, j) => v - o0[j]);
    // (Letting go, it no longer holds anything to go round.)
    out[`h${i}ex`] = wrap < 0 ? null : e[0]; out[`h${i}ey`] = e[1]; out[`h${i}es`] = e[2]; out[`h${i}elbow`] = null;
    // Letting go (wrap below 0): on the way from the bundle to hanging, out
    // in front of him (LET_GO_ARC at its height), never through him.
    const k = Math.max(0, Math.min(1, -wrap)), hang = hanging(me.pose), free = [hang[`h${i}x`], -hang[`h${i}y`], hang[`h${i}s`]];
    const p = on.map((v, j) => v + (free[j] - v) * k + (j === 0 ? Math.sin(Math.PI * k) * LET_GO_ARC : 0));
    out[`h${i}x`] = p[0]; out[`h${i}y`] = -p[1]; out[`h${i}s`] = p[2]; out[`h${i}w`] = Math.max(0, wrap); out[`h${i}free`] = k;
  }
  return out;
}

export const holdsTree = (me, tree) => handsOn(me, tree, tree.grip.station, tree.grip.contacts);

// His hands hanging straight down from his shoulders (the rig's hanging
// hand, unswung), as pose numbers, so a reach starts from where they are.
export function hanging(pose) {
  const sh = shoulderOf(pose), s = SIZE.shoulder + 4;
  return { h0x: sh.f, h0y: -sh.u + 48, h0s: -s, h0w: 0, h0free: 0, h0ex: null, h0elbow: null, h1x: sh.f, h1y: -sh.u + 48, h1s: s, h1w: 0, h1free: 0, h1ex: null, h1elbow: null };
}

// A netted bundle gives where it is clamped: under his arm, against his
// ribs, it squeezes in this far, metres.
export const SQUASH = 0.06;
// Under an arm hooked over it (its wrap above 0), it gives more: the forearm
// lies across its top (Steve: "let the netting give more where his arm
// hooks"), metres.
export const HOOK = 0.12;
// Tucked under his strong arm: its centre of gravity beside his ribs, its
// top ARMPIT below his shoulder, so his upper arm angles down its outside,
// the bundle squeezed against his side (his half width, and its radius where it is
// widest beside him, his torso's depth toward its butt, less SQUASH); his
// upper arm down its outside, his forearm under it.
const ARMPIT = 0.15, CLAMPED = radiusOf(CG_FROM_BASE - (SIZE.torsoDepth / 2) * M) - SQUASH;
export const UNDER_ARM = [0.05, shoulderOf({}).u * M - ARMPIT - radiusOf(CG_FROM_BASE), STRONG * ((SIZE.width / 2) * M + CLAMPED)];
