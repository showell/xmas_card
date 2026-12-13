// Braking: the fastest a body can go and still slow to `arriving` (m/s,
// 0 to stop) within `distance`, braking at `decel` with a fifth held in
// reserve (so it never brakes at its limit). Walkers, the dog's corners and
// the camera's head all pace themselves by it. Units are any one length
// and seconds: m and m/s for a walker, radians and rad/s for a camera axis.
//
//   brakingSpeed(decel, distance, arriving = 0) -> speed
export const brakingSpeed = (decel, distance, arriving = 0) => Math.sqrt(arriving ** 2 + 2 * decel * 0.8 * distance);
