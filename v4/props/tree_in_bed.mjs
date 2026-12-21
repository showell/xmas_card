// The tree in the truck's bed: what it lies on there, how far inside the
// bed's end its centre of gravity is, and riding the truck as it is stowed.
// (The tree itself, its sizes and how it looks, is tree.mjs's.)
//
//   EDGE_MARGIN                               drawn out, its centre of gravity stays this far inside the bed's end
//   STOWED                                    its place in the bed as it rides: { back, side, turn }
//   bedSupport(truck) -> supportAt(x, z)      what it lies on in or behind the bed (tree.mjs)
//   cgInside(tree, truck) -> metres           how far inside the bed's end its centre of
//                                             gravity lies, along the truck
//   carryTree(world)                          the frame's step 6: in the bed it rides the
//                                             truck where it lies (`bed`, else STOWED),
//                                             settled on the floor; writes world.tree

import { dirOf } from "../world/ground.mjs";
import { CG_FROM_BASE, BED_BEHIND_WHEEL, pointAt, restOn } from "./tree.mjs";
import { SIZE as TRUCK } from "./truck.mjs";
import { sizeOf } from "./truck_size.mjs";

// Drawn out, its centre of gravity stays this far inside the bed's end, metres.
export const EDGE_MARGIN = 0.15;

// In the bed: its middle `back` metres behind the truck's wheel and `side`
// metres right of its middle line, its heading `turn` radians from the
// truck's. Stowed, its butt against the bed's front wall.
export const STOWED = { back: BED_BEHIND_WHEEL, side: 0, turn: 0 };

// What the tree lies on, in or behind the truck's bed: the bed's floor
// over the bed, the ground elsewhere.
export function bedSupport(truck) {
  const S = sizeOf(truck);
  const [dx, dz] = dirOf(truck.heading);
  return (x, z) => {
    const rx = x - truck.x, rz = z - truck.z, behind = -(rx * dx + rz * dz), side = rx * dz - rz * dx;
    return behind >= S.wheelToBedFront && behind <= S.wheelToTailgate && Math.abs(side) <= S.bedHalfWidth ? S.bedFloor : 0;
  };
}

export function cgInside(tree, truck) {
  const [dx, dz] = dirOf(truck.heading), cg = pointAt(tree, CG_FROM_BASE);
  return TRUCK.wheelToTailgate - ((truck.x - cg[0]) * dx + (truck.z - cg[2]) * dz);
}

// Step 6 of the frame: in the bed it lies on the floor as it settles
// (tree.mjs restOn), riding the truck where it lies. Moved by a plan
// (world/apply.mjs `placed`), it is where the plan put it.
export function carryTree(world) {
  const tr = world.tree;
  if (tr.placed || !tr.inBed) return;
  const t = world.truck, [dx, dz] = dirOf(t.heading);
  const bed = tr.bed ?? STOWED;
  tr.x = t.x - dx * bed.back + dz * bed.side; tr.z = t.z - dz * bed.back - dx * bed.side; tr.heading = t.heading + bed.turn;
  const rest = restOn(tr, bedSupport(t));
  tr.y = rest.y; tr.pitch = rest.pitch;
}
