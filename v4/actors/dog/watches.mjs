// What the dog watches, and his gaze on it every frame (neck.mjs gazesOn,
// which holds the invariant): his owner's face; or, once told (`me.focus`,
// what the direction "watches" names), that: a thing in the world by its
// name (the tree: its middle, as it goes down) or another actor (his
// face). Each turns `me.gaze` and returns the point he looks at, [x, y, z].
//
//   gazesAtOwner(me, view) -> [x, y, z]
//   gazesAtFocus(me, view) -> [x, y, z]

import { gazesOn } from "./neck.mjs";
import { ownerFace, OWNER_FACE } from "./owner.mjs";
import { focusPoint } from "../../look/focus.mjs";

// His gaze on his owner's face.
export const gazesAtOwner = (me, view) => gazesOn(me, view, ownerFace(me, view), "his owner");

// His gaze on what he watches now.
export function gazesAtFocus(me, view) {
  const f = me.focus, world = view.world;
  if (!f || f === me.owner) return gazesAtOwner(me, view);
  if (world.actors[f]) return gazesOn(me, view, focusPoint(world, f, OWNER_FACE), `the ${f}`);
  const thing = world[f];
  if (!thing) throw new Error(`[dog] he is told to watch "${f}", and there is no such thing in the world`);
  return gazesOn(me, view, [thing.x, thing.y, thing.z], `the ${f}`);
}
