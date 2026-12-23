// A dog's paw step: his paws planted where they rest (`me.paws`, [x, z] by
// leg), and a step (`me.pawStep`): some paws in the air (`me.pawLift`,
// their height by leg) while his body turns, bends or moves to where those
// paws can rest again. His body turns or moves only during a step; a paw
// not stepping stays where it is.
//
// A step is planned when he chooses (startStep) and moves him when bodies
// move (stepOn, from the sim's move phase: world/sim.mjs step 5), so he
// changes his mind in a frame but not where he is. A step that changes his
// pose (standing up) carries his pose along on the same clock.
//
//   plantPaws(me)                       writes `me.paws`; clears `me.pawStep`, `me.pawLift`
//   ghostOf(me, after) -> body          him as he'll be
//   startStep(me, t, legs, after, seconds, extra?)   writes `me.pawStep`, `me.bend`
//   stepOn(me, t) -> bool               writes heading, bend, place, pose, paws, `me.pawLift`
//
// Legs are named as in world/quadruped.mjs LEGS ("front-left", ...); times
// are sim seconds.

import { wrap, between } from "../../world/ground.mjs";
import { clamp, smoothstep } from "../../world/numbers.mjs";
import { LEGS, pawRest } from "./skeleton.mjs";
import { stepping } from "../../world/footing.mjs";

// How high a paw lifts as it steps (metres).
const LIFT = 0.04;

// His paws, planted where they rest now.
export function plantPaws(me) {
  me.paws = Object.fromEntries(Object.keys(LEGS).map((leg) => [leg, pawRest(me, leg)]));
  me.pawStep = null; me.pawLift = null;
}

// Him as he'll be once he is `after` (his heading, bend, place, pose).
export const ghostOf = (me, after) => ({ ...me, ...after, pose: { ...me.pose, ...(after.pose ?? {}) } });

// A step, starting at time `t`: these legs, to where they rest once he is
// `after` (his heading, bend, place and pose then), over `seconds`. `extra`
// rides along on the step; `extra.body` ({ from, to }, [x, z]) moves his
// place with it.
export function startStep(me, t, legs, after, seconds, extra = {}) {
  const ghost = ghostOf(me, after);
  me.pawStep = {
    legs, t0: t, seconds, hips0: me.heading, hipsTurn: wrap(ghost.heading - me.heading), bend0: me.bend ?? 0, bend1: ghost.bend,
    from: Object.fromEntries(legs.map((l) => [l, me.paws[l]])), to: Object.fromEntries(legs.map((l) => [l, pawRest(ghost, l)])), ...extra,
  };
  if (after.pose) me.pawStep.pose = { from: Object.fromEntries(Object.keys(after.pose).map((k) => [k, me.pose[k] ?? 0])), to: after.pose };
  me.bend = me.bend ?? 0;
}

// One frame of the step under way, at time `t`: his body and the stepping
// paws, eased in and out; the paws lift and set down. True when it is done.
export function stepOn(me, t) {
  const s = me.pawStep, k = clamp((t - s.t0) / s.seconds, 0, 1), e = smoothstep(k);
  me.heading = wrap(s.hips0 + s.hipsTurn * e);
  me.bend = s.bend0 + (s.bend1 - s.bend0) * e;
  if (s.body) [me.x, me.z] = between(s.body.from, s.body.to, e);
  if (s.pose) for (const p of Object.keys(s.pose.to)) me.pose[p] = s.pose.from[p] + (s.pose.to[p] - s.pose.from[p]) * e;
  me.pawLift = {};
  for (const leg of s.legs) { const p = stepping(s.from[leg], s.to[leg], e, LIFT, k); me.paws[leg] = p.at; me.pawLift[leg] = p.lift; }
  if (k < 1) return false;
  me.pawStep = null; me.pawLift = null;
  return true;
}
