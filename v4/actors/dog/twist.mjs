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
// The rules: a planted paw stays where it is (`me.paws`, [x, z] by leg);
// his body turns only while a paw is in the air (`me.pawStep`); his spine
// never bends past BEND_MAX. He turns toward where he predicts the one he
// watches will be a moment from now, so he rises once and steps no more
// than he needs.

import { wrap } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { LEGS, pawRest, shouldersOf } from "./skeleton.mjs";

// His spine's bend, at most (radians: about 30 degrees).
export const BEND_MAX = 0.5;
// A front paw's shuffle: how long it is in the air, how far his shoulders
// swing round. The hind paw's step: how long, how far his hips come round.
const FRONT = { seconds: 0.4, turn: 0.13 }, HIND = { seconds: 0.55, turn: 0.3 };
// How high a paw lifts as it steps (metres).
const LIFT = 0.04;
// Lazy: he rises once what he watches is predicted past LAZY off his
// shoulders (about 50 degrees); up, he shuffles while it is moving and past
// SETTLED, and once it stops, only while it is past LAZY.
export const LAZY = 0.85;
const SETTLED = 0.55;

// His paws, planted where they rest now.
export function plantPaws(me) {
  me.paws = Object.fromEntries(Object.keys(LEGS).map((leg) => [leg, pawRest(me, leg)]));
  me.pawStep = null; me.pawLift = null;
}

// How far round `toward` (a heading) is from his shoulders.
export const offShoulders = (me, toward) => wrap(toward - shouldersOf(me));

const smooth = (k) => k * k * (3 - 2 * k);

// One frame of his turn toward `toward`, at time `t`, once he is propped;
// `moving`, whether what he watches is on the move. Moves his body and paws
// as a step allows; plans the next step when no paw is in the air.
export function twists(me, t, toward, moving) {
  const s = me.pawStep;
  if (s) {
    const k = clamp((t - s.t0) / s.seconds, 0, 1), e = smooth(k);
    me.heading = wrap(s.hips0 + s.hipsTurn * e);
    me.bend = s.bend0 + (s.bend1 - s.bend0) * e;
    me.paws[s.leg] = [s.from[0] + (s.to[0] - s.from[0]) * e, s.from[1] + (s.to[1] - s.from[1]) * e];
    me.pawLift = { leg: s.leg, y: LIFT * Math.sin(Math.PI * k) };
    if (k >= 1) { me.pawStep = null; me.pawLift = null; }
    return;
  }
  const off = offShoulders(me, toward);
  if (Math.abs(off) <= (moving ? SETTLED : LAZY)) return;
  const dir = Math.sign(off), bend = me.bend ?? 0;
  // The shoulders, while the spine has bend to give; else the hips.
  const front = Math.abs(bend + dir * FRONT.turn) <= BEND_MAX;
  // Turning right, the right front paw leads, then the left; the hind paw
  // that steps is the one the hips swing toward: the left, turning right.
  const lead = dir > 0 ? "front-right" : "front-left", follow = dir > 0 ? "front-left" : "front-right";
  const leg = front ? (me.lastFront === lead ? follow : lead) : dir > 0 ? "hind-left" : "hind-right";
  if (front) me.lastFront = leg;
  const hipsTurn = front ? 0 : dir * HIND.turn, bend1 = front ? bend + dir * FRONT.turn : bend - dir * HIND.turn;
  const after = { ...me, heading: wrap(me.heading + hipsTurn), bend: bend1 };
  me.pawStep = { leg, t0: t, seconds: front ? FRONT.seconds : HIND.seconds, hips0: me.heading, hipsTurn, bend0: bend, bend1, from: me.paws[leg], to: pawRest(after, leg) };
  me.bend = bend;
}
