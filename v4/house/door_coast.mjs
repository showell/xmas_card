// A door let go coasts on its momentum, slowing, to rest (the swing is
// door_opening.mjs's). Someone who has opened it a thousand times knows where
// it will stop, and how fast to send it so it stops at the angle she wants.
// Angles in radians (0 shut), speeds in radians a second; both run the
// door's own frame-by-frame swing forward, so they agree with the sim.
//
//   coastsTo(angle, omega) -> angle        where it comes to rest
//   speedToCoast(angle, target) -> omega   the opening speed that rests it at `target`
//   speedToShut(angle) -> omega            the least shutting speed (negative) that coasts it
//                                          to its frame, where it latches

import { DT } from "../world/clock.mjs";
import { swingOn, FRONT_DOOR } from "./door_opening.mjs";

// Where the door, let go now at `angle` swinging at `omega`, comes to rest:
// at most 600 frames (20 s) on, and never past its stop or shut.
export function coastsTo(angle, omega) {
  for (let n = 0; n < 600 && omega !== 0; n++) {
    angle += omega * DT;
    if (angle >= FRONT_DOOR.stopRadians) return FRONT_DOOR.stopRadians;
    if (angle <= 0) return 0;
    omega = swingOn(omega, 0);
  }
  return angle;
}

// The opening speed that, let go at `angle`, coasts it to rest at `target`:
// a bisection between 0 and 10 radians a second.
export function speedToCoast(angle, target) {
  let lo = 0, hi = 10;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (coastsTo(angle, mid) < target) lo = mid; else hi = mid; }
  return hi;
}

// The least shutting speed (negative) that, let go at `angle`, coasts it all
// the way to its frame: a bisection between 0 and 10 radians a second.
export function speedToShut(angle) {
  let lo = 0, hi = 10;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (coastsTo(angle, -mid) > 0) lo = mid; else hi = mid; }
  return -hi;
}
