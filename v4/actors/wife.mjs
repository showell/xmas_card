// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.
//
// Her parts, each its own module under wife/: what she does at the front
// door (door_tasks.mjs), and her eyes on the dog (watches_dog.mjs).

import { dist } from "../world/ground.mjs";
import { path, SPOTS } from "../world/places.mjs";
import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { doorTasks } from "./wife/door_tasks.mjs";
import { watchesDog } from "./wife/watches_dog.mjs";

export const name = "wife";
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
const WALK = 1.1;
// How far her hand reaches from where she stands.
export const ARM_REACH = 0.95;
export const poseRates = { reach: 3, headTilt: 2.5, lean: 1.2 };

// `holdingKnob`: she starts with her hand on the front door's knob, facing the doorway.
export function start(spot, heading, { holdingKnob = false } = {}) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, doorHeading: heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: holdingKnob ? 1 : 0, headTilt: 0, lean: 0 }, holdingKnob };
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
  ...doorTasks(gait),
};

// Standing: still, her hand on the knob if she has it, watching the dog
// while she is at the door.
export function standing(me, view) {
  if (me.at === "at the door" && me.holdingKnob) {
    const look = watchesDog(me, view.world);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: 1, headTilt: look.headTilt } };
  }
  return { walk: { speed: 0, heading: me.heading }, pose: { reach: me.holdingKnob ? 1 : 0, headTilt: 0 } };
}

// Can her hand reach the door's knob from where she stands?
export const reachesKnob = (me, angle) => dist([me.x, me.z], doorEdge(angle)) < ARM_REACH;
