// The operator's frame, tall enough (frames.mjs): between the left and
// right edges he has chosen, he tilts to keep the actors' feet (the
// husband's, and the dog's when he is outside) a fifth of the way up from
// the bottom of the frame (FEET: 0.6 of the way down from the middle), and
// tall enough for the husband head to foot, his head no nearer the top than
// a twentieth of the frame: first the feet go lower (down to LOWEST_FEET,
// under a tenth of the way up); only if that isn't room enough does the
// frame widen, to the left, so the right edge stays on its mark.
//
//   fitsHeight(world, left, right) -> { yaw, tilt (radians), fov (degrees) }
//     left, right: the frame's edges, headings from the camera (radians)

import { ASPECT, below, halfHeight } from "../tripod.mjs";
import { HEIGHT } from "../../actors/husband/size.mjs";
import { isOutdoors } from "../../world/places.mjs";

const RAD = Math.PI / 180;
const FEET = 0.6, LOWEST_FEET = 0.85;

export function fitsHeight(world, left, right) {
  const a = world.actors, h = a.husband, cam = world.camera, feet = [[h.x, h.z]];
  if (isOutdoors([a.dog.x, a.dog.z])) feet.push([a.dog.x, a.dog.z]);
  const lowest = Math.max(...feet.map((p) => below(cam, p)));
  const head = below(cam, [h.x, h.z], HEIGHT), span = lowest - head;
  let hh = halfHeight((right - left) / RAD);
  const feetAt = Math.max(FEET, Math.min(LOWEST_FEET, span / hh - 0.9));
  if (span / hh - 0.9 > LOWEST_FEET) { hh = span / (LOWEST_FEET + 0.9); left = right - 2 * Math.atan(Math.tan(hh) / ASPECT); }
  const fovDeg = (right - left) / RAD;
  return { yaw: (left + right) / 2, tilt: -(lowest - feetAt * halfHeight(fovDeg)), fov: fovDeg };
}
