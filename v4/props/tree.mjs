// The tree, bagged: a bundle LENGTH long lying on its side, taller stood up
// than the front door and shorter than the ceiling (tests/story.test.mjs
// holds it to that). In the truck's bed it rides the truck
// (tree_in_bed.mjs); once his routine has it (actors/husband/tree_routine.mjs),
// it is where the routine's plans place it (`placed`), till it rests on
// the ground.
//
// Lying on anything, it settles as a rigid bundle does: on its widest tier
// and wherever else it touches, tipped till its centre of gravity is as low
// as its supports let it be (restOn). On the ground its tip end comes
// down to touch; on the bed, its tip end lies on the floor, or, drawn out,
// over the bed's end.
//
//   tree: { x, y, z, heading, pitch, inBed, bed, resting, placed }
//     x, y, z   its middle, metres (y the axis's height off the ground)
//     heading   radians, the way its base points
//     pitch     radians its tip end is lower than its base (0 level)
//     inBed     its butt in the truck's bed
//     bed       where it lies in the bed, from the truck (tree_in_bed.mjs
//               STOWED, as it rides)
//     resting   it lies on the ground
//     placed    a plan has it (world/apply.mjs)
//
// Who writes it: tree_in_bed.mjs, in the frame's step 6 (carryTree); the
// sim, applying a decision that places it.
//
//   LENGTH, TREE_HALF                           its length and half length, metres
//   CG_FROM_BASE                                its centre of gravity, metres from its base
//   WIDEST                                      its widest tier's radius, metres
//   BED_BEHIND_WHEEL                            its middle in the truck's bed, stowed, metres behind the wheel
//   radiusOf(station) -> metres                 the bundle's radius `station` metres from its base
//   pointAt(tree, station) -> [x, y, z]         the point of its axis `station` metres from its base
//   lowest(tree, supportAt) -> metres           how far its underside is above its supports (min over its length)
//   restOn(tree, supportAt) -> { y, pitch }     how it lies on its supports, where it is
//   stationNearest(tree, [x, y, z]) -> metres   the station of its axis nearest a point (on the ground)
//   ends(tree) -> { base, tip }                 its two ends, [x, y, z]
//   tipAt(tree) -> [x, z]                       where its tip end is, on the ground's plan
//   inStand(at, cup) -> tree                    stood up in a stand at [x, z], its base in the cup `cup` metres up,
//                                               long since sprung open
//   rimAt(tree, bearing, y, inset) -> [x, y, z] a tree stood up: its open tiers' rim `y` metres up, on
//                                               the side at `bearing` (a heading from its trunk), `inset` in
//   draw(prims, cam, tree, bedMiddle)           drawn, bagged (tree_art.mjs)
//
// `supportAt(x, z)` is the height of what it would lie on there, metres.

import { dirOf } from "../world/ground.mjs";
import { Tree, treeFigures, envelopeAt } from "./tree_art.mjs";
import { SIZE as TRUCK } from "./truck.mjs";
import { spreadAt } from "./tree_springs.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// A tree is a cone on a trunk: its weight sits toward the butt, at four
// tenths of its length from the base.
export const CG_FROM_BASE = 0.4 * LENGTH;
// The bundle's radius `station` metres from its base: its outer envelope
// (tree_art.mjs envelopeAt), smooth along it; netted, or, given the tree,
// as far as its tiers have sprung (tree_springs.mjs).
export const radiusOf = (station, tree) => { const f = Math.max(0, Math.min(1, station / LENGTH)); return envelopeAt(f, tree ? spreadAt(tree, f) : undefined); };
// Every 5 cm along it, base to tip: where it is tested for touching.
const STATIONS = Array.from({ length: Math.round(LENGTH / 0.05) + 1 }, (_, i) => i * 0.05);
// Its widest tier's radius, metres.
export const WIDEST = Math.max(...Array.from({ length: 241 }, (_, i) => radiusOf((i / 240) * LENGTH)));
// In the bed, stowed: its base against the bed's front wall.
export const BED_BEHIND_WHEEL = TRUCK.wheelToBedFront + 0.02 + TREE_HALF;

// The point of its axis `station` metres from its base, [x, y, z].
export function pointAt(tr, station) {
  const p = tr.pitch ?? 0, [dx, dz] = dirOf(tr.heading), k = TREE_HALF - station, h = k * Math.cos(p);
  return [tr.x + dx * h, tr.y + k * Math.sin(p), tr.z + dz * h];
}

// Stood up in a stand: its axis upright (its tip above its base: pitch -pi/2), open as it sprang.
export const inStand = ([x, z], cup) => ({ x, y: cup + TREE_HALF, z, heading: 0, pitch: -Math.PI / 2, inBed: false, resting: true, placed: false, sprungFor: 99 });
export function rimAt(tr, bearing, y, inset) {
  const base = pointAt(tr, 0), r = radiusOf(y - base[1], tr) - inset;
  return [tr.x + Math.sin(bearing) * r, y, tr.z + Math.cos(bearing) * r];
}

// Netted (not sprung), its radius at each station is fixed: worked out once.
const NETTED = STATIONS.map((st) => radiusOf(st));

// Its underside's height above its supports, the least along its length. (Its hottest question:
// the sim asks it hundreds of times a frame as the tree settles, and the drag's plan as it trails;
// so its turn and tilt are worked out once a call, and netted, its radii come from NETTED. The
// numbers are pointAt's and radiusOf's, to the bit.)
export function lowest(tr, supportAt) {
  const p = tr.pitch ?? 0, [dx, dz] = dirOf(tr.heading), cp = Math.cos(p), sp = Math.sin(p), netted = tr.sprungFor === undefined;
  let least = Infinity;
  for (let i = 0; i < STATIONS.length; i++) {
    const k = TREE_HALF - STATIONS[i], h = k * cp, x = tr.x + dx * h, y = tr.y + k * sp, z = tr.z + dz * h;
    const v = y - (netted ? NETTED[i] : radiusOf(STATIONS[i], tr)) * cp - supportAt(x, z);
    if (v < least) least = v;
  }
  return least;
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

export function stationNearest(tree, [x, , z]) {
  const [dx, dz] = dirOf(tree.heading);
  return TREE_HALF - ((x - tree.x) * dx + (z - tree.z) * dz);
}

// Its two ends, [x, y, z].
export const ends = (tr) => ({ base: pointAt(tr, 0), tip: pointAt(tr, LENGTH) });
export const tipAt = (tr) => { const p = pointAt(tr, LENGTH); return [p[0], p[2]]; };

// Drawn into `prims`: bagged (with its bow, if `bow`), or as far open as it
// has sprung; `bedMiddle`, while it lies in the truck's
// bed, is the truck's middle (truck.mjs middle): within 2.4 m of it the
// bundle's outline sits no lower than 2 cm above the bed's floor;
// elsewhere, no lower than 0.02 m.
export function draw(prims, cam, tr, bedMiddle) {
  const { base, tip } = ends(tr);
  const floorAt = bedMiddle ? (qx, qz) => (Math.hypot(qx - bedMiddle[0], qz - bedMiddle[2]) < 2.4 ? TRUCK.bedFloor + 0.02 : 0.02) : () => 0.02;
  if (tr.sprungFor !== undefined) treeFigures(prims, cam, base, tip, { net: 0, open: (f) => spreadAt(tr, f), floorAt });
  else treeFigures(prims, cam, base, tip, { net: 1, open: Tree.wrapped, floorAt, bow: !!tr.bow });
}
