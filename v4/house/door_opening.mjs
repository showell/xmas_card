// How the front door swings: an angle (radians, 0 shut, up to its stop,
// opening inward) and an angular velocity (radians a second). A hand's push
// changes the velocity; two frictions slow it: the air's drag, more the
// faster it swings, and the hinge's, a steady drag that brings a coasting
// door to rest at a definite angle (and holds it there against a push too
// weak to beat it). The stop holds it; shutting it on the frame latches it,
// with a sound ("the front door shuts").
//
// The world's door state is { angle, omega, push }; `push` is the hand's
// angular acceleration this frame (radians a second, each second).
//
//   FRONT_DOOR                     { hinge, width, height, stopRadians }, from the plan
//   HINGE                          the hinge's friction
//   swingOn(omega, push) -> omega  one frame's change in the swing, no stop or latch
//   stepDoor(world)                step 1 of the frame: the door moves, stops, latches
//   guide(door, target, opts?) -> push   a hand on the knob steering toward an angle
//   fromPanel([x, z], angle) -> metres   how far a point is from the door's panel
//   doorEdge(angle) -> [x, z]      the door's free edge, where the knob is

import { DT } from "../world/clock.mjs";
import { PLAN } from "../world/plan.mjs";
import { fromSegment } from "../world/segments.mjs";

export const FRONT_DOOR = { hinge: PLAN.door.hinge, width: PLAN.door.width, height: PLAN.door.height, stopRadians: PLAN.door.stopRadians };
// The air's drag (per second) and the hinge's friction (radians a second, each second).
const DRAG = 0.6;
export const HINGE = 1.5;

// The swing's change in one frame from momentum, drag, a push and the
// hinge: its new angular velocity. (No stop, no latch: those are stepDoor's.)
export function swingOn(omega, push) {
  const w = omega * Math.exp(-DRAG * DT) + push * DT, f = HINGE * DT;
  return Math.abs(w) <= f ? 0 : w - Math.sign(w) * f;
}

// Step 1 of the frame: the door moves on its momentum.
export function stepDoor(world) {
  const door = world.door;
  door.angle += door.omega * DT;
  if (door.angle >= FRONT_DOOR.stopRadians) { door.angle = FRONT_DOOR.stopRadians; door.omega = Math.min(0, door.omega); }
  if (door.angle <= 0) {
    if (door.omega < 0) world.sounds.push({ name: "the front door shuts", at: [(PLAN.door.a + PLAN.door.b) / 2, PLAN.F + 0.1], loud: false });
    door.angle = 0; door.omega = Math.max(0, door.omega);
  }
  door.omega = swingOn(door.omega, door.push ?? 0);
  // Shut against its frame, a push to shut it further does nothing.
  if (door.angle === 0 && door.omega < 0) door.omega = 0;
  door.push = 0;
}

// A hand on the knob guiding the door toward an angle: the push it gives
// this frame, a spring toward `target` damped by the door's own swing, no
// harder than `most`, and what it takes to beat the hinge (the hand feels
// it). Aimed a little past shut, it latches the door.
export function guide(door, target, { stiffness = 8, damping = 4, most = 6 } = {}) {
  const push = Math.max(-most, Math.min(most, stiffness * (target - door.angle) - damping * door.omega));
  return push === 0 ? 0 : push + Math.sign(push) * HINGE;
}

// How far a point [x, z] is from the door's panel, hinge to free edge, at an angle.
export const fromPanel = (p, angle) => fromSegment(p, FRONT_DOOR.hinge, doorEdge(angle));

// The door's free edge (where its knob is), at an angle.
export function doorEdge(angle) {
  const [hx, hz] = FRONT_DOOR.hinge;
  return [hx + Math.cos(angle) * FRONT_DOOR.width, hz + Math.sin(angle) * FRONT_DOOR.width];
}
