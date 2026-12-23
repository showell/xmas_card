// The cat's rig in the world: a quadruped's (world/quadruped_rig.mjs), in
// his shape (actors/cat/skeleton.mjs), his head and its parts as parts.mjs
// has them. His head turns (`pose.turn`, across) and nods (`pose.nod`,
// chin down) toward what he watches; his ears stand, tipping with his
// head; his tail curls as his shape has it, its tip twitching
// (`pose.twitch`). Walking, his legs swing (stride.mjs).
//
//   rig(o, t) -> { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face }
//   o the cat's stored numbers; t the frame's time (seconds), for the
//   twitch; the result as world/quadruped_rig.mjs gives it (world points,
//   metres). `pose.turn` and `pose.nod` are radians.

import { shapeOf, partPoint } from "./skeleton.mjs";
import { quadrupedRig } from "../../world/quadruped_rig.mjs";
import { HEAD, ears } from "./parts.mjs";
import { swing } from "./stride.mjs";

const CAT = {
  shapeOf, partPoint, bodyParts: ["hip", "mid", "chest"],
  head: { ...HEAD, ears },
  earPitch: 1,
  headTurn: (o) => [o.pose.turn ?? 0, -(o.pose.nod ?? 0)],
  swing,
  tailSide: (o, t, i, pt) => (pt[2] ?? 0) + (i === 3 ? (o.pose.twitch ?? 0) * 0.025 * Math.sin(t * 18) : 0),
  patch: { part: "chest", at: [0.035, -0.02], r: 0.04 },
};

export const rig = (o, t) => quadrupedRig(o, t, CAT);
