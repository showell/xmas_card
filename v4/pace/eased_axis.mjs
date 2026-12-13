// One axis of a head that moves like a body (a camera's pan, tilt or zoom):
// it has a rate, and the rate changes by at most `accel` a second each
// second, up to `top`, and always so it can still brake to a stop on the
// target. So every move eases in and out, and nothing jumps.
import { DT } from "../world/clock.mjs";
import { approach } from "../world/numbers.mjs";
import { brakingSpeed } from "./braking.mjs";

// The axis's new rate, `gap` short of its target.
export function easedRate(rate, gap, top, accel) {
  return approach(rate, rateToward(gap, top, accel), accel * DT);
}

// The rate that closes a gap and can still brake to a stop on it.
function rateToward(gap, top, accel) {
  return Math.sign(gap) * Math.min(top, brakingSpeed(accel, Math.abs(gap)));
}
