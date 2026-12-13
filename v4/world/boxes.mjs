// Boxes in the world, turned any way: the convex shapes the drawing orders
// by (draw/cover_order.mjs) and, in time, the sim keeps solid
// (docs/depth-order.md). A box is { c, u, h }: its centre [x, y, z], its
// three axes (unit vectors, at right angles), and its half sizes along
// them. Metres.
//
//   box(c, u, h) -> box
//   boxAround(points, u, pad = 0) -> box   the smallest box with axes `u`
//                                          holding every point, `pad` more each way
//   corners(b) -> [[x, y, z] x 8]
//   apart(a, b) -> { axis, aMax, bMin } or null   a plane between them: along
//     `axis` (a unit vector, from a toward b), a lies at or below aMax and b
//     at or above bMin; null if the boxes overlap by more than CONTACT
//   CONTACT   things resting on or against each other touch: a gap down to
//     -1 cm counts as apart (the sim places a resting thing on its support
//     to about that)

export const CONTACT = 0.01;
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const scale = (p, k) => p.map((v) => v * k);

export const box = (c, u, h) => ({ c, u, h });

export function boxAround(points, u, pad = 0) {
  const lo = [0, 1, 2].map((i) => Math.min(...points.map((p) => dot(p, u[i])))), hi = [0, 1, 2].map((i) => Math.max(...points.map((p) => dot(p, u[i]))));
  const mid = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2);
  return { c: [0, 1, 2].map((j) => u[0][j] * mid[0] + u[1][j] * mid[1] + u[2][j] * mid[2]), u, h: [0, 1, 2].map((i) => (hi[i] - lo[i]) / 2 + pad) };
}

export function corners(b) {
  const out = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) out.push([0, 1, 2].map((n) => b.c[n] + b.u[0][n] * b.h[0] * i + b.u[1][n] * b.h[1] * j + b.u[2][n] * b.h[2] * k));
  return out;
}

// How far a box reaches along a unit axis from its centre.
const radius = (b, axis) => b.h[0] * Math.abs(dot(b.u[0], axis)) + b.h[1] * Math.abs(dot(b.u[1], axis)) + b.h[2] * Math.abs(dot(b.u[2], axis));

// Two boxes are apart exactly when one of fifteen axes shows a gap between
// them: either box's three axes, or the cross of one of each (the
// separating axis theorem). The widest gap's axis is returned.
export function apart(a, b) {
  const axes = [...a.u, ...b.u];
  for (const p of a.u) for (const q of b.u) { const n = cross(p, q), l = Math.hypot(...n); if (l > 1e-9) axes.push(scale(n, 1 / l)); }
  let best = null;
  for (const n of axes) {
    const d = dot(b.c, n) - dot(a.c, n), axis = d >= 0 ? n : scale(n, -1);
    const aMax = dot(a.c, axis) + radius(a, axis), bMin = dot(b.c, axis) - radius(b, axis);
    if (bMin - aMax > -CONTACT && (!best || bMin - aMax > best.bMin - best.aMax)) best = { axis, aMax, bMin };
  }
  return best;
}
