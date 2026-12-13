// The dog's owner: who he keeps by and watches (`me.owner`, by name), and
// where on him he looks: his face.

import { focusPoint } from "../../look/focus.mjs";

// His owner's face, metres up.
const OWNER_FACE = 1.75;

export const ownerOf = (me, world) => world.actors[me.owner];
export const ownerFace = (me, view) => focusPoint(view.world, me.owner, OWNER_FACE);
