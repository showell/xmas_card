// The husband's hands on the tree: his pose's hand numbers (h0x..h1s, his
// art units in his own frame, and h0w, h1w, how far each arm wraps round
// what it holds; draw/figures.mjs gives them to his robot rig) for his two
// hands on the bundle.
//
// How his hands are on it is a contact for each, eight numbers, left hand
// first: [along, up, out, wrap] each. `along` is metres from the grip's
// station toward the tree's base; `up` and `out` say where round the
// bundle the hand is (up: over it, -1 under; out: on its far side from
// him, -1 its near side), the hand on the bundle's surface there; `wrap`
// (0 to 1) takes the arm's elbow out and over the bundle, as an arm
// clamping it against the ribs does. Contacts are numbers so a task can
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
//   PULLING, LIFTING, SETTING, TUCKED_HANDS   contacts: drawing it along the
//                     bed (both hands over the trunk);
//                     lifting it (both hands under it, straddling its centre
//                     of gravity, his left arm round its far side); setting
//                     it down (a hand either side of it, squeezing);
//                     tucked (his left arm over it, the hand under it, his
//                     right hand on top of it ahead, steadying the butt)
//   TUCKED            [forward, up, side] metres: the grip's hold that
//                     carries it tucked under his left arm

import { SIZE, shoulderOf, toUpper } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../../props/tree.mjs";
import { inFrame } from "../../props/tree_carry.mjs";

// Metres to one of his art units.
const M = SCALE / 100;

export const PULLING = [0.24, 1, 0.3, 0, 0.0, 1, -0.3, 0];
export const LIFTING = [0.12, -0.2, 1, 1, 0.0, -0.6, -1, 0];
export const SETTING = [0.12, 0.2, 1, 0, -0.12, 0.7, -0.7, 0];
export const TUCKED_HANDS = [0.05, -0.5, 0.85, 1, 0.3, 1, -0.6, 0];

const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
// v less its part along unit u.
const square = (v, u) => { const k = dot(v, u); return v.map((x, i) => x - k * u[i]); };

export function handsOn(me, tree, station, contacts) {
  const out = { hands: 1 };
  for (const i of [0, 1]) {
    const [along, up, away, wrap] = contacts.slice(i * 4, i * 4 + 4);
    const st = Math.max(0.05, Math.min(LENGTH - 0.05, station - along));
    const a = inFrame(me, pointAt(tree, st)), b = inFrame(me, pointAt(tree, st + 0.1)), ax = unit(a.map((v, j) => v - b[j]));
    // Square to the trunk: up, and out (away from his middle line).
    const u = unit(square([0, 1, 0], ax)), o = unit(square(square([0, 0, Math.sign(a[2]) || -1], ax), u));
    const d = unit(u.map((v, j) => v * up + o[j] * away)), r = radiusOf(st);
    const p = toUpper(me.pose, a.map((v, j) => v + d[j] * r), M);
    out[`h${i}x`] = p[0] / M; out[`h${i}y`] = -p[1] / M; out[`h${i}s`] = p[2] / M; out[`h${i}w`] = wrap;
  }
  return out;
}

export const holdsTree = (me, tree) => handsOn(me, tree, tree.grip.station, tree.grip.contacts);

// His hands hanging straight down from his shoulders (the rig's hanging
// hand, unswung), as pose numbers, so a reach starts from where they are.
export function hanging(pose) {
  const sh = shoulderOf(pose), s = SIZE.shoulder + 4;
  return { h0x: sh.f, h0y: -sh.u + 48, h0s: -s, h0w: 0, h1x: sh.f, h1y: -sh.u + 48, h1s: s, h1w: 0 };
}

// Tucked under his left arm: its centre of gravity beside his ribs, the
// bundle touching his side (his half width, and its radius where it is
// widest beside him, his torso's depth toward its butt), below his armpit.
export const TUCKED = [0.05, 0.93, -((SIZE.width / 2) * M + radiusOf(CG_FROM_BASE - (SIZE.torsoDepth / 2) * M))];
