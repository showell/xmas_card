// The dog's rig in the world: a quadruped's (draw/quadruped/rig.mjs), in
// his pose (actors/dog/pose_blend.mjs) on his skeleton
// (actors/dog/skeleton.mjs), his head and its parts as parts.mjs has them,
// his legs swinging if he trots (trot.mjs), his tail wagging, his head
// turned as he looks (his gaze, his own: actors/dog/neck.mjs; the drawing
// shows where he looks, it never decides it). His ears hang: they tip only
// a little with his head.
//
//   rig(o, t) -> { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face }
//   o the dog's stored numbers; t the frame's time (seconds), for his wag;
//   the result as draw/quadruped/rig.mjs gives it (world points, metres)

import { wrap } from "../../world/ground.mjs";
import { shouldersOf } from "../../world/spine.mjs";
import { poseOf } from "../../actors/dog/pose_blend.mjs";
import { partPoint } from "../../actors/dog/skeleton.mjs";
import { quadrupedRig } from "../quadruped/rig.mjs";
import { HEAD } from "./parts.mjs";
import { swing } from "./trot.mjs";

const DOG = {
  shapeOf: poseOf, partPoint, bodyParts: ["hip", "mid", "chest", "withers"],
  head: { ...HEAD, ears: (o, side) => HEAD.ear.map(([a, b, c]) => [a, b, side * c]) },
  earPitch: 0.3,
  headTurn: (o) => (o.gaze ? [wrap(o.gaze.heading - shouldersOf(o)), o.gaze.pitch] : [0, 0]),
  swing,
  tailSide: (o, t, i) => (o.pose.wag ?? 0) * Math.sin(t * 14) * 0.08 * i,
  patch: { part: "chest", at: [0.09, -0.02], r: 0.07 },
};

export const rig = (o, t) => quadrupedRig(o, t, DOG);
