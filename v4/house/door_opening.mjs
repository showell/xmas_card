// How the front door swings: an angle (0 shut, up to its stop) and an
// angular velocity. A hand's push changes the velocity; friction slows it;
// the stop holds it; shutting it on the frame latches it, with a thunk.
//
//   door: { angle, omega, push }

import { DT } from "../world/body.mjs";
import { PLAN } from "../world/plan.mjs";

export const FRONT_DOOR = { hinge: PLAN.door.hinge, width: PLAN.door.width, height: PLAN.door.height, stopRadians: PLAN.door.stopRadians };
const FRICTION = 1.2;

// Step 1 of the frame: the door moves on its momentum.
export function stepDoor(world) {
  const door = world.door;
  door.angle += door.omega * DT;
  if (door.angle >= FRONT_DOOR.stopRadians) { door.angle = FRONT_DOOR.stopRadians; door.omega = Math.min(0, door.omega); }
  if (door.angle <= 0) {
    if (door.omega < 0) world.sounds.push({ name: "the front door shuts", at: [(PLAN.door.a + PLAN.door.b) / 2, PLAN.F + 0.1], loud: false });
    door.angle = 0; door.omega = Math.max(0, door.omega);
  }
  door.omega *= Math.exp(-FRICTION * DT);
  door.omega += (door.push ?? 0) * DT;
  // Shut against its frame, a push to shut it further does nothing.
  if (door.angle === 0 && door.omega < 0) door.omega = 0;
  door.push = 0;
}

// A hand on the knob guiding the door toward an angle: the push it gives
// this frame, a spring toward `target` damped by the door's own swing, no
// harder than `most`. Aimed a little past shut, it latches the door.
export function guide(door, target, { stiffness = 8, damping = 4, most = 6 } = {}) {
  const push = stiffness * (target - door.angle) - damping * door.omega;
  return Math.max(-most, Math.min(most, push));
}

// How far a point [x, z] is from the door's panel, hinge to free edge, at an angle.
export function fromPanel(p, angle) {
  const [hx, hz] = FRONT_DOOR.hinge, [ex, ez] = doorEdge(angle), vx = ex - hx, vz = ez - hz;
  const k = Math.max(0, Math.min(1, ((p[0] - hx) * vx + (p[1] - hz) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(p[0] - (hx + k * vx), p[1] - (hz + k * vz));
}

// The door's free edge (where its knob is), at an angle.
export function doorEdge(angle) {
  const [hx, hz] = FRONT_DOOR.hinge;
  return [hx + Math.cos(angle) * FRONT_DOOR.width, hz + Math.sin(angle) * FRONT_DOOR.width];
}
