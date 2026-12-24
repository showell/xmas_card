// The cat: told to stay on the sill. He does, alert and natural. He lies
// there, facing along the sill, watching (cat/watches.mjs). He starts out
// watching the husband (his truck, while he drives).
//
// What he watches changes only when he notices something: the call sheet
// cues it ("the dog is out the door"), and "notices" brings him up onto his
// feet, his back a little arched, his head turning to it, his tail tip
// twitching. He can jump down off the sill into the room (cat/jumps_down.mjs).
//
//   name                        "cat"
//   gait, poseRates             his body's limits (poseRates: cat/poses.mjs)
//   start(spot, heading) -> me  lying on the sill at SPOTS[spot], 0.9 m up
//   tasks                       "notices" (`subject`, an actor's name), "keeps an eye on"
//                               (`subject`; `coy`: low and quiet about it), "jumps down" (`to`, a spot),
//                               "runs to" (`way`: cat/walks.mjs), "jumps up" (`to`, `onto`, `facing`: cat/jumps_up.mjs),
//                               "scans" (`subject`), "gets up" (cat/scans.mjs),
//                               "hops down" (`to`, `onto`: cat/hops_down.mjs), "stalks" (`way`, `hunting`: cat/stalks.mjs),
//                               "eyes" (`subject`: low where he is, watching it; never done; `event`, made as
//                               he settles to it)
//   standing(me, view)          at rest (cat/at_rest.mjs)
//
// His state, `me`: { x, z, y, heading, speed, yaw, odometer, watching,
// alert, pose }, `y` the height he lies or stands at, metres. "notices"
// writes `watching`, `noticedAt` (seconds) and `alert`; watching writes
// `heardAt`; the sim writes `flight` while he is in the air.
//
// His parts, each its own module under cat/: his shapes, skeleton and pose
// numbers, his head's aim, his watching, at rest, and the jump.

import { SPOTS } from "../world/places.mjs";
import { ON_THE_SILL } from "./cat/poses.mjs";
import { atRest } from "./cat/at_rest.mjs";
import { jumpsDown } from "./cat/jumps_down.mjs";
import { jumpsUp } from "./cat/jumps_up.mjs";
import { runsTo } from "./cat/walks.mjs";
import { hopsDown } from "./cat/hops_down.mjs";
import { scans, getsUp } from "./cat/scans.mjs";
import { stalks, LOW } from "./cat/stalks.mjs";
import { watches } from "./cat/watches.mjs";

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
  // turns to it, his tail tip twitches.
  "notices"(me, view, s) {
    me.watching = s.subject; me.noticedAt = view.t; me.alert = true;
    return { ...atRest(me, view), done: true, keep: true };
  },
  // He keeps an eye on `subject` from where he is, coy if told (cat/watches.mjs).
  "keeps an eye on"(me, view, s) {
    me.watching = s.subject; me.coy = !!s.coy;
    return { ...atRest(me, view), done: true, keep: true };
  },
  "jumps down": jumpsDown,
  // Indoors (scene entering-house): he dashes somewhere, and jumps up onto the armchair.
  "runs to": runsTo,
  "jumps up": jumpsUp,
  // Scene mischief: down off the armchair, quietly, and on to the tree.
  "hops down": hopsDown,
  stalks,
  scans,
  "gets up": getsUp,
  // He stays low where he is, his eyes on `subject`, as long as the scene lasts; `event`, if given,
  // made as he settles to it (scene mischief: "the cat is set to pounce", the editor's cue).
  "eyes"(me, view, s, mem) {
    me.watching = s.subject;
    const events = s.event && !mem.said ? [{ name: s.event }] : [];
    mem.said = true;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...watches(me, view), rise: LOW, leap: 0 }, events };
  },
};

export const standing = atRest;
