// The dog: he always reacts. Out of doors his target is his owner, the
// husband: he keeps by him (dog/keeps_by_owner.mjs), and once he is told
// to lie down (dog/lies_down.mjs) he stays down, watching him
// (dog/lies_watching.mjs); at attention he turns as a dog does, rising,
// stepping round and standing up (dog/attention.mjs). Shut in, he lies on
// his bed, or sits wherever he was told to wait.
//
// His parts, each its own module under dog/: his size; his poses, their
// blending and his skeleton; his gaits; his owner; his neck and gaze (the
// invariant and its one cheat) and what he watches; the dart out of the
// door; lying down, lying watching, and attention; which paw steps next
// (twist), a paw step, standing up, turning on his feet, standing
// watching; what is in his way, and where beside his owner he goes.

import { SPOTS, isOutdoors } from "../world/places.mjs";
import { TROTTING } from "./dog/gaits.mjs";
import { dartsOut } from "./dog/darts_out.mjs";
import { liesDown } from "./dog/lies_down.mjs";
import { liesWatching } from "./dog/lies_watching.mjs";
import { atAttention, movesOnPaws } from "./dog/attention.mjs";
import { keepsByOwner } from "./dog/keeps_by_owner.mjs";

export const name = "dog";
export const gait = TROTTING;
// `down`: 0 standing, 1 lying; he lies down (and gets up) in a little under
// a second. `rise`: 0 lying, 1 propped on his front legs; lazily, in about
// a second.
export const poseRates = { wag: 3, down: 1.5, rise: 1.1 };

// `owner`: the one he keeps by and watches, by name.
export function start(spot, heading, posture, owner) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0, rise: 0 }, bend: 0, settledFor: 0, owner };
}

// When bodies move: a paw step under way moves him (dog/paw_step.mjs).
export const movesLimbs = movesOnPaws;

export const tasks = {
  "goes out": dartsOut,
  "lies down": liesDown,
  // At attention: from now on, down, he turns to keep his owner in view
  // as a dog does, rising onto his front paws and stepping round.
  "stands attention"(me, view) {
    me.attention = "lying";
    return { ...atAttention(me, view), done: true, keep: true };
  },
  // His eyes leave his owner for the tree, and follow it down.
  "watches the tree down"(me, view) {
    me.focus = "tree";
    return { ...staysDown(me, view), done: true, keep: true };
  },
};

// Told to stay down: lying, watching; or at attention.
const staysDown = (me, view) => (me.attention ? atAttention(me, view) : liesWatching(me, view));

// His training. Outside: by his owner. Inside: on his bed, or sitting where he waits.
export function standing(me, view) {
  if (!isOutdoors([me.x, me.z])) { const posture = me.at === "dog's bed" ? "lying" : "sit"; return { walk: { speed: 0, heading: me.heading }, posture, pose: { wag: posture === "sit" ? 0.4 : 0 } }; }
  if (me.down) return staysDown(me, view);
  return keepsByOwner(me, view);
}
