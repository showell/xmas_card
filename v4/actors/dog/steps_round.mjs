// Which paw steps next, as a dog down turns round (`dir` +1 to his right,
// -1 to his left), lazily, as his paws allow:
//
//   - his front half: he shuffles his front paws, one at a time, each step
//     swinging his shoulders a few degrees round his hips, his spine bending
//     (`me.bend`), while it has bend to give (spineGives);
//   - his back half: when his spine has bent as far as it goes, the hind
//     paw on the outside of the turn steps, his hips come round, and his
//     spine straightens by as much.
//
// When he steps, and when he stands up instead, is his attention's
// (attention.mjs); the step itself is paw_step.mjs's.
//
//   BEND_MAX                     his spine's most bend (radians)
//   spineGives(me, dir) -> bool  room for one more front shuffle toward `dir`
//   stepsRound(me, t, dir)       starts his next step at sim time `t`:
//                                writes `me.pawStep`, `me.bend`, `me.lastFront`

import { wrap } from "../../world/ground.mjs";
import { startStep } from "./paw_step.mjs";

// His spine's bend, at most (radians: about 30 degrees).
export const BEND_MAX = 0.5;
// A front paw's shuffle: how long it is in the air (seconds), how far his
// shoulders swing round (radians). The hind paw's step: how long, how far
// his hips come round.
const FRONT = { seconds: 0.4, turn: 0.13 }, HIND = { seconds: 0.55, turn: 0.3 };

// Has his spine bend to give for one more front shuffle toward `dir`?
export const spineGives = (me, dir) => Math.abs((me.bend ?? 0) + dir * FRONT.turn) <= BEND_MAX;

// Starts his next step round toward `dir`, at time `t`. Turning right, the
// right front paw leads, then the left; the hind paw that steps is the one
// the hips swing toward: the left, turning right.
export function stepsRound(me, t, dir) {
  const bend = me.bend ?? 0;
  const lead = dir > 0 ? "front-right" : "front-left", follow = dir > 0 ? "front-left" : "front-right";
  if (spineGives(me, dir)) {
    const leg = me.lastFront === lead ? follow : lead;
    me.lastFront = leg;
    return startStep(me, t, [leg], { bend: bend + dir * FRONT.turn }, FRONT.seconds);
  }
  startStep(me, t, [dir > 0 ? "hind-left" : "hind-right"], { heading: wrap(me.heading + dir * HIND.turn), bend: bend - dir * HIND.turn }, HIND.seconds);
}
