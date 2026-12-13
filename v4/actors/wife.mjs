// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.
//
// At the front door she stands beside it on the knob's side, where her hand
// reaches the knob through its whole swing and the door never reaches her.
// Her hand guides the door (door_opening.mjs); she lets go only once it is
// at rest, so it never swings free. Once she has the knob she keeps her
// hand on it (`holdingKnob`), even while she waits for a cue.
//
// While she is at the door she watches the dog, frame by frame, with her
// head: a robot's head swivels easily, so her body stays square to the
// doorway (`doorHeading`) and her head tilts down to him, more the nearer
// he is.

import { wrap, dist, dirOf } from "../world/ground.mjs";
import { clamp } from "../world/numbers.mjs";
import { followPath } from "../pace/follow_path.mjs";
import { brakingSpeed } from "../pace/braking.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { steepness } from "../look/aim.mjs";
import { path, SPOTS } from "../world/places.mjs";
import { doorEdge, guide } from "../house/door_opening.mjs";

export const name = "wife";
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
const WALK = 1.1, STEP = 0.9;
// How far her hand reaches from where she stands.
export const ARM_REACH = 0.95;
export const poseRates = { reach: 3, headTilt: 2.5 };
// Shutting, gently: aimed a little past shut, so the door reaches the frame moving and latches.
const SHUT = { target: -0.15, gains: { stiffness: 5, damping: 3.5, most: 4 } };
// Her eyes' height.
const EYES = 1.55;

// `holdingKnob`: she starts with her hand on the front door's knob, facing the doorway.
export function start(spot, heading, { holdingKnob = false } = {}) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, doorHeading: heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: holdingKnob ? 1 : 0, headTilt: 0 }, holdingKnob };
}

// Where she looks: at the dog, with her head; her body square to the doorway.
function watchDog(me, world) {
  const d = world.actors.dog, here = [me.x, me.z];
  const tilt = clamp(steepness(EYES - 0.3, dist(here, [d.x, d.z])), 0, 0.7);
  return { heading: me.doorHeading, headTilt: tilt };
}

export const tasks = {
  walk(me, view, s, mem) {
    mem.points = mem.points ?? path(me.at, s.to);
    const out = followPath(me, mem.points, mem, WALK, gait);
    if (out.done) me.at = s.to;
    return { walk: out, pose: { reach: 0, headTilt: 0 }, done: out.done };
  },
  "faces"(me, view, s) {
    return { walk: { speed: 0, heading: s.heading }, pose: { reach: 0, headTilt: 0 }, done: turnedTo(me, s.heading, 0.06, 0.15) };
  },
  // Her hand on the knob, she pulls the door open to `angle` (as briskly
  // as `gains` say), watching the dog.
  "opens the door"(me, view, s) {
    const d = view.world.door, look = watchDog(me, view.world), done = Math.abs(d.angle - s.angle) < 0.05 && Math.abs(d.omega) < 0.1;
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt }, door: me.pose.reach >= 0.95 ? guide(d, s.angle, s.gains) : 0, done };
  },
  // She holds it at `angle`, watching the dog, until `until` has been true for `react` seconds.
  "holds the door open"(me, view, s, mem) {
    if (s.until(view)) mem.sawAt = mem.sawAt ?? view.t;
    const look = watchDog(me, view.world), done = mem.sawAt !== undefined && view.t - mem.sawAt >= (s.react ?? 0);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt }, door: guide(view.world.door, s.angle), done, keep: true };
  },
  // A step or two straight ahead or straight back along facing the doorway,
  // to where `to` lies along it, her eyes on the dog; `reach`, her hand out
  // as she goes. She lets go of the knob to step (the door, at rest, stays).
  "steps"(me, view, s) {
    me.holdingKnob = false;
    const [dx, dz] = dirOf(me.doorHeading), to = SPOTS[s.to], look = watchDog(me, view.world);
    const left = (to[0] - me.x) * dx + (to[1] - me.z) * dz;
    const speed = Math.abs(left) > 0.02 ? Math.sign(left) * Math.min(STEP, brakingSpeed(gait.decel, Math.abs(left))) : 0;
    const done = Math.abs(left) <= 0.02 && Math.abs(me.speed) < 0.02 && Math.abs(wrap(me.heading - me.doorHeading)) < 0.08;
    if (done) me.at = s.to;
    return { walk: { speed, heading: me.doorHeading }, pose: { reach: s.reach ?? 0, headTilt: look.headTilt }, done };
  },
  // She leans out and watches the dog, for `seconds`.
  "watches"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const look = watchDog(me, view.world);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 0, headTilt: look.headTilt }, done: view.t - mem.since >= s.seconds };
  },
  // She takes the knob, swings it shut at her pace, and lets go once it latches.
  "shuts the door"(me, view) {
    const d = view.world.door, shut = d.angle === 0 && d.omega === 0, onKnob = me.pose.reach >= 0.95;
    me.holdingKnob = !shut;
    return { walk: { speed: 0, heading: me.doorHeading }, pose: { reach: shut ? 0 : 1, headTilt: 0 }, door: !shut && onKnob ? guide(d, SHUT.target, SHUT.gains) : 0, done: shut };
  },
};

// Standing: still, her hand on the knob if she has it, watching the dog
// while she is at the door.
export function standing(me, view) {
  if (me.at === "at the door" && me.holdingKnob) {
    const look = watchDog(me, view.world);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt } };
  }
  return { walk: { speed: 0, heading: me.heading }, pose: { reach: me.holdingKnob ? 1 : 0, headTilt: 0 } };
}

// Can her hand reach the door's knob from where she stands?
export const reachesKnob = (me, angle) => dist([me.x, me.z], doorEdge(angle)) < ARM_REACH;
