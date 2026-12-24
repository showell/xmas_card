// Her eyes on the dog: at the door her body stays square to the doorway
// (`me.doorHeading`), and her head tilts down to him, more the nearer he
// is (`headTilt`, her pose number, radians, at most 0.7).
//
//   watchesDog(me, world) -> { heading, headTilt }   radians both

import { dist } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";
import { whereIs } from "../../look/focus.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { STANDING_BEND } from "./hands.mjs";

// Her eyes' height, and the dog's back's.
// (Her eyes: her hips standing, her torso, neck and half her head up, in her units: robot_body.mjs.)
export const EYES = ((STANDING_BEND.hip + SIZE.torso + SIZE.neck + SIZE.headH / 2) * SCALE) / 100, DOG = 0.3;

export function watchesDog(me, world) {
  const tilt = clamp(steepness(EYES - DOG, dist([me.x, me.z], whereIs(world, "dog"))), 0, 0.7);
  return { heading: me.doorHeading, headTilt: tilt };
}
