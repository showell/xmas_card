// How a dog lying down turns to keep watching: lazily, and only as his
// paws allow. Three parts turn, each only when the one before it runs out:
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
// And when the one he watches is not only coming round but getting further
// away (predicted past FAR, and moving off), he knows he'll have to trot
// before long: the next time his hips would come round, he stands up
// instead. His hind end rises and comes forward over his front paws (they
// stay planted), both hind paws step under him, and his spine straightens.
// Up, he turns on his feet (turns_on_feet.mjs).
//
// The rules: a planted paw stays where it is (`me.paws`, [x, z] by leg);
// his body turns or moves only while a paw is in the air (`me.pawStep`);
// his spine never bends past BEND_MAX. He turns toward where he predicts
// the one he watches will be a moment from now, so he rises once and steps
// no more than he needs.

import { wrap } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { LEGS, pawRest, shouldersOf } from "./skeleton.mjs";

// His spine's bend, at most (radians: about 30 degrees).
export const BEND_MAX = 0.5;
// A front paw's shuffle: how long it is in the air, how far his shoulders
// swing round. The hind paw's step: how long, how far his hips come round.
// Standing up: how long.
const FRONT = { seconds: 0.4, turn: 0.13 }, HIND = { seconds: 0.55, turn: 0.3 }, STAND = { seconds: 1.0 };
// How high a paw lifts as it steps (metres).
const LIFT = 0.04;
// Lazy: he rises once what he watches is predicted past LAZY off his
// shoulders (about 50 degrees); up, he shuffles while it is moving and past
// SETTLED, and once it stops, only while it is past LAZY.
export const LAZY = 0.85;
export const SETTLED = 0.55;
// Far enough off that he'll have to trot after him (metres, predicted).
export const FAR = 3.5;

// His paws, planted where they rest now.
export function plantPaws(me) {
  me.paws = Object.fromEntries(Object.keys(LEGS).map((leg) => [leg, pawRest(me, leg)]));
  me.pawStep = null; me.pawLift = null;
}

// How far round `toward` (a heading) is from his shoulders.
export const offShoulders = (me, toward) => wrap(toward - shouldersOf(me));

const smooth = (k) => k * k * (3 - 2 * k);
const lerp2 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];

// One frame of a step under way: his body and the stepping paws, `k` of
// the way through it.
function stepOn(me, s, t) {
  const k = clamp((t - s.t0) / s.seconds, 0, 1), e = smooth(k);
  me.heading = wrap(s.hips0 + s.hipsTurn * e);
  me.bend = s.bend0 + (s.bend1 - s.bend0) * e;
  if (s.body) [me.x, me.z] = lerp2(s.body.from, s.body.to, e);
  me.pawLift = {};
  for (const leg of s.legs) { me.paws[leg] = lerp2(s.from[leg], s.to[leg], e); me.pawLift[leg] = LIFT * Math.sin(Math.PI * k); }
  if (k >= 1) { me.pawStep = null; me.pawLift = null; if (s.stands) me.stood = true; }
}

// A step: these legs to where they rest once he is `after` (his heading,
// bend, place and pose then).
function startStep(me, t, legs, after, seconds, extra = {}) {
  const ghost = { ...me, ...after, pose: { ...me.pose, ...(after.pose ?? {}) } };
  me.pawStep = {
    legs, t0: t, seconds, hips0: me.heading, hipsTurn: wrap(ghost.heading - me.heading), bend0: me.bend ?? 0, bend1: ghost.bend,
    from: Object.fromEntries(legs.map((l) => [l, me.paws[l]])), to: Object.fromEntries(legs.map((l) => [l, pawRest(ghost, l)])), ...extra,
  };
  me.bend = me.bend ?? 0;
}

// Standing up: his hips come round to his shoulders, his hind end rises
// and comes forward so his front paws rest where they are planted, and both
// hind paws step under him.
function standsUp(me, t) {
  const sh = shouldersOf(me), up = { heading: sh, bend: 0, pose: { down: 0, rise: 0 } };
  const at0 = { ...me, ...up, x: 0, z: 0, pose: { ...me.pose, ...up.pose } };
  const rest = ["front-left", "front-right"].map((l) => pawRest(at0, l)), planted = ["front-left", "front-right"].map((l) => me.paws[l]);
  const to = [(planted[0][0] + planted[1][0] - rest[0][0] - rest[1][0]) / 2, (planted[0][1] + planted[1][1] - rest[0][1] - rest[1][1]) / 2];
  startStep(me, t, ["hind-left", "hind-right"], { ...up, x: to[0], z: to[1] }, STAND.seconds, { stands: true, body: { from: [me.x, me.z], to } });
}

// One frame of his turn toward `toward`, at time `t`, once he is propped;
// `moving`, whether what he watches is on the move; `goingFar`, whether it
// is getting far off. Moves his body and paws as a step allows; plans the
// next step when no paw is in the air.
export function twists(me, t, toward, moving, goingFar) {
  if (me.pawStep) return stepOn(me, me.pawStep, t);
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
