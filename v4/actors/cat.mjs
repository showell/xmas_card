// The cat: told to stay on the sill. He does, alert and natural. He lies
// there, facing along the sill, watching (cat/watches.mjs). He starts out
// watching the husband (his truck, while he drives).
//
// What he watches changes only when he notices something: the call sheet
// cues it ("the dog is out the door"), and "notices" brings him up onto his
// feet, his back a little arched, his head turning down to it, his ears
// flicking. He can jump down off the sill into the room (cat/jumps_down.mjs).
//
// His parts, each its own module under cat/: his pose numbers, his
// watching, at rest, and the jump.

import { SPOTS } from "../world/places.mjs";
import { ON_THE_SILL } from "./cat/poses.mjs";
import { atRest } from "./cat/at_rest.mjs";
import { jumpsDown } from "./cat/jumps_down.mjs";

export const name = "cat";
// On the sill his body stays as it lies; his head does the watching.
export const gait = { accel: 2, decel: 3, yawRate: 0.7, yawAccel: 2 };
export { poseRates } from "./cat/poses.mjs";

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, y: 0.9, heading, speed: 0, yaw: 0, odometer: 0, watching: "husband", alert: false, pose: { ...ON_THE_SILL } };
}

export const tasks = {
  // He notices `subject`: he gets up, his back a little arched, his head
  // turns to it, his ears flick.
  "notices"(me, view, s) {
    me.watching = s.subject; me.noticedAt = view.t; me.alert = true;
    return { ...atRest(me, view), done: true, keep: true };
  },
  "jumps down": jumpsDown,
};

export const standing = atRest;
