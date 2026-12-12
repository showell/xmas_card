// The camera's body: on a tripod in the neighbour's upstairs window across
// the street. It stays where it is and its tilt is set; the operator pans
// it (yaw) and zooms it (its field of view, degrees across the frame). Both
// move like a body: each has a rate that changes at a bounded rate up to a
// bounded top speed, so every move eases in and out and nothing jumps.
//
//   camera: { yaw, fov, yawRate, fovRate } (yaw: radians, 0 north, +pi/2 east)

import { DT, approach, clamp } from "../world/body.mjs";
import { PLAN } from "../world/plan.mjs";

const lotMid = PLAN.exterior.lotMid;
export const POSITION = [lotMid - 1.5, 5.6, -15.8];
// The establishing wide, aimed at the middle of the lot: the whole house.
const WIDE_AIM = [lotMid, 1.9, PLAN.F - 2], WIDE_FOV = 48;
const d = [WIDE_AIM[0] - POSITION[0], WIDE_AIM[1] - POSITION[1], WIDE_AIM[2] - POSITION[2]];
export const TILT = Math.atan2(d[1], Math.hypot(d[0], d[2]));
// The head's limits: degrees a second, and degrees a second each second.
export const LIMITS = { yawRate: 3, yawAccel: 2, fovRate: 4, fovAccel: 2.5 };
const RAD = Math.PI / 180;

export function start() {
  return { yaw: Math.atan2(d[0], d[2]), fov: WIDE_FOV, yawRate: 0, fovRate: 0 };
}

// The camera as the lens sees it: { position, aim, fovDegrees }.
export function lens(cam) {
  const c = Math.cos(TILT);
  return { position: POSITION, aim: [POSITION[0] + Math.sin(cam.yaw) * c, POSITION[1] + Math.sin(TILT), POSITION[2] + Math.cos(cam.yaw) * c], fovDegrees: cam.fov };
}

// The bearing (radians) of a point on the ground from the camera.
export const bearing = ([x, z]) => Math.atan2(x - POSITION[0], z - POSITION[2]);

// One frame: the camera moves by its rates, then the rates turn toward
// what would reach the targets { yaw, fov } smoothly, within the limits.
export function step(cam, want) {
  cam.yaw += cam.yawRate * DT;
  cam.fov += cam.fovRate * DT;
  if (!want) return;
  cam.yawRate = approach(cam.yawRate, rateToward(want.yaw - cam.yaw, LIMITS.yawRate * RAD, LIMITS.yawAccel * RAD), LIMITS.yawAccel * RAD * DT);
  cam.fovRate = approach(cam.fovRate, rateToward(want.fov - cam.fov, LIMITS.fovRate, LIMITS.fovAccel), LIMITS.fovAccel * DT);
}

// The rate that closes a gap and can still brake to a stop on it.
function rateToward(gap, top, accel) {
  return Math.sign(gap) * Math.min(top, Math.sqrt(2 * accel * 0.8 * Math.abs(gap)));
}

// The establishing wide, as a lens: where the camera starts.
export const WIDE = lens(start());
