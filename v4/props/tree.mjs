// The tree, bagged: a bundle LENGTH long lying on its side, taller stood up
// than the front door and shorter than the ceiling (tests/story.test.mjs
// holds it to that). It is in one of four states: in the truck's bed it
// rides the truck; held, it follows its carrier's hands; let go, it falls
// under gravity; on the ground, it rests. Riding and held, it is placed by
// tree_carry.mjs, which also holds the rules for carrying it.
//
//   tree: { x, y, z, heading, inBed, held, grip, vy, resting }
//     x, y, z   its middle, metres (y the trunk's height off the ground)
//     heading   radians, the way its base points
//     inBed     riding in the truck's bed
//     held      the carrier's actor name, or null
//     grip      where it is in the carrier's hands (tree_carry.mjs)
//     vy        its upward speed while it falls, m/s
//     resting   it lies on the ground
//
// Who writes it: this module, in the frame's step 1 (stepTree);
// tree_carry.mjs, in step 6 (carryTree); the sim, applying a carrier's
// decision.
//
//   LENGTH, TREE_HALF, LYING_Y                  sizes, metres
//   BED_BEHIND_WHEEL, BED_Y                     its place in the truck's bed, metres
//   stepTree(world)                             the frame's step 1; writes world.tree
//   ends(tree) -> { base, tip }                 its two ends, [x, y, z]
//   draw(prims, cam, tree, bedMiddle)           drawn, bagged (tree_art.mjs)

import { DT } from "../world/clock.mjs";
import { dirOf } from "../world/ground.mjs";
import { Tree, treeFigures } from "./tree_art.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// Its trunk's height when it lies bagged on the ground.
export const LYING_Y = 0.2;
// In the bed: its middle this far behind the truck's wheel, at this height;
// its base against the cab, its tip a little past the tailgate.
export const BED_BEHIND_WHEEL = 2.25, BED_Y = 0.75;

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
