// What the dog watches, and his gaze on it every frame (neck.mjs gazesOn,
// which holds the invariant): his owner's face; or, once told (`me.focus`
// "tree"), the tree's middle, as it goes down. Each turns `me.gaze` and
// returns the point he looks at, [x, y, z].
//
//   gazesAtOwner(me, view) -> [x, y, z]
//   gazesAtFocus(me, view) -> [x, y, z]

import { gazesOn } from "./neck.mjs";
import { ownerFace } from "./owner.mjs";

// His gaze on his owner's face.
export const gazesAtOwner = (me, view) => gazesOn(me, view, ownerFace(me, view), "his owner");

// His gaze on what he watches now.
export function gazesAtFocus(me, view) {
  if (me.focus !== "tree") return gazesAtOwner(me, view);
  const tr = view.world.tree;
  return gazesOn(me, view, [tr.x, tr.y, tr.z], "the tree");
}
