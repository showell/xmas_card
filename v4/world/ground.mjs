// Points and headings on the ground, [x, z] in metres. Headings are
// radians with the direction [sin h, cos h]: 0 is north, +pi/2 east.
//
//   dirOf(h) -> [x, z]            the unit direction of heading h
//   headingTo(from, to) -> h      the heading from one point to another
//   wrap(a) -> a in -pi .. pi
//   between(a, b, e) -> [x, z]
//   dist(p, q) -> metres
//   headingOf(v) -> h              the heading of a direction [x, z]
//   turnTo(a, b) -> b, as the shorter way round from heading a (a + less than pi either way)
//   rightOf(h) -> [x, z]           the unit direction to the right of heading h
//   legsOf(way) -> { legs, total } each leg's length of a way of points [x, z], and their sum

export const dirOf = (h) => [Math.sin(h), Math.cos(h)];
export const headingTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
// An angle brought into -pi .. pi.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// The point `e` of the way from a to b.
export const between = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const headingOf = (v) => Math.atan2(v[0], v[1]);
export const turnTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const rightOf = (h) => [Math.cos(h), -Math.sin(h)];
export function legsOf(way) {
  const legs = way.slice(1).map((p, i) => dist(p, way[i]));
  return { legs, total: legs.reduce((a, b) => a + b, 0) };
}
