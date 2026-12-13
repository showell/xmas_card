// Points and headings on the ground, [x, z] in metres. Headings are
// radians with the direction [sin h, cos h]: 0 is north, +pi/2 east.

export const dirOf = (h) => [Math.sin(h), Math.cos(h)];
export const headingTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
// An angle brought into -pi .. pi.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
