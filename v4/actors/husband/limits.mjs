// The husband's body's limits, and the director's liberty with them: a
// direction may say he goes at `quick` times his usual quickness. At q
// times, his speeds go up q times and his accelerations q squared, so each
// move keeps its shape and takes 1/q of the time. (His routine for the tree
// goes at its plans' pace, played that many times as quick: plays.mjs.)
//
//   gait                    on foot: m/s/s, and radians a second (and a second squared) for turning
//   poseRates               how fast each pose number may change, a second
//   quickness(direction) -> q   how many times his usual quickness he does it at
//   limitsAt(q) -> { walk (top speed, m/s), gait, poseRates }   his limits at q
//   HURRYING                his body unladen on open floor, hurrying, as his plans play it: a step's
//                           length (metres) and time (seconds); how fast he leans (radians a second),
//                           his hips rise and fall, and his hand goes (metres a second), at most

export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
// His top walking speed, m/s.
const WALK_SPEED = 1.5;
export const poseRates = { hip: 25, lean: 0.7, twist: 0.8, headTurn: 3, headTilt: 2, droop: 1.5, hands: 99 };
export const quickness = (direction) => direction?.quick ?? 1;
const scaled = (limits, q) => Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, v * (/accel|decel/i.test(k) ? q * q : q)]));
const LIMITS = new Map();
export function limitsAt(q) {
  if (!LIMITS.has(q)) LIMITS.set(q, { walk: WALK_SPEED * q, gait: scaled(gait, q), poseRates: scaled(poseRates, q) });
  return LIMITS.get(q);
}

// Hurrying, unladen (scene decorating, Steve 12-23: "he is lifting ornaments, not an entire tree";
// "at most 4s per ornament"): 0.75 m steps every 0.3 s, 2.5 m/s, a hasty robot's hurried walk; he
// bends and straightens quickly, and his hand goes as quickly as his feet. Napkin: 3.5 m each way,
// 5 steps, 1.5 s; a bend of 0.9 rad eased (its peak 1.5 times its mean) 0.45 s: about 3.9 s an ornament.
export const HURRYING = { stride: 0.75, step: 0.3, lean: 3.0, hip: 0.8, hand: 2.5 };
