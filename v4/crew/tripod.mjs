// The camera's body: on a tripod, set up where a scene says (scene truck-arrival's
// in the neighbour's upstairs window across the street: its marks' CAMERA).
// It stays where it is, unless the operator lifts it off and carries it
// (scene to-the-kitchen: operator/on_foot.mjs); the operator pans it (yaw), tilts it
// (tilt, below the horizon negative) and zooms it (its field of view,
// degrees across the frame). Each moves like a body: it has a rate that
// changes at a bounded rate up to a bounded top speed, so every move eases
// in and out and nothing jumps.
//
//   camera: { yaw, tilt, fov, yawRate, tiltRate, fovRate, position, shake? }
//     yaw a heading (radians, 0 north, +pi/2 east); tilt radians; fov
//     degrees across the frame; each rate per second; position [x, y, z]
//     (metres), where it stands, for whoever needs to know; shake, in his hands, how far it
//     is off the head's smooth move this frame: { yaw, tilt (radians), y (metres) }
//
//   ASPECT                the frame's height over its width (9/16): a camera's own, unless its
//                         set-up says another (`aspect`: a split screen's half, 9/8)
//   aspectOf(camera) -> its frame's height over its width
//   pane(camera) -> [W, H]   the pixels the crew judge its frame in: 1600 across
//   LIMITS                the head's top rates (degrees a second) and
//                         accelerations (degrees a second, each second)
//   INDOORS               the same, quicker, for a camera close to the action indoors
//   HANDHELD              the same, in his hands, quicker still: he swings it
//   lens(camera) -> { position, aim, fovDegrees }   for crew/projection.mjs, from where it stands,
//                         shaken as it is
//   setUp(position, at, fov, limits?, aspect?) -> camera   a tripod standing at `position`, at rest,
//                         aimed at the point `at`; its head's own `limits` (as LIMITS), if it is to be
//                         quicker; its frame's own `aspect`, if not ASPECT
//   bearing(camera, [x, z]) -> heading (radians) of a ground point from the camera
//   below(camera, [x, z], y = 0) -> radians below the horizon of a point y metres up
//   halfHeight(fov, aspect?) -> radians, half the frame's height at fov (degrees across)
//   step(camera, want)    one frame: moves by its rates, then eases them
//                         toward want { yaw, tilt, fov } (or holds them, if
//                         want is null); want's `aspect`, if given, is the
//                         frame's from now on, at once (the editor's split
//                         screen: a new shape of frame, not a move of the head); in his
//                         hands, want's position (where he has carried it), shake and
//                         limits are its own from now on, at once

import { DT } from "../world/clock.mjs";
import { easedRate } from "../pace/eased_axis.mjs";
import { aim, pointAlong } from "../look/aim.mjs";
import { headingTo } from "../world/ground.mjs";

export const ASPECT = 9 / 16;
export const aspectOf = (cam) => cam.aspect ?? ASPECT;
export const pane = (cam) => [1600, 1600 * aspectOf(cam)];
// The head's limits: degrees a second, and degrees a second each second
// (the fov's in degrees of field of view).
export const LIMITS = { yawRate: 5, yawAccel: 4, tiltRate: 3, tiltAccel: 2.5, fovRate: 11, fovAccel: 9 };
// Indoors, close to the action, the operator works the head quicker than across the street
// (degrees a second, and a second each second): every indoor scene's set-up.
export const INDOORS = { yawRate: 18, yawAccel: 24, tiltRate: 10, tiltAccel: 14, fovRate: 14, fovAccel: 14 };
// In his hands, walking after the action, he swings it as quickly as he turns his head.
export const HANDHELD = { yawRate: 150, yawAccel: 400, tiltRate: 60, tiltAccel: 200, fovRate: 30, fovAccel: 60 };
const RAD = Math.PI / 180;

// The camera as the lens sees it: { position, aim, fovDegrees }.
export function lens(cam) {
  const s = cam.shake, position = s ? [cam.position[0], cam.position[1] + s.y, cam.position[2]] : cam.position;
  return { position, aim: pointAlong(position, { heading: cam.yaw + (s?.yaw ?? 0), pitch: cam.tilt + (s?.tilt ?? 0) }), fovDegrees: cam.fov };
}

// A tripod set up for a scene: standing at `position`, at rest, aimed at
// the point `at` with a lens `fov` degrees across.
export function setUp(position, at, fov, limits, aspect) {
  const a = aim(position, at);
  return { yaw: a.heading, tilt: a.pitch, fov, yawRate: 0, tiltRate: 0, fovRate: 0, position: [...position], ...(limits ? { limits } : {}), ...(aspect ? { aspect } : {}) };
}

// The bearing (radians) of a point on the ground from the camera, and how
// far below the horizon it is seen (a point `y` up from the ground there).
export const bearing = (cam, [x, z]) => headingTo([cam.position[0], cam.position[2]], [x, z]);
export const below = (cam, [x, z], y = 0) => Math.atan2(cam.position[1] - y, Math.hypot(x - cam.position[0], z - cam.position[2]));
// Half the frame's height, as an angle, at a field of view (degrees across).
export const halfHeight = (fov, aspect = ASPECT) => Math.atan(Math.tan((fov * RAD) / 2) * aspect);

// One frame: the camera moves by its rates, then the rates turn toward
// what would reach the targets { yaw, tilt, fov } smoothly, within the
// limits: three eased axes (pace/eased_axis.mjs).
export function step(cam, want) {
  if (want?.aspect) cam.aspect = want.aspect;
  if (want?.limits) cam.limits = want.limits;
  if (want?.position) cam.position = [...want.position];
  if (want?.shake) cam.shake = want.shake;
  cam.yaw += cam.yawRate * DT;
  cam.tilt += cam.tiltRate * DT;
  cam.fov += cam.fovRate * DT;
  if (!want) return;
  const L = cam.limits ?? LIMITS;
  cam.yawRate = easedRate(cam.yawRate, want.yaw - cam.yaw, L.yawRate * RAD, L.yawAccel * RAD);
  cam.tiltRate = easedRate(cam.tiltRate, want.tilt - cam.tilt, L.tiltRate * RAD, L.tiltAccel * RAD);
  cam.fovRate = easedRate(cam.fovRate, want.fov - cam.fov, L.fovRate, L.fovAccel);
}
