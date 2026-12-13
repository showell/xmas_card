// The dog's paces and his body's limits at each (world/body.mjs: accel,
// decel, yaw rate and how quickly that changes).

// Trotting: he speeds up and turns smoothly, no snapping round.
export const TROTTING = { accel: 2.2, decel: 3, yawRate: 3.0, yawAccel: 8 };
// Darting out of the door, off the mark like a shot.
export const DARTING = { accel: 8, decel: 5, yawRate: 4.0, yawAccel: 30 };
// Lying down, he shuffles round on his haunches to face his owner, very
// gradually; quicker (SHUFFLE) when his owner nears the end of his neck's reach.
export const LYING_GAIT = { accel: 2.2, decel: 3, yawRate: 0.3, yawAccel: 1.2 };
export const SHUFFLE = { accel: 2.2, decel: 3, yawRate: 1.0, yawAccel: 3 };

// His top speeds (m/s): the dart, and the trot.
export const RUN = 4.0, TROT = 0.96;
// Darting, he takes a corner turned a radian at CORNER m/s (sharper, slower),
// and leans into it LEAD seconds before he reaches it, like a runner.
export const CORNER = 1.2, LEAD = 0.15;
