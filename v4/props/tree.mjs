// The tree, bagged: a 2.4 m bundle lying on its side (taller than the
// front door's 2.1 m, shorter than the 2.6 m ceiling). Its state is its
// middle { x, y, z } (y the trunk's height off the ground), its heading
// (the way its base points) and who has it: in the truck's bed it rides
// the truck; held, it moves with his hands; let go, it falls under gravity
// until it lies on the ground.
//
//   tree: { x, y, z, heading, inBed, held, grip, vy, resting }
//   grip: { along, side, y, turn }: its middle this far ahead of his hands
//   and this far to his right, at height y, turned this far from his heading.

import { DT, dirOf } from "../world/body.mjs";

export const TREE_HALF = 2.4 / 2;
// Its trunk's height lying bagged on the ground (v1's lyingY, netted).
export const LYING_Y = 0.2;
// In the bed: its middle this far behind the truck's wheel, at this height;
// its base against the cab, its tip a little past the tailgate.
const BED_BEHIND_WHEEL = 2.25, BED_Y = 0.75;
// His hands: this far ahead of him (he is big: 2.1 m tall).
export const HANDS_AHEAD = 0.45;

export const handsOf = (robot) => { const [dx, dz] = dirOf(robot.heading); return [robot.x + dx * HANDS_AHEAD, robot.z + dz * HANDS_AHEAD]; };

// Step 1: falling, if let go.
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

// Step 6: in the bed it rides the truck; held, it follows his hands.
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
