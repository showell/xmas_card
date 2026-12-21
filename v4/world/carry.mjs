// The sim's step 6: riders with their vehicle, and the tree with the truck
// while it lies in the bed (in a scene that has them).
//
//   carry(world, scene)

import { carryTree } from "../props/tree_in_bed.mjs";
import { carryRider } from "../props/truck.mjs";

export function carry(world, scene) {
  for (const a of Object.values(world.actors)) if (a.riding) carryRider(world.truck, a);
  if (world.tree) carryTree(world);
}
