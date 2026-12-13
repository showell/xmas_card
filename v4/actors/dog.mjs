// The dog: he always reacts. Out of doors his target is his owner, the
// husband: he keeps by him (dog/keeps_by_owner.mjs), and once he is told
// to lie down he stays down, watching him (dog/lies_watching.mjs). Shut
// in, he lies on his bed, or sits wherever he was told to wait.
//
// His parts, each its own module under dog/: his size, his gaits, his
// neck and gaze (the invariant and its one cheat), the dart out of the
// door, what is in his way, and where beside his owner he goes.

import { SPOTS, isOutdoors } from "../world/places.mjs";
import { TROTTING } from "./dog/gaits.mjs";
import { dartsOut } from "./dog/darts_out.mjs";
import { liesDown, liesWatching } from "./dog/lies_watching.mjs";
import { keepsByOwner } from "./dog/keeps_by_owner.mjs";

export const name = "dog";
export const gait = TROTTING;
// `down`: 0 standing, 1 lying; he lies down (and gets up) in a little under a second.
export const poseRates = { wag: 3, down: 1.5 };

// `owner`: the one he keeps by and watches, by name.
export function start(spot, heading, posture, owner) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0 }, settledFor: 0, owner };
}

export const tasks = {
  "goes out": dartsOut,
  "lies down": liesDown,
};

// His training. Outside: by his owner. Inside: on his bed, or sitting where he waits.
export function standing(me, view) {
  if (!isOutdoors([me.x, me.z])) { const posture = me.at === "dog's bed" ? "lying" : "sit"; return { walk: { speed: 0, heading: me.heading }, posture, pose: { wag: posture === "sit" ? 0.4 : 0 } }; }
  if (me.down) return liesWatching(me, view);
  return keepsByOwner(me, view);
}
