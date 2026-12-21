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
