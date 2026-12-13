// A body in the air: a leap launched toward a spot on the floor, and the
// flight, frame by frame, under gravity.

import { DT } from "./clock.mjs";

// A leap: a body launched from `from` at height y0 with an upward speed vy
// lands on the floor (y = 0) at `to`. Returns its launch velocity
// { vx, vy, vz }; in the air it flies on that and gravity (stepFlight).
export const G = 9.8;
export function leap(from, y0, to, vy) {
  const time = (vy + Math.sqrt(vy * vy + 2 * G * y0)) / G;
  return { vx: (to[0] - from[0]) / time, vy, vz: (to[1] - from[1]) / time };
}
// A body in the air, `w.flight` its velocity: the position from last
// frame's velocity, then gravity. On the floor it stops, and lands.
export function stepFlight(w, dt = DT) {
  const f = w.flight;
  w.x += f.vx * dt; w.z += f.vz * dt; w.y += f.vy * dt;
  f.vy -= G * dt;
  if (w.y <= 0) { w.y = 0; w.flight = null; }
}
