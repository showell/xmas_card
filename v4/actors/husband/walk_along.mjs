// Whole steps along a way (points [x, z], his hips'), as an athlete takes
// them: as many as STRIDE makes it, rounded up, each the same length; each
// foot lands beside the hips' point, his heading the way's there, turning
// at most PIVOT a step (footwork.mjs). And a way cut short.
//
//   walkAlong(way, stand, first, stepTime, stride = STRIDE, turning?) -> { states, seconds, steps }
//     stand: { hips, heading, feet } where he starts; first: the foot that steps first (0 left, 1 right);
//     turning (+1 to his right, -1 his left): which way round he goes on a turn within NEAR_REVERSAL
//     of a full about-turn, where the short way is no way at all (reach.mjs unwinds: the way his last
//     reach twisted him, Steve 12-23); else, and if not given, the short way
//   NEAR_REVERSAL   radians
//     states: [stand, ...{ hips, heading, feet, foot }] after each step
//   cut(way, s) -> way   cut short at `s` metres along it

import { lerp } from "../../world/milestones.mjs";
import { headingOf, turnTo, rightOf } from "../../world/ground.mjs";
import { add, sub, mul, len } from "../../world/vectors.mjs";
import { FOOT } from "./lifting_body.mjs";
import { STRIDE, PIVOT } from "./footwork.mjs";

export function cut(way, s) {
  const out = [way[0]];
  for (let i = 1; i < way.length; i++) {
    const l = len(sub(way[i], way[i - 1]));
    if (s <= l) { out.push(lerp(way[i - 1], way[i], s / l)); return out; }
    s -= l; out.push(way[i]);
  }
  return out;
}

// A turn this close to a full about-turn has no short way round, radians (30 degrees).
export const NEAR_REVERSAL = Math.PI / 6;

export function walkAlong(way, stand, first, stepTime, stride = STRIDE, turning) {
  const legs = way.slice(1).map((p, i) => len(sub(p, way[i]))), total = legs.reduce((a, b) => a + b, 0);
  const along = (s) => { for (let i = 0; i < legs.length; i++) { if (s <= legs[i] + 1e-9 || i === legs.length - 1) return lerp(way[i], way[i + 1], Math.min(1, s / legs[i])); s -= legs[i]; } };
  const n = Math.ceil(total / stride - 1e-9), states = [stand];
  let h = stand.heading;
  for (let i = 1; i <= n; i++) {
    const foot = (first + i - 1) % 2, p = along((total * i) / n), ahead = along(Math.min(total, (total * (i + 0.5)) / n)), back = along((total * (i - 0.5)) / n);
    let want = turnTo(h, headingOf(sub(ahead, back)));
    if (turning && Math.abs(want - h) > Math.PI - NEAR_REVERSAL && Math.sign(want - h) !== turning) want += turning * 2 * Math.PI;
    h = h + Math.max(-PIVOT, Math.min(PIVOT, want - h));
    const feet = [...states[i - 1].feet];
    feet[foot] = add(p, mul(rightOf(h), foot === 1 ? FOOT : -FOOT));
    states.push({ hips: p, heading: h, feet, foot });
  }
  return { states, seconds: n * stepTime, steps: n };
}
