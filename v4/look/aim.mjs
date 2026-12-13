// Aiming a head (or an eye, or a lens) at something. Every looker in the
// card turns two ways: across (yaw), given as a heading (radians, 0 north,
// +pi/2 east), and up and down (tilt), given as a pitch (radians, up
// positive). An aim is { heading, pitch }. Points are [x, y, z] in metres.
//
//   aim(from, to) -> { heading, pitch }
//   pointAlong(from, aim) -> [x, y, z]   a metre along the aim
//   steepness(rise, run) -> a pitch, radians

// The aim from a pivot at a point, both [x, y, z].
export function aim(from, to) {
  return { heading: Math.atan2(to[0] - from[0], to[2] - from[2]), pitch: Math.atan2(to[1] - from[1], Math.hypot(to[0] - from[0], to[2] - from[2])) };
}

// The point a metre along an aim from a pivot: the inverse of `aim` (a
// lens's aim point).
export function pointAlong(from, { heading, pitch }) {
  const c = Math.cos(pitch);
  return [from[0] + Math.sin(heading) * c, from[1] + Math.sin(pitch), from[2] + Math.cos(heading) * c];
}

// How steeply one looks between two heights `rise` apart, `run` away along
// the ground. Nearer than half a metre counts as half a metre: the head
// tips no further for something right underfoot.
export const steepness = (rise, run) => Math.atan2(rise, Math.max(0.5, run));
