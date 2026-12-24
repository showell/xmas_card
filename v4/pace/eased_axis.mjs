// One axis of a head that moves like a body (a camera's pan, tilt or zoom):
// it has a rate, and the rate changes by at most `accel` a second each
// second, up to `top`, and always so it can still brake to a stop on the
// target, and never so fast it would pass the target within the frame (else, near it, a quick head
// overshoots each frame and chatters across it: the handheld camera, scene mischief). So every
// move eases in and out, and nothing jumps. Units are the
// axis's own (radians for pan and tilt, degrees of field of view for zoom), and
// seconds; it is called once a frame.
//
//   easedRate(rate, gap, top, accel) -> the rate for this frame
import { DT } from "../world/clock.mjs";
import { approach } from "../world/numbers.mjs";
import { brakingSpeed } from "./braking.mjs";

// The axis's new rate, `gap` short of its target (target minus where it is).
export function easedRate(rate, gap, top, accel) {
  return approach(rate, rateToward(gap, top, accel), accel * DT);
}

// The rate that closes a gap and can still brake to a stop on it, no more than closes it this frame.
function rateToward(gap, top, accel) {
  return Math.sign(gap) * Math.min(top, brakingSpeed(accel, Math.abs(gap)), Math.abs(gap) / DT);
}
