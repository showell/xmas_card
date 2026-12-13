// The tree, bagged: a bundle LENGTH long lying on its side, taller stood up
// than the front door and shorter than the ceiling (tests/story.test.mjs
// holds it to that). It is in one of four states: in the truck's bed it
// rides the truck; held, it follows its carrier's hands; let go, it falls
// under gravity; on the ground, it rests. Riding and held, it is placed by
// tree_carry.mjs, which also holds the rules for carrying it.
//
//   tree: { x, y, z, heading, inBed, slid, held, grip, vy, resting }
//     x, y, z   its middle, metres (y the trunk's height off the ground)
//     heading   radians, the way its base points
//     inBed     lying in the truck's bed, level on its floor, riding the truck
//     slid      how far it has been drawn back along the bed from its
//               place there, metres (0 stowed)
//     held      the carrier's actor name, or null (held while in the bed:
//               he slides it along the bed floor)
//     grip      where it is in the carrier's hands (tree_carry.mjs)
//     vy        its upward speed while it falls, m/s
//     resting   it lies on the ground
//
// Who writes it: this module, in the frame's step 1 (stepTree);
// tree_carry.mjs, in step 6 (carryTree); the sim, applying a carrier's
// decision.
//
//   LENGTH, TREE_HALF, LYING_Y                  sizes, metres
//   CG_FROM_BASE                                its centre of gravity, metres from its base
//   WIDEST                                      its widest tier's radius, metres
//   BED_BEHIND_WHEEL, BED_Y                     its place in the truck's bed, metres
//   radiusOf(station) -> metres                 the bundle's radius `station` metres from its base
//   pointAt(tree, station) -> [x, y, z]         the point of its axis `station` metres from its base
//   stepTree(world)                             the frame's step 1; writes world.tree
//   ends(tree) -> { base, tip }                 its two ends, [x, y, z]
//   draw(prims, cam, tree, bedMiddle)           drawn, bagged (tree_art.mjs)

import { DT } from "../world/clock.mjs";
import { dirOf } from "../world/ground.mjs";
import { Tree, treeFigures, radiusAt } from "./tree_art.mjs";
import { SIZE as TRUCK } from "./truck.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// A tree is a cone on a trunk: its weight sits toward the butt, at four
// tenths of its length from the base.
export const CG_FROM_BASE = 0.4 * LENGTH;
// Its trunk's height when it lies bagged on the ground.
export const LYING_Y = 0.2;
// The bundle's radius `station` metres from its base (tree_art.mjs, netted).
export const radiusOf = (station) => radiusAt(Math.max(0, Math.min(1, station / LENGTH)));
// Its widest tier's radius, metres (it lies on that tier).
export const WIDEST = Math.max(...Array.from({ length: 241 }, (_, i) => radiusOf((i / 240) * LENGTH)));
// In the bed: its base against the bed's front wall, its middle this far
// behind the truck's wheel; level on the bed's floor, on its widest tier;
// its tip a little past the tailgate.
export const BED_BEHIND_WHEEL = TRUCK.wheelToBedFront + 0.02 + TREE_HALF, BED_Y = TRUCK.bedFloor + WIDEST;

// The point of its axis `station` metres from its base, [x, y, z].
export function pointAt(tr, station) {
  const [dx, dz] = dirOf(tr.heading), k = TREE_HALF - station;
  return [tr.x + dx * k, tr.y, tr.z + dz * k];
}

// Step 1 of the frame: falling, if let go. When it reaches LYING_Y it
// rests, and makes a soft sound, "the tree thumps down".
export function stepTree(world) {
  const tr = world.tree;
  if (tr.inBed || tr.held || tr.resting) return;
  tr.y += tr.vy * DT;
  tr.vy -= 9.8 * DT;
  if (tr.y <= LYING_Y) {
    tr.y = LYING_Y; tr.vy = 0; tr.resting = true;
    world.sounds.push({ name: "the tree thumps down", at: [tr.x, tr.z], loud: false });
  }
}

// Its two ends, [x, y, z].
export function ends(tr) {
  const [dx, dz] = dirOf(tr.heading);
  return { base: [tr.x + dx * TREE_HALF, tr.y, tr.z + dz * TREE_HALF], tip: [tr.x - dx * TREE_HALF, tr.y, tr.z - dz * TREE_HALF] };
}

// Drawn bagged into `prims`; `bedMiddle`, while it lies in the truck's
// bed, is the truck's middle (truck.mjs middle): within 2.4 m of it the
// bundle's outline sits no lower than the bed's floor, 0.57 m up;
// elsewhere, no lower than 0.02 m.
export function draw(prims, cam, tr, bedMiddle) {
  const { base, tip } = ends(tr);
  const floorAt = bedMiddle ? (qx, qz) => (Math.hypot(qx - bedMiddle[0], qz - bedMiddle[2]) < 2.4 ? 0.57 : 0.02) : () => 0.02;
  treeFigures(prims, cam, base, tip, { net: 1, open: Tree.wrapped, floorAt });
}
