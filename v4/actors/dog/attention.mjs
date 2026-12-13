// The dog at attention: down, watching his owner, and turning as a dog
// does when he must, lazily. His neck follows first; past a lazy turn of it
// he rises onto his front paws (propped) and steps round (steps_round.mjs); and
// when his owner is not only coming round but getting far off, he knows
// he'll have to trot before long, so the next time his hips would come
// round he stands up instead (stands_up.mjs). Up, he turns on his feet
// (stands_watching.mjs). A step under way always runs to its end; it moves
// him when bodies move (movesOnPaws).
//
// He turns toward where he predicts his owner is headed (look/predict.mjs),
// so he rises once and steps no more than he needs.
//
// Where he is in it, `me.attention`: "lying" (his neck alone), "propped"
// (on his front paws, stepping round), "standing up", "up" (on all fours,
// still), "turning" (on all fours, turning on his feet). His posture follows.
//
//   atAttention(me, view) -> decision   { posture, look, pose }, or a turn on his feet
//   movesOnPaws(me, t)                  the sim's step 5: a step under way moves him
//   offShoulders(me, toward) -> radians, -pi..pi, from his shoulders to heading `toward`
//   pastLazy(me, toward, moving) -> bool
//
// atAttention writes `me.attention`, plants his paws (`me.paws`) and starts
// steps (`me.pawStep`, `me.bend`: paw_step.mjs); movesOnPaws writes his
// place, heading, bend and pose through the step, and `me.attention` "up"
// once standing up is done.

import { headingTo, wrap, dist } from "../../world/ground.mjs";
import { whereHeaded } from "../../look/predict.mjs";
import { shouldersOf } from "../../world/spine.mjs";
import { ownerOf } from "./owner.mjs";
import { gazesAtFocus } from "./watches.mjs";
import { plantPaws, stepOn } from "./paw_step.mjs";

// When bodies move (the sim's step 5): a step under way moves him on; when
// standing up is done, he is up.
export function movesOnPaws(me, t) {
  if (me.pawStep && stepOn(me, t) && me.attention === "standing up") me.attention = "up";
}
import { spineGives, stepsRound } from "./steps_round.mjs";
import { standsUp } from "./stands_up.mjs";
import { standsWatching } from "./stands_watching.mjs";

// How far ahead (seconds) he predicts where his owner is going.
const LOOKAHEAD = 1.2;
// A lazy turn of his neck (radians off his shoulders): lying, he rises
// once his owner's predicted place is past LAZY_STILL (about 50 degrees).
// Propped or up, he keeps turning while it is past LAZY_MOVING (about 30
// degrees) and his owner is moving, or past LAZY_STILL once his owner
// stands still.
const LAZY_STILL = 0.85, LAZY_MOVING = 0.55;
// Far enough off that he'll have to trot after him: his owner's predicted
// place more than FAR metres from him, and farther than his owner is now.
const FAR = 3.5;

// How far round `toward` (a heading) is from his shoulders.
export const offShoulders = (me, toward) => wrap(toward - shouldersOf(me));
// Is `toward` past a lazy turn of his neck (LAZY_MOVING while his owner is
// `moving`, LAZY_STILL once he stands still)?
export const pastLazy = (me, toward, moving) => Math.abs(offShoulders(me, toward)) > (moving ? LAZY_MOVING : LAZY_STILL);

// One frame at attention. His gaze is on what he watches (watches.mjs);
// his body turns for where his owner is headed, LOOKAHEAD seconds on.
export function atAttention(me, view) {
  const look = gazesAtFocus(me, view);
  const owner = ownerOf(me, view.world), here = [me.x, me.z], ahead = whereHeaded(owner, LOOKAHEAD), toward = headingTo(here, ahead);
  const moving = Math.abs(owner.speed) > 0.05;
  if (me.attention === "up" || me.attention === "turning") return standsWatching(me, toward, pastLazy(me, toward, moving), look);
  if (!me.paws) plantPaws(me);
  if (me.attention === "lying" && Math.abs(offShoulders(me, toward)) > LAZY_STILL) me.attention = "propped";
  const goingFar = moving && dist(here, ahead) > FAR && dist(here, ahead) > dist(here, [owner.x, owner.z]);
  if (!me.pawStep && me.attention === "propped" && me.pose.rise >= 1) {
    const dir = Math.sign(offShoulders(me, toward)) || 1, withinLazy = !pastLazy(me, toward, moving);
    // Propped, with no step under way: if his owner is going far, he
    // stands up once he has come round enough or his spine has no bend
    // left to give; otherwise, while still past a lazy turn, he steps round
    // (his shoulders while his spine bends, then his hips: steps_round.mjs).
    if (goingFar && (withinLazy || !spineGives(me, dir))) { standsUp(me, view.t); me.attention = "standing up"; }
    else if (!withinLazy) stepsRound(me, view.t, dir);
  }
  const a = me.attention, standing = a === "standing up" || a === "up";
  // Standing up, his pose goes with the step (paw_step.mjs).
  const pose = a === "standing up" ? { wag: 0.5 } : standing ? { wag: 0.5, down: 0, rise: 0 } : { wag: 0.3, down: 1, rise: a === "lying" ? 0 : 1 };
  return { posture: standing ? "stand" : a === "lying" ? "lying" : "propped", look, pose };
}
