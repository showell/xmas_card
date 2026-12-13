// A robot's reach, as a body judges it (either robot: the body is
// world/robot_body.mjs at the robot's scale). From his waist (hipOf) his
// torso leans out and his strong arm reaches on: what he can reach without
// stepping is everything within his torso and arm of his waist, above it
// by leaning and below it by bending his knees as well. A comfortable reach
// is COMFORT of his arm from his shoulder. For a thing to reach he stands
// where he can and bends as little as brings his strong shoulder within a
// comfortable reach of it: his waist first, then his knees, his shoulders
// turned toward it. Where to stand: of the spots he could take, the one that
// needs the least bend. No rehearsal; the answer is the model's. For
// parcels in a truck's bed now, and ornaments on the tree later.
//
//   body: { k, strong }   k his scale (his units: 100 to the metre, times k);
//                         strong +1 right-handed, -1 left
//   armOf(body) -> metres                 his arm's reach, shoulder to hand
//   COMFORT                               the share of it that is comfortable
//   shoulderAt(body, bend, side?) -> [f, u, s]   a shoulder (his strong one) in his own frame,
//                                         metres from between his feet, bent { hip, lean, twist, brace }
//   bendToReach(body, p, share = COMFORT, brace?) -> bend | null   the least bend that brings p
//                                         ([forward, up, side] metres, his own frame) within
//                                         `share` of his arm; braced if it must be, his other
//                                         hand on `brace` (an edge [a, b], his frame) at
//                                         bend.braceAt; his arm clear of each edge in `over`
//                                         (edges it reaches over, his frame); null if none does
//   effort(bend) -> number                how much bending that is (0 standing straight)
//   bestSpot(body, p, spots) -> { at, heading, bend, stretch }   of `spots` ([{ at: [x, z], heading,
//                                         brace?, over? }], brace an edge [[x, y, z], [x, y, z]] he may brace
//                                         on, over the edges his arm reaches over),
//                                         the one needing the least bend to reach world point p
//                                         comfortably, or else stretching (his whole arm);
//                                         throws if he reaches it from none
//   inFrame(at, heading, p) -> [f, u, s]  world point p from someone at `at` facing `heading`
//   handAt(body, bend, p) -> [f, u, s]    world-frame point p (already inFrame) as his
//                                         upper body's numbers, his units: his pose's hand numbers

import { SIZE, shoulderOf, toUpper } from "./robot_body.mjs";

export const COMFORT = 0.85;
// A hand resting on its palm: its middle this far above what it rests on,
// his units (half his limb's thickness, draw/hulls.mjs LIMB).
const PALM = 5;
// Bent no further than this: his hips' height (his units), his lean
// (radians), his turn at the waist. Unbraced, his hips go back to balance
// him and he leans to `lean`; braced, his other hand on something firm in
// front of him (`brace`, an edge the scene offers), his hips stay over his
// feet and he leans nearly level (`bracedLean`): an engineered spine.
const MOST = { hipLo: 30, hipHi: 52, lean: 1.1, bracedLean: 1.5, twist: 0.6 };

export const armOf = (body) => (SIZE.upper + SIZE.fore - 0.5) * (body.k / 100);

export function shoulderAt(body, { hip, lean, twist, brace = 0 }, side = body.strong) {
  const m = body.k / 100, sh = shoulderOf({ hip, lean, brace });
  return toUpper({ hip, lean, twist, brace }, [sh.f * m, sh.u * m, side * SIZE.shoulder * m], m);
}
// How far apart segments p..q and a..b are (sampled finely: short segments, a few centimetres' care).
function segmentsApart3(p, q, a, b) {
  let least = Infinity;
  for (let i = 0; i <= 40; i++) { const k = i / 40, x = p.map((v, j) => v + (q[j] - v) * k), n = nearest(a, b, x); least = Math.min(least, Math.hypot(...x.map((v, j) => v - n[j]))); }
  return least;
}
// The nearest point of segment a..b to point p.
function nearest(a, b, p) {
  const d = b.map((v, i) => v - a[i]), l2 = d.reduce((s, v) => s + v * v, 0) || 1, k = Math.max(0, Math.min(1, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / l2));
  return a.map((v, i) => v + d[i] * k);
}

export function bendToReach(body, p, share = COMFORT, brace = null, over = []) {
  // His shoulders turn toward it, half its bearing, as far as they go.
  const twist = Math.max(-MOST.twist, Math.min(MOST.twist, 0.5 * Math.atan2(p[2], Math.max(0.05, p[0]))));
  // Within reach, and his arm (shoulder to hand) clear of every edge it reaches over, by his limb's thickness.
  const limb = PALM * (body.k / 100), reach = share * armOf(body);
  const within = (s) => Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) <= reach && over.every(([a, b]) => segmentsApart3(s, p, a, b) >= limb);
  // Unbraced if he can (bending at the waist, then his knees too); braced only if he must.
  for (let hip = MOST.hipHi; hip >= MOST.hipLo; hip -= 1)
    for (let lean = 0; lean <= MOST.lean + 1e-9; lean += 0.01) if (within(shoulderAt(body, { hip, lean, twist }))) return { hip, lean, twist, brace: 0 };
  if (!brace) return null;
  // Braced: his other hand on the edge, resting on its palm (PALM above it), as near as it is to his
  // other shoulder, below it and within his arm.
  const palm = PALM * (body.k / 100);
  for (let hip = MOST.hipHi; hip >= MOST.hipLo; hip -= 1)
    for (let lean = 0; lean <= MOST.bracedLean + 1e-9; lean += 0.01) {
      const bent = { hip, lean, twist, brace: 1 }, off = shoulderAt(body, bent, -body.strong), edge = nearest(brace[0], brace[1], off), at = [edge[0], edge[1] + palm, edge[2]];
      if (at[1] < off[1] && Math.hypot(...at.map((v, i) => v - off[i])) <= armOf(body) && within(shoulderAt(body, bent))) return { ...bent, braceAt: at };
    }
  return null;
}

// Bending his knees is more effort than bending at the waist; leaning, more the further.
export const effort = (bend) => (MOST.hipHi - bend.hip) / (MOST.hipHi - MOST.hipLo) * 2 + bend.lean / MOST.lean + Math.abs(bend.twist) / MOST.twist * 0.25;

export function bestSpot(body, p, spots) {
  let best = null;
  // A comfortable reach from any spot first; only if none, a stretch (his whole arm).
  for (const share of [COMFORT, 1]) {
    for (const s of spots) {
      const mine = (e) => e.map((q) => inFrame(s.at, s.heading, q)), rim = s.brace ? mine(s.brace) : null;
      const bend = bendToReach(body, inFrame(s.at, s.heading, p), share, rim, (s.over ?? []).map(mine));
      if (bend && (!best || effort(bend) < effort(best.bend))) best = { ...s, bend, stretch: share > COMFORT };
    }
    if (best) break;
  }
  if (!best) throw new Error(`[reach] he can't reach [${p.map((v) => v.toFixed(2))}] from any spot he could stand at`);
  return best;
}

export function inFrame(at, heading, p) {
  const dx = p[0] - at[0], dz = p[2] - at[1], c = Math.cos(heading), s = Math.sin(heading);
  return [dx * s + dz * c, p[1], dx * c - dz * s];
}

export function handAt(body, bend, p) {
  const m = body.k / 100, q = toUpper({ ...bend }, p, m);
  return q.map((v) => v / m);
}
