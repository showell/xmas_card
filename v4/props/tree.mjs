// The tree, bagged: a bundle LENGTH long lying on its side, taller stood up
// than the front door and shorter than the ceiling (tests/story.test.mjs
// holds it to that). It is in one of four states: in the truck's bed it
// rides the truck; held, it follows its carrier's hands; let go, it falls
// under gravity; on the ground, it rests. Riding and held, it is placed by
// tree_carry.mjs, which also holds the rules for carrying it.
//
// Lying on anything, it settles as a rigid bundle does: on its widest tier
// and wherever else it touches, tipped till its centre of gravity is as low
// as its supports let it be (restOn). On the ground its tip end comes
// down to touch; on the bed, its tip end lies on the floor, or, drawn out,
// over the bed's end.
//
//   tree: { x, y, z, heading, pitch, inBed, bed, held, grip, vy, resting }
//     x, y, z   its middle, metres (y the axis's height off the ground)
//     heading   radians, the way its base points
//     pitch     radians its tip end is lower than its base (0 level)
//     inBed     lying in the truck's bed, riding the truck
//     bed       where it lies in the bed, from the truck (tree_carry.mjs
//               STOWED, as it rides)
//     held      the carrier's actor name, or null (held while in the bed:
//               he works it round and yanks it out along the bed floor)
//     grip      where it is in the carrier's hands (tree_carry.mjs)
//     slide     how fast it slides out along itself on the bed, m/s
//               (tree_carry.mjs)
//     vy        its upward speed while it falls, m/s
//     tipping   how fast its tip end is coming down, landed, radians a second
//     resting   it lies on the ground
//
// Who writes it: this module, in the frame's step 1 (stepTree);
// tree_carry.mjs, in step 6 (carryTree); the sim, applying a carrier's
// decision.
//
//   LENGTH, TREE_HALF                           its length and half length, metres
//   CG_FROM_BASE                                its centre of gravity, metres from its base
//   WIDEST                                      its widest tier's radius, metres
//   BED_BEHIND_WHEEL                            its middle in the truck's bed, stowed, metres behind the wheel
//   radiusOf(station) -> metres                 the bundle's radius `station` metres from its base
//   pointAt(tree, station) -> [x, y, z]         the point of its axis `station` metres from its base
//   lowest(tree, supportAt) -> metres           how far its underside is above its supports (min over its length)
//   restOn(tree, supportAt) -> { y, pitch }     how it lies on its supports, where it is
//   stepTree(world)                             the frame's step 1; writes world.tree
//   ends(tree) -> { base, tip }                 its two ends, [x, y, z]
//   draw(prims, cam, tree, bedMiddle)           drawn, bagged (tree_art.mjs)
//
// `supportAt(x, z)` is the height of what it would lie on there, metres.

import { DT } from "../world/clock.mjs";
import { dirOf } from "../world/ground.mjs";
import { approach } from "../world/numbers.mjs";
import { Tree, treeFigures, envelopeAt } from "./tree_art.mjs";
import { SIZE as TRUCK } from "./truck.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// A tree is a cone on a trunk: its weight sits toward the butt, at four
// tenths of its length from the base.
export const CG_FROM_BASE = 0.4 * LENGTH;
// The bundle's radius `station` metres from its base: its outer envelope,
// netted (tree_art.mjs envelopeAt), smooth along it.
export const radiusOf = (station) => envelopeAt(Math.max(0, Math.min(1, station / LENGTH)));
// Every 5 cm along it, base to tip: where it is tested for touching.
const STATIONS = Array.from({ length: Math.round(LENGTH / 0.05) + 1 }, (_, i) => i * 0.05);
// Its widest tier's radius, metres.
export const WIDEST = Math.max(...Array.from({ length: 241 }, (_, i) => radiusOf((i / 240) * LENGTH)));
// In the bed, stowed: its base against the bed's front wall.
export const BED_BEHIND_WHEEL = TRUCK.wheelToBedFront + 0.02 + TREE_HALF;
// Landed, its tip end comes down from rest, gathering speed: a rod tipping
// about one end under gravity, 3g / 2L radians a second squared.
const TIPPING = (3 * 9.8) / (2 * LENGTH);

// The point of its axis `station` metres from its base, [x, y, z].
export function pointAt(tr, station) {
  const p = tr.pitch ?? 0, [dx, dz] = dirOf(tr.heading), k = TREE_HALF - station, h = k * Math.cos(p);
  return [tr.x + dx * h, tr.y + k * Math.sin(p), tr.z + dz * h];
}

// Its underside's height above its supports, the least along its length.
export function lowest(tr, supportAt) {
  const p = tr.pitch ?? 0;
  return Math.min(...STATIONS.map((st) => { const q = pointAt(tr, st); return q[1] - radiusOf(st) * Math.cos(p) - supportAt(q[0], q[2]); }));
}

// The height its middle must be at, tipped by `pitch`, to lie on its supports.
const yOn = (tr, pitch, supportAt) => { const t = { ...tr, pitch, y: 0 }; return -lowest(t, supportAt); };

// How it lies where it is: the pitch (within a fifth of a radian either
// way) that lets its centre of gravity down lowest, and its middle's height.
export function restOn(tr, supportAt) {
  let best = null;
  for (let i = -100; i <= 100; i++) {
    const pitch = i * 0.002, y = yOn(tr, pitch, supportAt), cg = y + (TREE_HALF - CG_FROM_BASE) * Math.sin(pitch);
    if (!best || cg < best.cg - 1e-12) best = { y, pitch, cg };
  }
  return { y: best.y, pitch: best.pitch };
}

const ground = () => 0;

// Step 1 of the frame: falling, if let go, keeping its pitch; when it
// touches the ground it rests, and makes a soft sound, "the tree thumps
// down"; resting, its tip end tips down (TIPPING) till it lies still.
export function stepTree(world) {
  const tr = world.tree;
  if (tr.inBed || tr.held || tr.placed) return;
  if (!tr.resting) {
    tr.y += tr.vy * DT;
    tr.vy -= 9.8 * DT;
    if (lowest(tr, ground) > 0) return;
    tr.vy = 0; tr.resting = true;
    world.sounds.push({ name: "the tree thumps down", at: [tr.x, tr.z], loud: false });
  }
  const target = restOn(tr, ground).pitch, p = tr.pitch ?? 0;
  tr.tipping = Math.abs(target - p) < 1e-9 ? 0 : (tr.tipping ?? 0) + TIPPING * DT;
  tr.pitch = approach(p, target, tr.tipping * DT);
  tr.y = yOn(tr, tr.pitch, ground);
}

// Its two ends, [x, y, z].
export const ends = (tr) => ({ base: pointAt(tr, 0), tip: pointAt(tr, LENGTH) });

// Drawn bagged into `prims`; `bedMiddle`, while it lies in the truck's
// bed, is the truck's middle (truck.mjs middle): within 2.4 m of it the
// bundle's outline sits no lower than 2 cm above the bed's floor;
// elsewhere, no lower than 0.02 m.
export function draw(prims, cam, tr, bedMiddle) {
  const { base, tip } = ends(tr);
  const floorAt = bedMiddle ? (qx, qz) => (Math.hypot(qx - bedMiddle[0], qz - bedMiddle[2]) < 2.4 ? TRUCK.bedFloor + 0.02 : 0.02) : () => 0.02;
  treeFigures(prims, cam, base, tip, { net: 1, open: Tree.wrapped, floorAt });
}
