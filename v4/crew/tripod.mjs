// The camera's body: on a tripod in the neighbour's upstairs window across
// the street. It stays where it is; the operator pans it (yaw), tilts it
// (tilt, below the horizon negative) and zooms it (its field of view,
// degrees across the frame). Each moves like a body: it has a rate that
// changes at a bounded rate up to a bounded top speed, so every move eases
// in and out and nothing jumps.
//
//   camera: { yaw, tilt, fov, yawRate, tiltRate, fovRate, position }
//     yaw a heading (radians, 0 north, +pi/2 east); tilt radians; fov
//     degrees across the frame; each rate per second; position [x, y, z]
//     (metres), where it stands, for whoever needs to know
//
//   POSITION              where the tripod stands, [x, y, z] metres
//   ASPECT                the frame's height over its width (9/16)
//   LIMITS                the head's top rates (degrees a second) and
//                         accelerations (degrees a second, each second)
//   start() -> camera     at rest on the establishing wide
//   lens(camera) -> { position, aim, fovDegrees }   for crew/projection.mjs, from where it stands
//   setUp(position, at, fov, limits?) -> camera   a tripod standing elsewhere, at rest, aimed at the
//                         point `at`; its head's own `limits` (as LIMITS), if it is to be quicker
//   bearing(camera, [x, z]) -> heading (radians) of a ground point from the camera
//   below(camera, [x, z], y = 0) -> radians below the horizon of a point y metres up
//   halfHeight(fov) -> radians, half the frame's height at fov (degrees across)
//   step(camera, want)    one frame: moves by its rates, then eases them
//                         toward want { yaw, tilt, fov } (or holds them, if
//                         want is null)
//   WIDE                  the establishing wide, as a lens

import { DT } from "../world/clock.mjs";
import { easedRate } from "../pace/eased_axis.mjs";
import { aim, pointAlong } from "../look/aim.mjs";
import { headingTo } from "../world/ground.mjs";
import { PLAN } from "../world/plan.mjs";

const lotMid = PLAN.exterior.lotMid;
// (Steve 12-23: a fifth higher than it was, 5.6 m: more an establishing shot, and less of the room
// to see past the cat through the window.)
export const POSITION = [lotMid - 1.5, 6.72, -15.8];
export const ASPECT = 9 / 16;
// The establishing wide, aimed at the middle of the lot: the whole house.
const WIDE_AIM = [lotMid, 1.9, PLAN.F - 2], WIDE_FOV = 48;
// The head's limits: degrees a second, and degrees a second each second
// (the fov's in degrees of field of view).
export const LIMITS = { yawRate: 5, yawAccel: 4, tiltRate: 3, tiltAccel: 2.5, fovRate: 11, fovAccel: 9 };
const RAD = Math.PI / 180;

export function start() {
  const wide = aim(POSITION, WIDE_AIM);
  return { yaw: wide.heading, tilt: wide.pitch, fov: WIDE_FOV, yawRate: 0, tiltRate: 0, fovRate: 0, position: [...POSITION] };
}

// The camera as the lens sees it: { position, aim, fovDegrees }.
export function lens(cam) {
  return { position: cam.position, aim: pointAlong(cam.position, { heading: cam.yaw, pitch: cam.tilt }), fovDegrees: cam.fov };
}

// A tripod set up elsewhere (a later scene's): standing at `position`, at
// rest, aimed at the point `at` with a lens `fov` degrees across.
export function setUp(position, at, fov, limits) {
  const a = aim(position, at);
  return { yaw: a.heading, tilt: a.pitch, fov, yawRate: 0, tiltRate: 0, fovRate: 0, position: [...position], ...(limits ? { limits } : {}) };
}

// The bearing (radians) of a point on the ground from the camera, and how
// far below the horizon it is seen (a point `y` up from the ground there).
export const bearing = (cam, [x, z]) => headingTo([cam.position[0], cam.position[2]], [x, z]);
export const below = (cam, [x, z], y = 0) => Math.atan2(cam.position[1] - y, Math.hypot(x - cam.position[0], z - cam.position[2]));
// Half the frame's height, as an angle, at a field of view (degrees across).
export const halfHeight = (fov) => Math.atan(Math.tan((fov * RAD) / 2) * ASPECT);

// One frame: the camera moves by its rates, then the rates turn toward
// what would reach the targets { yaw, tilt, fov } smoothly, within the
// limits: three eased axes (pace/eased_axis.mjs).
export function step(cam, want) {
  cam.yaw += cam.yawRate * DT;
  cam.tilt += cam.tiltRate * DT;
  cam.fov += cam.fovRate * DT;
  if (!want) return;
  const L = cam.limits ?? LIMITS;
  cam.yawRate = easedRate(cam.yawRate, want.yaw - cam.yaw, L.yawRate * RAD, L.yawAccel * RAD);
  cam.tiltRate = easedRate(cam.tiltRate, want.tilt - cam.tilt, L.tiltRate * RAD, L.tiltAccel * RAD);
  cam.fovRate = easedRate(cam.fovRate, want.fov - cam.fov, L.fovRate, L.fovAccel);
}

// The establishing wide, as a lens: where the camera starts.
export const WIDE = lens(start());
