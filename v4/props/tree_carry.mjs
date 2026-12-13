// The tree carried: riding in the truck's bed, or held in a carrier's hands,
// and the rules for carrying it, which whoever carries it follows. The tree
// itself (its sizes, its state, falling and resting, how it looks) is
// tree.mjs's.
//
//   grip: { along, side, y, turn }: the tree's middle `along` metres ahead
//     of his hands and `side` metres to his right (negative, to his left),
//     at height `y` metres, its heading `turn` radians from his.
//
// The sim applies a carrier's decision: `grip` sets `held`, clears `inBed`
// and sets the grip; `gripRates` eases the grip toward a target; `release`
// clears `held`. This module places the tree from it, in step 6.
//
//   HANDS_AHEAD                                 how far ahead of him his hands are, metres
//   handsOf(carrier) -> [x, z]                  where a carrier's hands are
//   CARRY, HAUL_RATES, SET_DOWN                 the carrying rules' numbers (below)
//   gripWhereItIs(tree, carrier) -> grip        the grip it has where it lies
//   tailgate(park) -> [x, z]                    where he stands to take it from the bed
//   carryTree(world)                            the frame's step 6; writes world.tree

import { dirOf, wrap } from "../world/ground.mjs";
import { TREE_HALF, BED_BEHIND_WHEEL, BED_Y } from "./tree.mjs";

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
//   - Anyone not carrying it keeps clear of it, along its whole length,
//     further while it is held or falling, less once it lies still (the
//     dog: actors/dog/in_his_way.mjs).
export const CARRY = { along: -HANDS_AHEAD, side: -0.45, y: 1.0, turn: 0 };
export const HAUL_RATES = { along: 0.6, y: 0.35, side: 0.6, turn: 0.5 };
export const SET_DOWN = { y: 0.32, rate: 0.45 };
// The grip that holds the tree exactly where it lies now, from `carrier`'s hands.
export function gripWhereItIs(tree, carrier) {
  const [hx, hz] = handsOf(carrier), [dx, dz] = dirOf(carrier.heading);
  const along = (tree.x - hx) * dx + (tree.z - hz) * dz, side = (tree.x - hx) * dz - (tree.z - hz) * dx;
  return { along, side, y: tree.y, turn: wrap(tree.heading - carrier.heading) };
}

// Where he stands to take its tip from the bed of a truck parked nose north
// with its wheel at `park` ([x, z]): his hands at its tip.
export const tailgate = (park) => [park[0], park[1] - BED_BEHIND_WHEEL - TREE_HALF - HANDS_AHEAD];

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
