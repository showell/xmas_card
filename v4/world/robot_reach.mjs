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
//   shoulderAt(body, bend) -> [f, u, s]   his strong shoulder in his own frame,
//                                         metres from between his feet, bent { hip, lean, twist }
//   bendToReach(body, p, share = COMFORT) -> bend | null   the least bend that brings p
//                                         ([forward, up, side] metres, his own frame) within
//                                         `share` of his arm; null if none does
//   effort(bend) -> number                how much bending that is (0 standing straight)
//   bestSpot(body, p, spots) -> { at, heading, bend, stretch }   of `spots` ([{ at: [x, z], heading }]),
//                                         the one needing the least bend to reach world point p
//                                         comfortably, or else stretching (his whole arm);
//                                         throws if he reaches it from none
//   inFrame(at, heading, p) -> [f, u, s]  world point p from someone at `at` facing `heading`
//   handAt(body, bend, p) -> [f, u, s]    world-frame point p (already inFrame) as his
//                                         upper body's numbers, his units: his pose's hand numbers

import { SIZE, shoulderOf, toUpper } from "./robot_body.mjs";

export const COMFORT = 0.85;
// Bent no further than this: his hips' height (his units), his lean (radians), his turn at the waist.
const MOST = { hipLo: 30, hipHi: 52, lean: 1.1, twist: 0.6 };

export const armOf = (body) => (SIZE.upper + SIZE.fore - 0.5) * (body.k / 100);

export function shoulderAt(body, { hip, lean, twist }) {
  const m = body.k / 100, sh = shoulderOf({ hip, lean });
  return toUpper({ hip, lean, twist }, [sh.f * m, sh.u * m, body.strong * SIZE.shoulder * m], m);
}

export function bendToReach(body, p, share = COMFORT) {
  // His shoulders turn toward it, half its bearing, as far as they go.
  const twist = Math.max(-MOST.twist, Math.min(MOST.twist, 0.5 * Math.atan2(p[2], Math.max(0.05, p[0]))));
  const reach = share * armOf(body);
  for (let hip = MOST.hipHi; hip >= MOST.hipLo; hip -= 1)
    for (let lean = 0; lean <= MOST.lean + 1e-9; lean += 0.01) {
      const s = shoulderAt(body, { hip, lean, twist });
      if (Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) <= reach) return { hip, lean, twist };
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
      const bend = bendToReach(body, inFrame(s.at, s.heading, p), share);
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
