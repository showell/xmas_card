// The dog's skeleton: his pose (pose_blend.mjs) on a body that bends in
// the middle (world/spine.mjs). His hind end (hips, hind legs, tail) goes
// with his hips; his front end (chest, withers, neck, front legs) with his
// shoulders.
//
// One home for where his parts are: his neck (neck.mjs) aims from the
// pivot here, his steps (paw_step.mjs) plant his paws where this says, and
// his drawing (draw/dog/rig.mjs) puts his parts here.

import { bodyPoint } from "../../world/spine.mjs";
import { poseOf } from "./pose_blend.mjs";

// Where his spine bends: the middle of his back, this far forward of his hips' origin.
const SPINE = -0.02;
// Which end each part goes with.
const FRONT = new Set(["chest", "withers", "pivot", "front"]);
const endOf = (part) => (FRONT.has(part) ? "front" : part === "mid" ? "mid" : "hind");
// His four legs, by name: [which, side].
export const LEGS = { "front-left": ["front", -1], "front-right": ["front", 1], "hind-left": ["hind", -1], "hind-right": ["hind", 1] };

// A point of his part `part` (a key of his pose: "chest", "hind", ...),
// [forward, up, side] in his own frame, in the world [x, y, z].
export const partPoint = (o, part, f, u, s) => bodyPoint(o, f, u, s, endOf(part), SPINE);
// Where his neck pivots, in the world, in the pose he is in.
export const neckPivotAt = (o) => { const [f, u] = poseOf(o).pivot; return partPoint(o, "pivot", f, u, 0); };
// Where a paw rests, [x, z], in the pose he is in.
export function pawRest(o, leg) {
  const [which, side] = LEGS[leg], P = poseOf(o), pts = P[which], [f, u] = pts[pts.length - 1];
  const p = partPoint(o, which, f, u, side * P[`${which}Apart`]);
  return [p[0], p[2]];
}
