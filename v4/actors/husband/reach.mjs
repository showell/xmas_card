// His reach, as a body judges it: from his waist (world/robot_body.mjs
// hipOf), his torso leans out and his strong arm reaches on, so what he can
// reach without stepping is everything within his torso and arm of his
// waist, above it by leaning and below it by bending his knees too. A
// comfortable reach is COMFORT of his arm from his shoulder. For a point
// to reach, he stands where he can (the caller says: by the truck, his toes
// at its bumper) and bends as little as gets his strong shoulder within a
// comfortable reach of it: his waist first, then his knees, his shoulders
// turned toward it. No rehearsal: the answer is the model's.
//
//   ARM, COMFORT                         his arm's reach (metres) and the share of it that's comfortable
//   shoulderAt(body) -> [f, u, s]        his strong shoulder in his own frame,
//                                        metres from between his feet, for body { hip, lean, twist }
//   bendToReach(p) -> { hip, lean, twist }   the least bend that brings point p
//                                        ([forward, up, side] metres, his own frame)
//                                        within a comfortable reach of his strong shoulder;
//                                        throws if no bend does (he must step closer)
//   inHisFrame(me, at, heading, p) -> [f, u, s]   world point p from him standing at `at` facing `heading`

import { SIZE, shoulderOf, toUpper } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { STRONG } from "./hands.mjs";
import { ARM } from "./body_faults.mjs";

export { ARM };
const M = SCALE / 100;
// A comfortable reach: his arm not straight, a little give at the elbow.
export const COMFORT = 0.85;
// Bent no further than this: his hips' height (his units), his lean (radians), his turn at the waist.
const BEND = { hipLo: 30, hipHi: 52, leanHi: 1.1, twistHi: 0.6 };

export function shoulderAt({ hip, lean, twist }) {
  const sh = shoulderOf({ hip, lean });
  return toUpper({ hip, lean, twist }, [sh.f * M, sh.u * M, STRONG * SIZE.shoulder * M], M);
}

export function bendToReach(p) {
  // His shoulders turn toward it, as far as they go.
  const twist = Math.max(-BEND.twistHi, Math.min(BEND.twistHi, Math.atan2(STRONG * p[2], Math.max(0.05, p[0])) * STRONG * 0.5));
  for (let hip = BEND.hipHi; hip >= BEND.hipLo; hip -= 1)
    for (let lean = 0; lean <= BEND.leanHi + 1e-9; lean += 0.01) {
      const s = shoulderAt({ hip, lean, twist }), d = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
      if (d <= COMFORT * ARM) return { hip, lean, twist };
    }
  throw new Error(`[husband] he can't reach [${p.map((v) => v.toFixed(2))}] from where he stands, bent as far as he goes`);
}

export function inHisFrame(at, heading, p) {
  const dx = p[0] - at[0], dz = p[2] - at[1], c = Math.cos(heading), s = Math.sin(heading);
  return [dx * s + dz * c, p[1], dx * c - dz * s];
}
