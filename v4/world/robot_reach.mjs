// A robot's one-handed reach, as quick trig (either robot: the body is
// world/robot_body.mjs at his scale). From his waist his torso leans out and
// his strong arm reaches on, so he reaches a long way without stepping:
// a torso and a comfortable arm from his waist, all round in front of him.
// For a point to reach, the least lean that brings his strong shoulder
// within his arm of it is one equation:
//
//   his shoulder is t up his torso from his waist, leaned λ from upright;
//   the point is d ahead of his waist and h below it, ρ = √(d² + h²) away
//   at φ = atan2(h, d) below level; within his arm a when
//   ρ sin(λ − φ) ≥ K = (ρ² + t² − a²) / 2t, so λ = φ + asin(K / ρ), or 0
//   if standing straight already reaches it.
//
// His hips go back a little as he leans (hipOf), so it is worked twice
// more from where his waist then is. Out of reach is null: he must stand
// closer. For the tree now, and ornaments later.
//
//   body: { k, strong }   k his scale (his units: 100 to the metre, times k);
//                         strong +1 right-handed, -1 left
//   armOf(body) -> metres                 his arm, shoulder to hand
//   COMFORT                               the share of it he reaches with comfortably
//   leanToReach(body, p, hip = 52) -> { hip, lean, twist } | null   the least lean
//                                         (radians) to reach point p ([forward, up,
//                                         side] metres, his own frame) with his strong
//                                         hand, standing at `hip` (his units)
//   shoulderAt(body, bend, side?) -> [f, u, s]   a shoulder in his own frame, bent
//   inFrame(at, heading, p) -> [f, u, s]  world point p from someone at `at` facing `heading`
//   handAt(body, bend, p) -> [f, u, s]    a point of his own frame as his upper body's
//                                         numbers, his units: his pose's hand numbers

import { SIZE, hipOf, shoulderOf, toUpper } from "./robot_body.mjs";

export const COMFORT = 0.85;
// The most he leans, radians: nearly level (an engineered spine).
const MOST_LEAN = 1.5;

export const armOf = (body) => (SIZE.upper + SIZE.fore - 0.5) * (body.k / 100);

export function leanToReach(body, p, hip = 52) {
  const m = body.k / 100, t = (SIZE.torso - 8) * m, comfy = COMFORT * armOf(body);
  // Off to the side of his strong shoulder, the arm has that much less to reach forward with.
  const aside = p[2] - body.strong * SIZE.shoulder * m;
  if (Math.abs(aside) >= comfy) return null;
  const a = Math.sqrt(comfy * comfy - aside * aside);
  let lean = 0;
  for (let i = 0; i < 3; i++) {
    const w = hipOf({ hip, lean }), d = p[0] - w.f * m, h = w.u * m - p[1], rho = Math.hypot(d, h);
    if (rho > t + a) return null;
    const K = (rho * rho + t * t - a * a) / (2 * t), phi = Math.atan2(h, d);
    lean = Math.max(0, phi + Math.asin(Math.max(-1, Math.min(1, K / rho))));
  }
  return lean > MOST_LEAN ? null : { hip, lean, twist: 0 };
}

// A shoulder (his strong one, or `side`) in his own frame, metres, bent `bend` ({ hip, lean, twist, brace }).
export function shoulderAt(body, bend, side = body.strong) {
  const m = body.k / 100, sh = shoulderOf(bend);
  return toUpper(bend, [sh.f * m, sh.u * m, side * SIZE.shoulder * m], m);
}

export function inFrame(at, heading, p) {
  const dx = p[0] - at[0], dz = p[2] - at[1], c = Math.cos(heading), s = Math.sin(heading);
  return [dx * s + dz * c, p[1], dx * c - dz * s];
}

export function handAt(body, bend, p) {
  const m = body.k / 100;
  return toUpper({ ...bend }, p, m).map((v) => v / m);
}
