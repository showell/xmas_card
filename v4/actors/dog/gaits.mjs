// The dog's paces and his body's limits at each (world/body.mjs: accel and
// decel in m/s², yawRate in radians a second, yawAccel in radians a second
// squared).
//
//   TROTTING, DARTING, TURNING   { accel, decel, yawRate, yawAccel }
//   RUN, TROT                    top speeds, m/s
//   CORNER, LEAD                 how he takes a corner darting

// Trotting: he speeds up and turns smoothly, no snapping round.
export const TROTTING = { accel: 2.2, decel: 3, yawRate: 3.0, yawAccel: 8 };
// Darting out of the door, off the mark like a shot.
export const DARTING = { accel: 8, decel: 5, yawRate: 4.0, yawAccel: 30 };
// Turning on the spot on his feet, unhurried (turns_on_feet.mjs).
export const TURNING = { accel: 2.2, decel: 3, yawRate: 1.6, yawAccel: 6 };

// His top speeds (m/s): the dart, and the trot (Steve 12-20: "trot about 30% faster").
export const RUN = 4.0, TROT = 1.25;
// Darting, he takes a corner turned a radian at CORNER m/s (sharper, slower;
// he is quick and supple),
// and leans into it LEAD seconds before he reaches it, like a runner.
export const CORNER = 2.0, LEAD = 0.15;
