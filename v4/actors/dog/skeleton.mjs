// The dog's skeleton: a quadruped's (world/quadruped.mjs), in his pose
// (pose_blend.mjs). His front end (chest, withers, neck, front legs) goes
// with his shoulders; his hind end (hips, hind legs, tail) with his hips.
//
// One home for where his parts are: his neck (neck.mjs) aims from the
// pivot here, his steps (paw_step.mjs) plant his paws where this says, and
// his rig (rig.mjs, which his drawing and hull are built on) puts his parts here.
//
//   LEGS                                  his legs by name: [which, side]
//   partPoint(o, part, f, u, s) -> [x, y, z]   a point of a part, from his own frame
//   neckPivotAt(o) -> [x, y, z]
//   pawRest(o, leg) -> [x, z]             where that paw rests, in the shape he is in

import { quadruped } from "../../world/quadruped.mjs";
import { poseOf } from "./pose_blend.mjs";

// Where his spine bends: the middle of his back, this far forward of his
// origin (metres; negative is behind).
const SPINE = -0.02;

export const { LEGS, partPoint, neckPivotAt, pawRest } = quadruped({ shapeOf: poseOf, spineAt: SPINE, front: ["chest", "withers", "pivot", "front"] });
