// The tree, bagged: a bundle LENGTH long lying on its side, taller stood up
// than the front door and shorter than the ceiling (tests/story.test.mjs
// holds it to that). It is in one of four states: in the truck's bed it
// rides the truck; held, it follows its carrier's hands; let go, it falls
// under gravity; on the ground, it rests.
//
//   tree: { x, y, z, heading, inBed, held, grip, vy, resting }
//     x, y, z   its middle, metres (y the trunk's height off the ground)
//     heading   radians, the way its base points
//     inBed     riding in the truck's bed
//     held      the carrier's actor name, or null
//     grip      where it is in the carrier's hands (below)
//     vy        its upward speed while it falls, m/s
//     resting   it lies on the ground
//   grip: { along, side, y, turn }: its middle `along` metres ahead of his
//     hands and `side` metres to his right (negative, to his left), at
//     height `y` metres, its heading `turn` radians from his.
//
// Who writes it: this module, in the frame's steps 1 (stepTree) and 6
// (carryTree); the sim, applying a carrier's decision (`grip` sets `held`,
// clears `inBed` and sets the grip; `gripRates` eases the grip toward a
// target; `release` clears `held`).
//
//   LENGTH, TREE_HALF, LYING_Y, HANDS_AHEAD   sizes, metres
//   handsOf(carrier) -> [x, z]                  where a carrier's hands are
//   CARRY, HAUL_RATES, SET_DOWN                 the carrying rules' numbers (below)
//   gripWhereItIs(tree, carrier) -> grip        the grip it has where it lies
//   clearance(tree) -> metres                   how far others keep from its middle
//   tailgate(park) -> [x, z]                    where he stands to take it from the bed
//   stepTree(world), carryTree(world)           the frame's steps 1 and 6; write world.tree
//   ends(tree) -> { base, tip }                 its two ends, [x, y, z]
//   draw(prims, cam, tree, bedMiddle)           drawn, bagged (tree_art.mjs)
//
// And the rules for carrying it, which whoever carries it follows.

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { Tree, treeFigures } from "./tree_art.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// Its trunk's height when it lies bagged on the ground.
export const LYING_Y = 0.2;
// In the bed: its middle this far behind the truck's wheel, at this height;
// its base against the cab, its tip a little past the tailgate.
const BED_BEHIND_WHEEL = 2.25, BED_Y = 0.75;
// A carrier's hands: this far ahead of where he stands, on his heading.
export const HANDS_AHEAD = 0.45;

// Where a carrier's hands are on the ground plane: HANDS_AHEAD along his heading.
export const handsOf = (carrier) => { const [dx, dz] = dirOf(carrier.heading); return [carrier.x + dx * HANDS_AHEAD, carrier.z + dz * HANDS_AHEAD]; };

// The rules for carrying it:
//   - Take hold of it where it is: the grip is wherever it lies from the
//     hands, so nothing jumps.
//   - Carry it at its centre of gravity (CARRY): its middle beside his body
//     (`along` cancels HANDS_AHEAD), 0.45 m to his left under his arm (away
//     from the camera), 1.0 m up, lengthwise along his heading.
//   - Haul it in hand over hand, slowly, to that hold, and lift it clear
//     (HAUL_RATES: how fast each grip number eases, m/s and radians a second).
//   - Set it down: lower it to SET_DOWN.y (metres, at SET_DOWN.rate m/s)
//     before letting go.
//   - Anyone not carrying it keeps clear of it (clearance): past its ends,
//     further while it is held or falling, less once it lies still.
export const CARRY = { along: -HANDS_AHEAD, side: -0.45, y: 1.0, turn: 0 };
export const HAUL_RATES = { along: 0.6, y: 0.35, side: 0.6, turn: 0.5 };
export const SET_DOWN = { y: 0.32, rate: 0.45 };
// The grip that holds the tree exactly where it lies now, from `carrier`'s hands.
export function gripWhereItIs(tree, carrier) {
  const [hx, hz] = handsOf(carrier), [dx, dz] = dirOf(carrier.heading);
  const along = (tree.x - hx) * dx + (tree.z - hz) * dz, side = (tree.x - hx) * dz - (tree.z - hz) * dx;
  return { along, side, y: tree.y, turn: wrap(tree.heading - carrier.heading) };
}
// How far from its middle others keep, metres: nothing in the bed; half
// its length and 0.3 m lying still; half its length and 0.9 m otherwise.
export const clearance = (tree) => (tree.inBed ? 0 : tree.resting ? TREE_HALF + 0.3 : TREE_HALF + 0.9);

// Where he stands to take its tip from the bed of a truck parked nose north
// with its wheel at `park` ([x, z]): his hands at its tip.
export const tailgate = (park) => [park[0], park[1] - BED_BEHIND_WHEEL - TREE_HALF - HANDS_AHEAD];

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

// Step 6 of the frame: in the bed it rides the truck, its base toward the
// cab; held, it is placed by its grip from its carrier's hands, as he now
// stands.
export function carryTree(world) {
  const tr = world.tree;
  if (tr.inBed) {
    const t = world.truck, [dx, dz] = dirOf(t.heading);
    tr.x = t.x - dx * BED_BEHIND_WHEEL; tr.z = t.z - dz * BED_BEHIND_WHEEL; tr.y = BED_Y; tr.heading = t.heading;
  } else if (tr.held) {
    const r = world.actors[tr.held], [hx, hz] = handsOf(r), [dx, dz] = dirOf(r.heading);
    const g = tr.grip, side = g.side ?? 0;
    tr.x = hx + dx * g.along + dz * side; tr.z = hz + dz * g.along - dx * side; tr.y = g.y; tr.heading = r.heading + (g.turn ?? 0);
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
