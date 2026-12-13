// Her eyes on the dog: at the door her body stays square to the doorway
// (`me.doorHeading`), and her head tilts down to him, more the nearer he
// is (`headTilt`, her pose number, radians, at most 0.7).
//
//   watchesDog(me, world) -> { heading, headTilt }   radians both

import { dist } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";
import { whereIs } from "../../look/focus.mjs";

// Her eyes' height, and the dog's back's.
const EYES = 1.55, DOG = 0.3;

export function watchesDog(me, world) {
  const tilt = clamp(steepness(EYES - DOG, dist([me.x, me.z], whereIs(world, "dog"))), 0, 0.7);
  return { heading: me.doorHeading, headTilt: tilt };
}
