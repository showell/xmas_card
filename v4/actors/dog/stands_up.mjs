// The dog standing up from his front paws (propped): his hips come round
// to his shoulders, his hind end rises and comes forward so his front paws
// rest where they are planted, and both hind paws step under him. A step
// (paw_step.mjs); at its end he is on all fours, straight (bend 0), facing
// where his shoulders faced.
//
//   standsUp(me, t)   starts the step at sim time `t`: writes `me.pawStep`, `me.bend`
//
// His body moves so that, standing, his front paws' rest is the middle of
// where they are planted now.

import { shouldersOf } from "../../world/spine.mjs";
import { pawRest } from "./skeleton.mjs";
import { startStep, ghostOf } from "./paw_step.mjs";

// How long he takes to get up (seconds): unhurried.
const SECONDS = 1.0;

export function standsUp(me, t) {
  const sh = shouldersOf(me), up = { heading: sh, bend: 0, pose: { down: 0, rise: 0 } };
  const at0 = ghostOf(me, { ...up, x: 0, z: 0 });
  const rest = ["front-left", "front-right"].map((l) => pawRest(at0, l)), planted = ["front-left", "front-right"].map((l) => me.paws[l]);
  const to = [(planted[0][0] + planted[1][0] - rest[0][0] - rest[1][0]) / 2, (planted[0][1] + planted[1][1] - rest[0][1] - rest[1][1]) / 2];
  startStep(me, t, ["hind-left", "hind-right"], { ...up, x: to[0], z: to[1] }, SECONDS, { body: { from: [me.x, me.z], to } });
}
