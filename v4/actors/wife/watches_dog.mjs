// Her eyes on the dog: at the door her body stays square to the doorway
// (`me.doorHeading`), and her head turns on her shoulders to him
// (`headTurn`, her pose number, radians, to her right positive, as far as
// her neck turns) and tips down to him, more the nearer he is (`headTilt`,
// radians, at most 0.7, less half her lean, since her head tips with half
// of it: world/robot_rig.mjs). Steve: "When she steps out, we want her eyes
// to follow the dog, because it's her job to make sure the dog gets out ok."
//
//   watchesDog(me, world) -> { heading, headTurn, headTilt }   radians all
//   NECK_TURN                                                 the most her head turns, radians

import { dist, wrap } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";
import { whereIs } from "../../look/focus.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { STANDING_BEND } from "./hands.mjs";

// Her eyes' height, and the dog's back's.
// (Her eyes: her hips standing, her torso, neck and half her head up, in her units: robot_body.mjs.)
export const EYES = ((STANDING_BEND.hip + SIZE.torso + SIZE.neck + SIZE.headH / 2) * SCALE) / 100, DOG = 0.3;
// The most her head turns on her shoulders, either way: a robot's, as his (husband/glances.mjs MOST_TURN).
export const NECK_TURN = 1.5;

export function watchesDog(me, world) {
  const [x, z] = whereIs(world, "dog"), heading = me.doorHeading;
  const tilt = clamp(steepness(EYES - DOG, dist([me.x, me.z], [x, z])), 0, 0.7) - (me.pose.lean ?? 0) / 2;
  // (Turned from the way she faces this frame, which her decision keeps square to the doorway.)
  const turn = clamp(wrap(Math.atan2(x - me.x, z - me.z) - me.heading), -NECK_TURN, NECK_TURN);
  return { heading, headTurn: turn, headTilt: tilt };
}
