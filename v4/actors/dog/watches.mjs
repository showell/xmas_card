// What the dog looks at, and looks at, every frame: his owner's face; or,
// once told (`me.focus` "tree"), the tree's middle, as it goes down.
// Returns the point; the invariant is held in neck.mjs.

import { gazesAtOwner, gazesOn } from "./neck.mjs";

export function watches(me, view) {
  if (me.focus !== "tree") return gazesAtOwner(me, view);
  const tr = view.world.tree;
  return gazesOn(me, view, [tr.x, tr.y, tr.z], "the tree");
}
