// What she does at the front door. She stands beside it on the knob's
// side, where her hand reaches the knob through its whole swing and the
// door never reaches her. Her hand guides the door (house/door_opening.mjs);
// she lets go only once it is at rest, so it never swings free. Once she
// has the knob she keeps her hand on it (`holdingKnob`), even while she
// waits for a cue. All the while she watches the dog (watches_dog.mjs).

import { wrap, dirOf } from "../../world/ground.mjs";
import { SPOTS } from "../../world/places.mjs";
import { brakingSpeed } from "../../pace/braking.mjs";
import { guide } from "../../house/door_opening.mjs";
import { watchesDog } from "./watches_dog.mjs";

// Her step's top speed; how she stops, as her gait has it.
const STEP = 0.9;
// Shutting, gently: aimed a little past shut, so the door reaches the frame moving and latches.
const SHUT = { target: -0.15, gains: { stiffness: 5, damping: 3.5, most: 4 } };

// `gait` is hers (wife.mjs).
export const doorTasks = (gait) => ({
  // Her hand on the knob, she pulls the door open to `angle` (as briskly
  // as `gains` say), watching the dog.
  "opens the door"(me, view, s) {
    const d = view.world.door, look = watchesDog(me, view.world), done = Math.abs(d.angle - s.angle) < 0.05 && Math.abs(d.omega) < 0.1;
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt }, door: me.pose.reach >= 0.95 ? guide(d, s.angle, s.gains) : 0, done };
  },
  // She holds it at `angle`, watching the dog, until `until` has been true for `react` seconds.
  "holds the door open"(me, view, s, mem) {
    if (s.until(view)) mem.sawAt = mem.sawAt ?? view.t;
    const look = watchesDog(me, view.world), done = mem.sawAt !== undefined && view.t - mem.sawAt >= (s.react ?? 0);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt }, door: guide(view.world.door, s.angle), done, keep: true };
  },
  // A step or two straight ahead or straight back along facing the doorway,
  // to where `to` lies along it, her eyes on the dog; `reach`, her hand out
  // as she goes. She lets go of the knob to step (the door, at rest, stays).
  "steps"(me, view, s) {
    me.holdingKnob = false;
    const [dx, dz] = dirOf(me.doorHeading), to = SPOTS[s.to], look = watchesDog(me, view.world);
    const left = (to[0] - me.x) * dx + (to[1] - me.z) * dz;
    const speed = Math.abs(left) > 0.02 ? Math.sign(left) * Math.min(STEP, brakingSpeed(gait.decel, Math.abs(left))) : 0;
    const done = Math.abs(left) <= 0.02 && Math.abs(me.speed) < 0.02 && Math.abs(wrap(me.heading - me.doorHeading)) < 0.08;
    if (done) me.at = s.to;
    return { walk: { speed, heading: me.doorHeading }, pose: { reach: s.reach ?? 0, headTilt: look.headTilt }, done };
  },
  // She leans out and watches the dog, for `seconds`.
  "watches"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const look = watchesDog(me, view.world);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 0, headTilt: look.headTilt }, done: view.t - mem.since >= s.seconds };
  },
  // She takes the knob, swings it shut at her pace, and lets go once it latches.
  "shuts the door"(me, view) {
    const d = view.world.door, shut = d.angle === 0 && d.omega === 0, onKnob = me.pose.reach >= 0.95;
    me.holdingKnob = !shut;
    return { walk: { speed: 0, heading: me.doorHeading }, pose: { reach: shut ? 0 : 1, headTilt: 0 }, door: !shut && onKnob ? guide(d, SHUT.target, SHUT.gains) : 0, done: shut };
  },
});
