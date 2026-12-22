// A body in the air: a leap launched toward a spot on the floor (or up
// onto something, a chair's seat), and the flight, frame by frame, under
// gravity. Metres and seconds; x east, z north, y up, the floor at y = 0.
//
//   G   gravity, m/s each second
//   leap(from, y0, to, vy, onto = 0) -> { vx, vy, vz, onto? }   from and to [x, z]; m/s; `onto`
//       the height it lands at
//   stepFlight(w, dt = DT)   moves `w` ({ x, y, z, flight }) one frame, in place

import { DT } from "./clock.mjs";

// A leap: a body launched from `from` at height y0 with an upward speed vy
// lands on the floor (y = 0) at `to`. Returns its launch velocity
// { vx, vy, vz }; in the air it flies on that and gravity (stepFlight).
// The landing spot is exact in continuous time; frame by frame it is
// within a frame's travel.
export const G = 9.8;
export function leap(from, y0, to, vy, onto = 0) {
  const drop = y0 - onto;
  if (vy * vy + 2 * G * drop < 0) throw new Error(`[leap] springing up at ${vy} m/s, it never reaches ${onto} m`);
  const time = (vy + Math.sqrt(vy * vy + 2 * G * drop)) / G;
  return { vx: (to[0] - from[0]) / time, vy, vz: (to[1] - from[1]) / time, ...(onto ? { onto } : {}) };
}
// A body in the air, `w.flight` its velocity: the position from last
// frame's velocity, then gravity. On the floor (or coming down onto what
// it leapt onto) it stops and lands: `w.flight` becomes null.
export function stepFlight(w, dt = DT) {
  const f = w.flight;
  w.x += f.vx * dt; w.z += f.vz * dt; w.y += f.vy * dt;
  f.vy -= G * dt;
  const under = f.onto ?? 0;
  if (w.y <= under && (under === 0 || f.vy < 0)) { w.y = under; w.flight = null; }
}
