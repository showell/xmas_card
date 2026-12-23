// What the dog watches, and his gaze on it every frame (neck.mjs gazesOn,
// which holds the invariant): his owner's face; or, once told (`me.focus`,
// what the direction "watches" names), that: a thing in the world by its
// name (the tree: its middle, as it goes down), another actor (his
// face), or "what his owner holds": the ornament in his owner's hand, like a
// ball, and the one just hung for a moment (LINGER), else his owner's face
// (Steve 12-23: "follow the ornaments from hand to tree, and then follow his
// owner's eyes on the reach back"); or a spot by its name (world/places.mjs
// SPOTS: the way a sound came from). Each turns `me.gaze` and returns the
// point he looks at, [x, y, z].
//
//   gazesAtOwner(me, view) -> [x, y, z]
//   gazesAtFocus(me, view) -> [x, y, z]

import { gazesOn } from "./neck.mjs";
import { ownerFace, OWNER_FACE } from "./owner.mjs";
import { focusPoint } from "../../look/focus.mjs";
import { SPOTS } from "../../world/places.mjs";

const SPOT_HEIGHT = 1.0;

// His gaze on his owner's face.
export const gazesAtOwner = (me, view) => gazesOn(me, view, ownerFace(me, view), "his owner");

// He looks at an ornament just hung this long before his eyes go back to his owner, seconds.
const LINGER = 0.4;

// His gaze on what he watches now.
export function gazesAtFocus(me, view) {
  const f = me.focus, world = view.world;
  if (!f || f === me.owner) return gazesAtOwner(me, view);
  if (f === "what his owner holds") {
    const balls = world.ornaments ?? [], held = balls.find((o) => o.held) ?? balls.find((o) => !o.held && view.t - o.hungAt < LINGER);
    return held ? gazesOn(me, view, held.at, "the ornament") : gazesAtOwner(me, view);
  }
  if (world.actors[f]) return gazesOn(me, view, focusPoint(world, f, OWNER_FACE), `the ${f}`);
  // A spot by its name: the way a sound came from (her call, through the arch), at a person's height.
  if (SPOTS[f]) return gazesOn(me, view, [SPOTS[f][0], SPOT_HEIGHT, SPOTS[f][1]], `the ${f}`);
  const thing = world[f];
  if (!thing) throw new Error(`[dog] he is told to watch "${f}", and there is no such thing in the world`);
  return gazesOn(me, view, [thing.x, thing.y, thing.z], `the ${f}`);
}
