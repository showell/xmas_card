// Feet, any body's: a foot is planted (it stays where it is while the body
// moves over it) or stepping, from one footprint to the next, straight, and
// lifted on an arc on the way. The husband's routines step so (husband/),
// and so does the dog's paw step (dog/paw_step.mjs). Footprints are [x, z],
// metres, in whatever frame the caller works in.
//
//   stepping(from, to, u, lift, arcU = u) -> { at, lift }   a foot u of the way (the caller
//       eases it), lifted `lift` at the arc's top; the arc by its own share `arcU`, if given
//   swinging(feet, to, swing, u, lift) -> { feet, lift }   two feet: foot `swing` (0 left,
//       1 right) stepping toward its footprint in `to`, the other planted
//   inTurn(k, ease = EASE) -> [first, second]   two feet stepping in turn over k 0..1: the
//       first's share (over the first half), the second's (over the second half)
//   bothStepping(from, to, shares, lift) -> { feet, lift }   two feet, each its own share

import { lerp, EASE } from "./milestones.mjs";

export const stepping = (from, to, u, lift, arcU = u) => ({ at: lerp(from, to, u), lift: lift * Math.sin(Math.PI * arcU) });

export function swinging(feet, to, swing, u, lift) {
  const s = stepping(feet[swing], to[swing], u, lift), out = { feet: [...feet], lift: [0, 0] };
  out.feet[swing] = s.at; out.lift[swing] = s.lift;
  return out;
}

export const inTurn = (k, ease = EASE) => [ease(Math.min(1, k * 2)), ease(Math.max(0, k * 2 - 1))];

export function bothStepping(from, to, shares, lift) {
  const s = [0, 1].map((i) => stepping(from[i], to[i], shares[i], lift));
  return { feet: s.map((x) => x.at), lift: s.map((x) => x.lift) };
}
