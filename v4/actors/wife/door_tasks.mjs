// What she does at the front door. She has let the dog out a thousand
// times, so every move is the efficient one. She stands beside it on the
// knob's side, facing out, the whole time: she never turns round. Her
// right hand flicks the door open, just ten degrees, and lets it go; she
// knows how it swings, so it coasts to rest just as far open as she wants
// (house/door_coast.mjs). The dog darts out; she steps out behind him,
// left foot then right, squares up to face straight out, leans out for a
// quick look round, turns back onto her line and steps back in,
// and pulls the door shut by its outer knob, facing it as it comes to her.
// All the while she watches the dog (watches_dog.mjs), her eyes following
// him, till she takes the knob to shut it.
//
//   doorTasks(gait) -> tasks   "flicks the door open", "steps", "squares up",
//                              "leans out", "shuts the door"; `gait` is hers
// They write `me.holdingKnob` (her hand on the knob) and, when a step
// arrives, `me.at`. A decision's `door` is her push on the door, an angular
// acceleration in radians a second squared (house/door_opening.mjs).

import { wrap, dirOf } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { DT } from "../../world/clock.mjs";
import { SPOTS } from "../../world/places.mjs";
import { PLAN } from "../../world/plan.mjs";
import { brakingSpeed } from "../../pace/braking.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { guide, HINGE } from "../../house/door_opening.mjs";
import { speedToCoast } from "../../house/door_coast.mjs";
import { watchesDog } from "./watches_dog.mjs";

// Her step's top speed, m/s.
const STEP = 0.9;
// Shutting, gently: aimed a little past shut (radians), so the door reaches
// the frame moving and latches; `gains` for house/door_opening.mjs guide.
const SHUT = { target: -0.15, gains: { stiffness: 5, damping: 3.5, most: 4 } };
// How far forward she leans to look out, radians.
const LEAN = 0.3;
// Her left arm tucked in (world/robot_rig.mjs) within TUCK metres of the doorway's plane, and
// hanging free from TUCK + EASE_IN on ("at the door" is 0.88 m in: free there).
const TUCK = 0.6, EASE_IN = 0.25;
const tuckAt = (me) => clamp((TUCK + EASE_IN - Math.abs(me.z - PLAN.door.z)) / EASE_IN, 0, 1);

export const doorTasks = (gait) => ({
  // Her hand on the knob, she pulls the door open to `release` (radians,
  // about ten degrees), at just the speed that will coast it on to rest at
  // `angle` (radians), and lets it go. Her pull is no harder than `most`.
  // She pulls only once her hand is on the knob (`reach` near 1).
  "flicks the door open"(me, view, s) {
    const d = view.world.door, look = watchesDog(me, view.world);
    if (d.angle >= s.release) {
      me.holdingKnob = false;
      return { walk: { speed: 0, heading: look.heading }, pose: { reach: 0, lean: 0, headTurn: look.headTurn, headTilt: look.headTilt }, door: 0, done: true, keep: true };
    }
    const want = speedToCoast(d.angle, s.angle);
    const push = me.pose.reach >= 0.95 ? clamp((want - d.omega) / DT + HINGE, 0, s.most) : 0;
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, lean: 0, headTurn: look.headTurn, headTilt: look.headTilt }, door: push };
  },
  // A step or two straight ahead or straight back, facing out (never
  // turning), to where the spot `to` lies along her line; `reach`, her hand
  // out as she goes (0 .. 1). She lets go of the knob to step (the door, at
  // rest, stays). Near the doorway she tucks her left arm in, clear of its
  // east jamb (Steve 12-24: keep her path, tuck the arm in).
  "steps"(me, view, s) {
    me.holdingKnob = false;
    const [dx, dz] = dirOf(me.doorHeading), to = SPOTS[s.to], look = watchesDog(me, view.world);
    const left = (to[0] - me.x) * dx + (to[1] - me.z) * dz;
    const speed = Math.abs(left) > 0.02 ? Math.sign(left) * Math.min(STEP, brakingSpeed(gait.decel, Math.abs(left))) : 0;
    const done = Math.abs(left) <= 0.02 && Math.abs(me.speed) < 0.02 && Math.abs(wrap(me.heading - me.doorHeading)) < 0.08;
    if (done) me.at = s.to;
    return { walk: { speed, heading: me.doorHeading }, pose: { reach: s.reach ?? 0, lean: 0, tuck: tuckAt(me), headTurn: look.headTurn, headTilt: look.headTilt }, done };
  },
  // She squares up on the spot to face `heading` (radians; her line out
  // through the doorway if none), a small turn, watching the dog.
  "squares up"(me, view, s) {
    const heading = s.heading ?? me.doorHeading, look = watchesDog(me, view.world);
    return { walk: { speed: 0, heading }, pose: { reach: 0, lean: 0, headTurn: look.headTurn, headTilt: look.headTilt }, done: turnedTo(me, heading, 0.05, 0.2) };
  },
  // She leans out, facing `heading` (as she faces, if none), and looks
  // round, watching the dog, for `seconds` (radians for `heading`).
  "leans out"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const look = watchesDog(me, view.world);
    return { walk: { speed: 0, heading: s.heading ?? me.heading }, pose: { reach: 0, lean: LEAN, headTurn: look.headTurn, headTilt: look.headTilt }, done: view.t - mem.since >= s.seconds };
  },
  // She takes the knob, swings it shut at her pace, and lets go once it latches.
  "shuts the door"(me, view) {
    const d = view.world.door, shut = d.angle === 0 && d.omega === 0, onKnob = me.pose.reach >= 0.95;
    me.holdingKnob = !shut;
    return { walk: { speed: 0, heading: me.doorHeading }, pose: { reach: shut ? 0 : 1, lean: 0, headTurn: 0, headTilt: 0 }, door: !shut && onKnob ? guide(d, SHUT.target, SHUT.gains) : 0, done: shut };
  },
});
