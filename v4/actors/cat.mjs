// The cat: told to stay on the sill. He does, and looks natural doing it:
// slow blinks, a tail tip that flicks, ears that turn to a sound.

import { SPOTS } from "../world/house.mjs";
import { headingTo } from "../world/body.mjs";

export const name = "cat";
export const gait = { accel: 2, decel: 3, yawRate: 3, yawAccel: 10 };
export const poseRates = { eye: 4, flick: 2.5, ear: 3 };

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, y: 0.9, heading, speed: 0, yaw: 0, odometer: 0, pose: { eye: 1, flick: 0.5, ear: 0 } };
}

export const tasks = {};

// He watches the action: his head and body turn to the husband (in the
// truck, the truck). A blink every few seconds, held shut a moment (a slow
// blink); the tail tip flicks on its own rhythm; a sound turns his ears.
export function standing(me, view) {
  const t = view.t, cycle = t % 4.3, blink = cycle > 3.6 && cycle < 4.1;
  if (view.heard.length) me.heardAt = t;
  const ear = me.heardAt !== undefined && t - me.heardAt < 1.2 ? 1 : 0;
  const r = view.world.actors.robot, at = r.riding ? [view.world.truck.x, view.world.truck.z] : [r.x, r.z];
  return { walk: { speed: 0, heading: headingTo([me.x, me.z], at) }, pose: { eye: blink ? 0.1 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.3), ear } };
}
