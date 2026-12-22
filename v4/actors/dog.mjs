// The dog, an actor (see the README's "Actors"). He never waits on a
// direction to react: his standing orders always give a decision. Out of
// doors everything he does is about his owner (`me.owner`, the husband in
// the arrival): he keeps by him (dog/keeps_by_owner.mjs); once told to lie
// down (dog/lies_down.mjs) he stays down, watching (dog/lies_watching.mjs);
// at attention he turns as a dog does, rising, stepping round and standing
// up (dog/attention.mjs). Indoors he lies on his bed, or sits where he is.
//
//   name                                   "dog"
//   gait                                   TROTTING (dog/gaits.mjs)
//   poseRates                              { wag, down, rise }, a second
//   start(spot, heading, posture, owner)   -> his state at "action"
//   movesLimbs(me, t)                      a paw step under way moves him
//   tasks                                  "goes out", "lies down", "flinches",
//                                          "stands attention", "watches"
//   standing(me, view) -> decision         his standing orders
//
// His parts, each its own module under dog/: his size; his poses, their
// blending and his skeleton; his gaits; his owner; his neck and gaze (the
// invariant and its one cheat) and what he watches; the dart out of the
// door; lying down, lying watching, and attention; which paw steps next
// (stepping round), a paw step, standing up, turning on his feet, standing
// watching; what is in his way, and where beside his owner he goes.

import { SPOTS, isOutdoors } from "../world/places.mjs";
import { TROTTING } from "./dog/gaits.mjs";
import { dartsOut } from "./dog/darts_out.mjs";
import { liesDown } from "./dog/lies_down.mjs";
import { liesWatching } from "./dog/lies_watching.mjs";
import { atAttention, movesOnPaws } from "./dog/attention.mjs";
import { keepsByOwner } from "./dog/keeps_by_owner.mjs";
import { flinches } from "./dog/flinches.mjs";

export const name = "dog";
export const gait = TROTTING;
// `down`: 0 standing, 1 lying; he lies down (and gets up) in a little under
// a second. `rise`: 0 lying, 1 propped on his front legs; lazily, in about
// a second.
export const poseRates = { wag: 3, down: 1.5, rise: 1.1 };

// His state at "action": at the spot named `spot`, facing `heading`
// (radians), still, in `posture` ("sit", "lying", ...). `owner`: the actor
// he keeps by and watches, by name.
export function start(spot, heading, posture, owner) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0, rise: 0 }, bend: 0, settledFor: 0, owner };
}

// When bodies move (the sim's step 5): a paw step under way moves him
// (dog/paw_step.mjs).
export const movesLimbs = movesOnPaws;

export const tasks = {
  "goes out": dartsOut,
  "lies down": liesDown,
  // Lying, at something sudden close by: a jolt, a scoot back, and he settles (dog/flinches.mjs).
  flinches,
  // At attention (`me.attention`, from "lying"): from this frame on, down,
  // he turns to keep his owner in view as a dog does, rising onto his
  // front paws and stepping round. Done at once; his standing orders
  // carry it on.
  "stands attention"(me, view) {
    me.attention = "lying";
    return { ...atAttention(me, view), done: true, keep: true };
  },
  // His eyes leave his owner for `what` (`me.focus`: a thing in the world
  // by name, as "tree", or another actor) and follow it (dog/watches.mjs);
  // his body still turns for his owner. Done at once.
  watches(me, view, s) {
    me.focus = s.what;
    return { ...staysDown(me, view), done: true, keep: true };
  },
};

// Told to stay down: lying, watching; or at attention.
const staysDown = (me, view) => (me.attention ? atAttention(me, view) : liesWatching(me, view));

// His standing orders. Down (`me.down`), he stays down, watching, indoors or
// out. Else, indoors: still, lying if he is at his bed, else sitting; out of
// doors: he keeps by his owner.
export function standing(me, view) {
  if (me.down && !isOutdoors([me.x, me.z])) return staysDown(me, view);
  if (!isOutdoors([me.x, me.z])) { const posture = me.at === "dog's bed" ? "lying" : "sit"; return { walk: { speed: 0, heading: me.heading }, posture, pose: { wag: posture === "sit" ? 0.4 : 0 } }; }
  if (me.down) return staysDown(me, view);
  return keepsByOwner(me, view);
}
