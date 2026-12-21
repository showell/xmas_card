// The dog's owner: who he keeps by and watches (`me.owner`, by name), and
// where on him he looks: his face.
//
//   ownerOf(me, world) -> his owner's state (world.actors[me.owner])
//   ownerFace(me, view) -> [x, y, z]   his face (his vehicle's place, while he rides)
//   OWNER_FACE                          how far up a face is, metres (anyone's he watches)

import { focusPoint } from "../../look/focus.mjs";

// His owner's face, metres up.
export const OWNER_FACE = 1.75;

export const ownerOf = (me, world) => world.actors[me.owner];
export const ownerFace = (me, view) => focusPoint(view.world, me.owner, OWNER_FACE);
