// The husband's hands on the tree: his pose's hand numbers (h0x..h1s, his
// art units in his own frame; draw/figures.mjs gives them to his robot rig)
// for his two hands on the bundle, SPREAD metres either side of a station
// on its axis, each on the bundle's surface on the side toward its own
// shoulder. His left hand is the one toward the tree's base.
//
// While he holds the tree, the sim writes these into his pose every frame,
// after the tree is placed (holdsTree, his cast's hook): his hands are where
// the tree is, by construction. Reaching for it, his tasks ease his pose
// toward them.
//
//   SPREAD                                metres between each hand and the station
//   handsOn(me, tree, station) -> pose numbers { hands: 1, h0x, h0y, h0s, h1x, h1y, h1s }
//   holdsTree(me, tree) -> the same, at the tree's grip
//   hanging(pose) -> pose numbers for his hands hanging at his sides
//   TUCKED                                 [forward, up, side] metres: the grip's hold
//                                          that carries it tucked under his left arm

import { SIZE } from "../../draw/robot/build.mjs";
import { shoulderOf } from "../../draw/robot/rig.mjs";
import { SCALE } from "./size.mjs";
import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../../props/tree.mjs";
import { inFrame } from "../../props/tree_carry.mjs";

// Metres to one of his art units.
const M = SCALE / 100;
export const SPREAD = 0.12;

export function handsOn(me, tree, station) {
  const sh = shoulderOf(me.pose), out = { hands: 1 };
  for (const [i, along, side] of [[0, -1, -1], [1, 1, 1]]) {
    const st = Math.max(0.05, Math.min(LENGTH - 0.05, station + along * SPREAD));
    const a = inFrame(me, pointAt(tree, st)), shoulder = [sh.f * M, sh.u * M, side * SIZE.shoulder * M];
    // Toward the shoulder, square to the trunk: the bundle's surface there.
    const b = inFrame(me, pointAt(tree, st + 0.1)), ax = a.map((v, j) => v - b[j]), an = Math.hypot(...ax);
    const toward = shoulder.map((v, j) => v - a[j]), onAxis = toward.reduce((sum, v, j) => sum + (v * ax[j]) / an, 0);
    const d = toward.map((v, j) => v - (onAxis * ax[j]) / an), n = Math.hypot(...d) || 1, r = radiusOf(st);
    const p = a.map((v, j) => v + (d[j] / n) * r);
    out[`h${i}x`] = p[0] / M; out[`h${i}y`] = -p[1] / M; out[`h${i}s`] = p[2] / M;
  }
  return out;
}

export const holdsTree = (me, tree) => handsOn(me, tree, tree.grip.station);

// His hands hanging straight down from his shoulders (the rig's hanging
// hand, unswung), as pose numbers, so a reach starts from where they are.
export function hanging(pose) {
  const sh = shoulderOf(pose), s = SIZE.shoulder + 4;
  return { h0x: sh.f, h0y: -sh.u + 48, h0s: -s, h1x: sh.f, h1y: -sh.u + 48, h1s: s };
}

// Tucked under his left arm: its centre of gravity beside his ribs, the
// bundle touching his side (his half width and its radius there), below
// his armpit.
export const TUCKED = [0.05, 0.92, -((SIZE.width / 2) * M + radiusOf(CG_FROM_BASE))];
