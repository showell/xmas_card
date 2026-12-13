// How a walker moves from one frame to the next. Every frame: the position
// moves by the previous frame's velocity; then the body's new acceleration
// (chosen this frame, at once) changes the velocity, which only shows in
// the next frame's position. Turning works the same way: the yaw rate is
// the velocity, and it changes at a bounded rate. So nothing jumps: a body
// can change its mind in a frame, but not where it is.
//
// A body in the air moves by flight.mjs; pose numbers ease by ease.mjs.
//
//   stepWalker(w, controls, gait, dt = DT)   moves `w` one frame, in place
//
// Units: metres, seconds, radians (headings 0 north, +pi/2 east); speed in
// m/s (negative backs up), yaw in rad/s.

import { DT } from "./clock.mjs";
import { dirOf, wrap } from "./ground.mjs";
import { clamp, approach } from "./numbers.mjs";

// A walker: { x, z, heading, speed, yaw (its turn rate), odometer }.
// `controls` is { speed, heading } (what the actor wants), `gait` the
// body's limits: { accel, decel (m/s each second), yawRate (rad/s),
// yawAccel (rad/s each second) }. `odometer` is the metres walked.
export function stepWalker(w, controls, gait, dt = DT) {
  // The position, from last frame's velocity.
  const [dx, dz] = dirOf(w.heading);
  w.x += dx * w.speed * dt; w.z += dz * w.speed * dt;
  w.odometer += Math.abs(w.speed) * dt;
  w.heading = wrap(w.heading + w.yaw * dt);
  // The new velocity, from this frame's choice.
  const want = controls.speed ?? 0;
  const speeding = Math.abs(want) > Math.abs(w.speed) && Math.sign(want || 1) === Math.sign(w.speed || want || 1);
  w.speed = approach(w.speed, want, (speeding ? gait.accel : gait.decel) * dt);
  const err = controls.heading === undefined ? 0 : wrap(controls.heading - w.heading);
  // The yaw rate that would close the error in about a quarter second, capped.
  const wantYaw = clamp(err / 0.25, -gait.yawRate, gait.yawRate);
  w.yaw = approach(w.yaw, wantYaw, gait.yawAccel * dt);
}
