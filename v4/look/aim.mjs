// Aiming a head (or an eye, or a lens) at something. Every looker in the
// card turns two ways: yaw, across (a heading: radians, 0 north, +pi/2
// east), and tilt, up and down (a pitch: radians, up positive).

// The aim from a pivot at a point, both [x, y, z]: { heading, pitch }.
export function aim(from, to) {
  return { heading: Math.atan2(to[0] - from[0], to[2] - from[2]), pitch: Math.atan2(to[1] - from[1], Math.hypot(to[0] - from[0], to[2] - from[2])) };
}

// How steeply one looks between two heights `rise` apart, `run` away along
// the ground. Nearer than half a metre counts as half a metre: the head
// tips no further for something right underfoot.
export const steepness = (rise, run) => Math.atan2(rise, Math.max(0.5, run));
