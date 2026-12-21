// The sim's step 6: riders with their vehicle, the tree with its carrier,
// and then the carrier's hands on the tree (his cast's `holdsTree`), so
// hands and tree agree every frame.
//
//   carry(world, scene)

import { carryTree } from "../props/tree_carry.mjs";
import { carryRider } from "../props/truck.mjs";

export function carry(world, scene) {
  for (const a of Object.values(world.actors)) if (a.riding) carryRider(world.truck, a);
  carryTree(world);
  const by = world.tree.held;
  if (by && !world.tree.placed && scene.cast[by].holdsTree) Object.assign(world.actors[by].pose, scene.cast[by].holdsTree(world.actors[by], world.tree));
}
