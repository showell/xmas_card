// A head turning toward an aim at a bounded rate: each frame its yaw and
// its tilt each move toward the aim's by at most `step` radians, the yaw
// the short way round. Aims are { heading, pitch } (aim.mjs), radians.
//
//   turnToward(from, to, step) -> the aim after one frame's turn
import { wrap } from "../world/ground.mjs";
import { clamp } from "../world/numbers.mjs";

export function turnToward(from, to, step) {
  const dh = wrap(to.heading - from.heading), dp = to.pitch - from.pitch;
  return { heading: wrap(from.heading + clamp(dh, -step, step)), pitch: from.pitch + clamp(dp, -step, step) };
}
