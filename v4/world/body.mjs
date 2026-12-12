// How a body moves from one frame to the next. Every frame: the position
// moves by the previous frame's velocity; then the body's new acceleration
// (chosen this frame, at once) changes the velocity, which only shows in
// the next frame's position. Turning works the same way: the yaw rate is
// the velocity, and it changes at a bounded rate. So nothing jumps: a body
// can change its mind in a frame, but not where it is.
//
// Headings are radians with the direction [sin h, cos h]: 0 is north, +pi/2 east.

export const DT = 1 / 30;

export const dirOf = (h) => [Math.sin(h), Math.cos(h)];
export const headingTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

// A walker: { x, z, heading, speed, yaw, odometer }. `controls` is
// { speed, heading } (what the actor wants), `gait` the body's limits:
// { accel, decel, yawRate, yawAccel }.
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

// Following a path of points: where to aim and how fast, this frame. Face
// first: a body turns toward where it goes before it walks off; it slows
// for the last point so it stops on it. `pace` is its top speed. Returns
// { speed, heading, done } and advances `mem.leg`.
export function followPath(w, points, mem, pace, gait) {
  mem.leg = mem.leg ?? 0;
  const here = [w.x, w.z];
  while (mem.leg < points.length - 1 && dist(here, points[mem.leg]) < 0.35) mem.leg++;
  const target = points[mem.leg], last = mem.leg === points.length - 1;
  const d = dist(here, target);
  let rest = d;
  for (let i = mem.leg; i < points.length - 1; i++) rest += dist(points[i], points[i + 1]);
  if (last && d < 0.06) return { speed: 0, heading: w.heading, done: Math.abs(w.speed) < 0.03 };
  const heading = last && d < 0.15 ? w.heading : headingTo(here, target);
  const err = Math.abs(wrap(heading - w.heading));
  const facing = err > 1.0 ? 0 : Math.cos(err) ** 2;
  const braking = Math.sqrt(2 * gait.decel * 0.8 * Math.max(0, rest - 0.03));
  return { speed: Math.min(pace, braking) * facing, heading, done: false };
}

// The truck: { x, z, heading, speed } at its wheel (the driver's end), a
// bicycle: its yaw is its speed times its steering curvature, which is
// limited by its turning circle. The driver chooses { speed, curvature }.
export const TRUCK = { accel: 1.4, decel: 2.0, minRadius: 3.2, steerRate: 0.5 };
export function stepTruck(t, controls, dt = DT) {
  const [dx, dz] = dirOf(t.heading);
  t.x += dx * t.speed * dt; t.z += dz * t.speed * dt;
  t.heading = wrap(t.heading + t.speed * t.curvature * dt);
  t.speed = approach(t.speed, controls.speed, (controls.speed > t.speed ? TRUCK.accel : TRUCK.decel) * dt);
  const k = clamp(controls.curvature, -1 / TRUCK.minRadius, 1 / TRUCK.minRadius);
  t.curvature = approach(t.curvature, k, TRUCK.steerRate * dt);
}

// Pose numbers ease toward their targets at a bounded rate per second, so
// a pose can't jump either. `rates` maps a key to its rate.
export function easeNumbers(cur, target, rates, dt = DT) {
  for (const k of Object.keys(target)) {
    if (typeof target[k] !== "number") { cur[k] = target[k]; continue; }
    cur[k] = cur[k] === undefined ? target[k] : approach(cur[k], target[k], (rates[k] ?? 1) * dt);
  }
}
