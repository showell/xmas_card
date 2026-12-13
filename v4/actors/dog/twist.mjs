// How a dog down turns to keep watching: lazily, and only as his paws
// allow. The planner: which step comes next (paw_step.mjs does the
// stepping). Three parts turn, each only when the one before it runs out:
//
//   1. his neck: his head follows, and nothing else moves (neck.mjs);
//   2. his front half: past a lazy turn of the neck he pushes up onto his
//      front legs (propped), then shuffles his front paws, one at a time,
//      each step swinging his shoulders a few degrees round his hips, his
//      spine bending (`me.bend`);
//   3. his back half: when his spine has bent as far as it goes, the hind
//      paw on the outside of the turn steps, his hips come round, and his
//      spine straightens by as much.
//
// And when the one he watches is not only coming round but getting far off,
// he knows he'll have to trot before long: the next time his hips would
// come round, he stands up instead (stands_up.mjs).
//
// He turns toward where he predicts the one he watches is headed, so he
// rises once and steps no more than he needs.

import { wrap } from "../../world/ground.mjs";
import { shouldersOf } from "./skeleton.mjs";
import { startStep, stepOn } from "./paw_step.mjs";
import { standsUp } from "./stands_up.mjs";

// His spine's bend, at most (radians: about 30 degrees).
export const BEND_MAX = 0.5;
// A front paw's shuffle: how long it is in the air, how far his shoulders
// swing round. The hind paw's step: how long, how far his hips come round.
const FRONT = { seconds: 0.4, turn: 0.13 }, HIND = { seconds: 0.55, turn: 0.3 };
// Lazy: he rises once what he watches is predicted past LAZY off his
// shoulders (about 50 degrees); up, he shuffles while it is moving and past
// SETTLED, and once it stops, only while it is past LAZY.
export const LAZY = 0.85;
export const SETTLED = 0.55;
// Far enough off that he'll have to trot after him (metres, predicted).
export const FAR = 3.5;

// How far round `toward` (a heading) is from his shoulders.
export const offShoulders = (me, toward) => wrap(toward - shouldersOf(me));

// One frame of his turn toward `toward`, at time `t`, once he is propped;
// `moving`, whether what he watches is on the move; `goingFar`, whether it
// is getting far off. A step under way goes on; with none, he plans the next.
export function twists(me, t, toward, moving, goingFar) {
  if (me.pawStep) return stepOn(me, t);
  const off = offShoulders(me, toward), settled = Math.abs(off) <= (moving ? SETTLED : LAZY);
  const dir = Math.sign(off) || 1, bend = me.bend ?? 0;
  // The shoulders, while the spine has bend to give; else the hips.
  const front = !settled && Math.abs(bend + dir * FRONT.turn) <= BEND_MAX;
  if (goingFar && !front) return standsUp(me, t);
  if (settled) return;
  // Turning right, the right front paw leads, then the left; the hind paw
  // that steps is the one the hips swing toward: the left, turning right.
  const lead = dir > 0 ? "front-right" : "front-left", follow = dir > 0 ? "front-left" : "front-right";
  if (front) {
    const leg = me.lastFront === lead ? follow : lead;
    me.lastFront = leg;
    return startStep(me, t, [leg], { bend: bend + dir * FRONT.turn }, FRONT.seconds);
  }
  startStep(me, t, [dir > 0 ? "hind-left" : "hind-right"], { heading: wrap(me.heading + dir * HIND.turn), bend: bend - dir * HIND.turn }, HIND.seconds);
}
