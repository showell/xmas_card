// The tree, bagged: a bundle lying on its side, taller stood up than the
// front door and shorter than the ceiling (tests/story.test.mjs holds it to
// that). Its state is its middle { x, y, z } (y the trunk's height off the
// ground), its heading (the way its base points) and who has it: in the
// truck's bed it rides the truck; held, it moves with his hands; let go, it
// falls under gravity until it lies on the ground.
//
//   tree: { x, y, z, heading, inBed, held, grip, vy, resting }
//   grip: { along, side, y, turn }: its middle this far ahead of his hands
//   and this far to his right, at height y, turned this far from his heading.
//
// And the rules for carrying it, which whoever carries it follows.

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { Tree, treeFigures } from "../../v3/draw/art/props.mjs";

export const LENGTH = 2.4;
export const TREE_HALF = LENGTH / 2;
// Its trunk's height lying bagged on the ground (v1's lyingY, netted).
export const LYING_Y = 0.2;
// In the bed: its middle this far behind the truck's wheel, at this height;
// its base against the cab, its tip a little past the tailgate.
const BED_BEHIND_WHEEL = 2.25, BED_Y = 0.75;
// His hands: this far ahead of him.
export const HANDS_AHEAD = 0.45;

export const handsOf = (carrier) => { const [dx, dz] = dirOf(carrier.heading); return [carrier.x + dx * HANDS_AHEAD, carrier.z + dz * HANDS_AHEAD]; };

// The rules for carrying it:
//   - Take hold of it where it is: the grip is wherever it lies from the
//     hands, so nothing jumps.
//   - Carry it at its centre of gravity: its middle level with him, at his
//     left side under his arm (away from the camera), lengthwise along him.
//   - Haul it in hand over hand, slowly, to that hold; lift it clear.
//   - Set it down: lower it near the ground before letting go.
//   - Anyone not carrying it keeps clear of it: past its ends, further while
//     it is held or swinging, less once it lies still.
export const CARRY = { along: -HANDS_AHEAD, side: -0.45, y: 1.0, turn: 0 };
export const HAUL_RATES = { along: 0.6, y: 0.35, side: 0.6, turn: 0.5 };
export const SET_DOWN = { y: 0.32, rate: 0.45 };
export function gripWhereItIs(tree, carrier) {
  const [hx, hz] = handsOf(carrier), [dx, dz] = dirOf(carrier.heading);
  const along = (tree.x - hx) * dx + (tree.z - hz) * dz, side = (tree.x - hx) * dz - (tree.z - hz) * dx;
  return { along, side, y: tree.y, turn: wrap(tree.heading - carrier.heading) };
}
export const clearance = (tree) => (tree.inBed ? 0 : tree.resting ? TREE_HALF + 0.3 : TREE_HALF + 0.9);

// Where he stands to take its tip from the bed of a truck parked at `park`:
// his hands at its tip.
export const tailgate = (park) => [park[0], park[1] - BED_BEHIND_WHEEL - TREE_HALF - HANDS_AHEAD];

// Step 1 of the frame: falling, if let go.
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

// Step 6 of the frame: in the bed it rides the truck; held, it follows his hands.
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
// bed, is the truck's middle (it rests on the bed's floor there).
export function draw(prims, cam, tr, bedMiddle) {
  const { base, tip } = ends(tr);
  const floorAt = bedMiddle ? (qx, qz) => (Math.hypot(qx - bedMiddle[0], qz - bedMiddle[2]) < 2.4 ? 0.57 : 0.02) : () => 0.02;
  treeFigures(prims, cam, base, tip, { net: 1, open: Tree.wrapped, floorAt });
}
