// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.
//
//   name                           "wife"
//   gait, poseRates                her body's limits (see v4/README.md, Actors)
//   ARM_REACH                      how far her hand reaches, metres
//   start(spot, heading, { holdingKnob }) -> me
//   tasks                          walk (`to`, a spot), "turns to" (`heading`), her
//                                  door tasks (wife/door_tasks.mjs; indoors,
//                                  wife/shuts_inside.mjs), and her kitchen work: "feeds
//                                  the cat" (wife/feeds_cat.mjs), "sees to the oven"
//                                  (wife/sees_to_oven.mjs), "calls" (wife/calls.mjs),
//                                  "picks up", "puts down", "throws away", "carries to"
//                                  (wife/handles.mjs), "wipes the counter" (wife/wipes.mjs)
//   standing(me, view)             still, watching the dog at the door
//   reachesKnob(me, angle) -> bool  can her hand reach the knob, the door
//                                  open `angle` radians
//
// Her state, `me`: { x, z, heading, doorHeading, speed, yaw, odometer, at,
// pose, holdingKnob }: `at` is the spot she stands on (world/places.mjs
// SPOTS), written by her tasks when she arrives; `doorHeading` is her line
// out through the doorway; `holdingKnob`, her hand on the door's knob,
// written by her door tasks. Her pose numbers, which draw/figures.mjs gives
// her robot rig:
//
//   reach      her right hand out to the knob, 0 hanging .. 1 on it
//   headTurn   her head turned on her shoulders, radians, to her right positive
//   headTilt   her head tipped down, radians
//   lean       her upper body bent forward at the hip, radians
//   hip        her hips' height, her units (52 standing; lower, her knees bent)
//   hands      1 while her hands are where her work puts them (wife/hands.mjs: h0x .. h1free)
//
// Her parts, each its own module under wife/: what she does at the front
// door (door_tasks.mjs, shuts_inside.mjs), her eyes on the dog
// (watches_dog.mjs), and her kitchen work: her hands (hands.mjs, planned by
// hand_plan.mjs), a job at one place (job.mjs), the things she handles
// (things.mjs) and how (handles.mjs), feeding the cat, clearing up, wiping
// the counter, seeing to the oven, calling him.

import { dist } from "../world/ground.mjs";
import { SCALE } from "./wife/size.mjs";
import { walkBetween, SPOTS } from "../world/places.mjs";
import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { doorTasks } from "./wife/door_tasks.mjs";
import { shutsInside } from "./wife/shuts_inside.mjs";
import { watchesDog } from "./wife/watches_dog.mjs";
import { feedsCat } from "./wife/feeds_cat.mjs";
import { seesToOven } from "./wife/sees_to_oven.mjs";
import { calls } from "./wife/calls.mjs";
import { handles } from "./wife/handles.mjs";
import { wipes } from "./wife/wipes.mjs";

export const name = "wife";
// m/s/s, and radians a second (and a second squared) for turning.
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
// Her walking speed, m/s.
const WALK = 1.1;
// How far her hand reaches from where she stands (0.95 m for v1's figure; she is drawn at her scale).
export const ARM_REACH = 0.95 * SCALE;
// (Her head turns as quickly as his: husband/limits.mjs.)
export const poseRates = { reach: 3, headTurn: 3, headTilt: 2.5, lean: 1.2, tuck: 4 };

// She starts on SPOTS[spot] facing `heading` (radians), which is also her
// line through the doorway; `holdingKnob`: her hand on the front door's knob.
export function start(spot, heading, { holdingKnob = false } = {}) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, doorHeading: heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: holdingKnob ? 1 : 0, headTurn: 0, headTilt: 0, lean: 0 }, holdingKnob };
}

export const tasks = {
  // She walks from where she is to the spot `to`, along the house's walks.
  walk(me, view, s, mem) {
    mem.points = mem.points ?? walkBetween(me.at, s.to);
    const out = followPath(me, mem.points, mem, WALK, gait);
    if (out.done) me.at = s.to;
    return { walk: out, pose: { reach: 0, headTurn: 0, headTilt: 0 }, done: out.done };
  },
  // She turns on the spot to face `heading` (radians).
  "turns to"(me, view, s) {
    return { walk: { speed: 0, heading: s.heading }, pose: { reach: 0, headTurn: 0, headTilt: 0 }, done: turnedTo(me, s.heading, 0.06, 0.15) };
  },
  ...doorTasks(gait),
  ...shutsInside(gait),
  ...feedsCat(gait),
  ...seesToOven(gait),
  ...calls(gait),
  ...handles(gait),
  ...wipes(gait),
};

// Standing: still, her hand on the knob if she has it; at the door, she
// watches the dog (as she waits for him to dart, her hand off the knob).
export function standing(me, view) {
  if (me.at === "at the door") {
    const look = watchesDog(me, view.world);
    return { walk: { speed: 0, heading: look.heading }, pose: { reach: me.holdingKnob ? 1 : 0, headTurn: look.headTurn, headTilt: look.headTilt } };
  }
  return { walk: { speed: 0, heading: me.heading }, pose: { reach: me.holdingKnob ? 1 : 0, headTilt: 0 } };
}

// Can her hand reach the door's knob from where she stands, the door open
// `angle` radians? (The tests hold her to it while she holds the knob.)
export const reachesKnob = (me, angle) => dist([me.x, me.z], doorEdge(angle)) < ARM_REACH;
