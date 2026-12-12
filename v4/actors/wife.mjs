// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.
//
// At the front door she stands beside it on the knob's side, where her hand
// reaches the knob through its whole swing and the door never reaches her.
// Her hand guides the door (door_opening.mjs); she lets go only once it is
// at rest, so it never swings free. Once she has taken the knob she keeps
// her hand on it (`holdingKnob`), even while she waits for a cue.

import { followPath, wrap, dist, dirOf } from "../world/body.mjs";
import { path, SPOTS } from "../world/places.mjs";
import { doorEdge, guide } from "../house/door_opening.mjs";

export const name = "wife";
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
// Her pace: a walk, or brisk when there's something to see to.
const PACE = { walk: 1.1, brisk: 1.4 }, STEP = 0.9;
// How far her hand reaches from where she stands.
export const REACH = 0.95;
export const poseRates = { reach: 3 };
// Shutting: aimed a little past shut, so the door reaches the frame moving and latches.
const SHUT = { target: -0.15, gains: { stiffness: 14, damping: 4.5, most: 12 } };

// `holdingKnob`: she starts with her hand on the front door's knob.
export function start(spot, heading, { holdingKnob = false } = {}) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: holdingKnob ? 1 : 0 }, holdingKnob };
}

const turned = (me, heading) => Math.abs(wrap(heading - me.heading)) < 0.06 && Math.abs(me.yaw) < 0.15;
const holdStill = (me) => ({ speed: 0, heading: me.heading });

export const tasks = {
  walk(me, view, s, mem) {
    mem.points = mem.points ?? path(me.at, s.to);
    const out = followPath(me, mem.points, mem, PACE[s.pace ?? "walk"], gait);
    if (out.done) me.at = s.to;
    return { walk: out, pose: { reach: 0 }, done: out.done };
  },
  "faces"(me, view, s) { return { walk: { speed: 0, heading: s.heading }, pose: { reach: 0 }, done: turned(me, s.heading) }; },
  // Her hand on the knob, she pulls the door open to `angle`.
  "opens the door"(me, view, s) {
    const d = view.world.door, done = Math.abs(d.angle - s.angle) < 0.05 && Math.abs(d.omega) < 0.1;
    const onKnob = me.pose.reach >= 0.95;
    return { walk: holdStill(me), pose: { reach: 1 }, door: onKnob ? guide(d, s.angle) : 0, done };
  },
  // She holds it at `angle`, watching, until `until` has been true for `react` seconds.
  "holds the door open"(me, view, s, mem) {
    if (s.until(view)) mem.sawAt = mem.sawAt ?? view.t;
    const done = mem.sawAt !== undefined && view.t - mem.sawAt >= (s.react ?? 0);
    return { walk: holdStill(me), pose: { reach: 1 }, door: guide(view.world.door, s.angle), done, keep: true };
  },
  // A step or two straight ahead or straight back, without turning, to
  // where `to` lies along her facing; `reach`, her hand out as she goes.
  // She lets go of the knob to step (the door, at rest, stays where it is).
  "steps"(me, view, s) {
    me.holdingKnob = false;
    const [dx, dz] = dirOf(me.heading), to = SPOTS[s.to];
    const left = (to[0] - me.x) * dx + (to[1] - me.z) * dz;
    const speed = Math.abs(left) > 0.02 ? Math.sign(left) * Math.min(STEP, Math.sqrt(2 * gait.decel * 0.8 * Math.abs(left))) : 0;
    const done = Math.abs(left) <= 0.02 && Math.abs(me.speed) < 0.02;
    if (done) me.at = s.to;
    return { walk: { speed, heading: me.heading }, pose: { reach: s.reach ?? 0 }, done };
  },
  // She stands and looks out until `until` is true: the dog hasn't run off.
  "watches"(me, view, s) {
    return { walk: holdStill(me), pose: { reach: 0 }, done: s.until(view) };
  },
  // She takes the knob, swings it shut, and lets go once it latches.
  "shuts the door"(me, view) {
    const d = view.world.door, shut = d.angle === 0 && d.omega === 0, onKnob = me.pose.reach >= 0.95;
    me.holdingKnob = !shut;
    return { walk: holdStill(me), pose: { reach: shut ? 0 : 1 }, door: !shut && onKnob ? guide(d, SHUT.target, SHUT.gains) : 0, done: shut };
  },
};

// Standing: still, her hand on the knob if she has taken it.
export function standing(me, view) {
  return { walk: holdStill(me), pose: { reach: me.holdingKnob ? 1 : 0 } };
}

// Can her hand reach the door's knob from where she stands?
export const reachesKnob = (me, angle) => dist([me.x, me.z], doorEdge(angle)) < REACH;
