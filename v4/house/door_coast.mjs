// A door let go coasts on its momentum, slowing, to rest (door_opening.mjs).
// Someone who has opened it a thousand times knows where it will stop:
// `coastsTo`. And how fast to send it so it stops at an angle: `speedToCoast`.

import { DT } from "../world/clock.mjs";
import { swingOn, FRONT_DOOR } from "./door_opening.mjs";

// Where the door, let go now at `angle` swinging at `omega`, comes to rest.
export function coastsTo(angle, omega) {
  for (let n = 0; n < 600 && omega !== 0; n++) {
    angle += omega * DT;
    if (angle >= FRONT_DOOR.stopRadians) return FRONT_DOOR.stopRadians;
    if (angle <= 0) return 0;
    omega = swingOn(omega, 0);
  }
  return angle;
}

// The opening speed that, let go at `angle`, coasts it to rest at `target`.
export function speedToCoast(angle, target) {
  let lo = 0, hi = 10;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (coastsTo(angle, mid) < target) lo = mid; else hi = mid; }
  return hi;
}
