// Solids in the world: the convex shapes the drawing orders by
// (draw/cover_order.mjs) and the sim keeps apart (world/sim.mjs), as
// docs/depth-order.md sets out. Each is a six-faced solid, a box turned any
// way or a tapered one (a frustum): { pts, normals, edges, c, r }, its
// eight corners, its faces' outward ways, its edges' ways, its middle, and
// how far its corners reach from its middle. Metres.
//
//   box(c, u, h) -> solid          centre c, axes u (three unit vectors at
//                                  right angles), half sizes h along them
//   boxAround(points, u, pad = 0) -> solid   the smallest box with axes u
//                                  holding every point, pad more each way
//   frustum(p, q, rp, rq, across, narrow = 1) -> solid   from p to q, square across, rp
//                                  half wide at p and rq at q, turned so one
//                                  side runs along `across`; `narrow` times as
//                                  wide the other way (a slab, not a square)
//   corners(s) -> its eight corners
//   moved(s, fn) -> s with each corner moved by fn ([x, y, z] -> [x, y, z])
//   apart(a, b, give = CONTACT) -> { axis, aMax, bMin } or null   a plane between them: along
//     `axis` (a unit vector, from a toward b), a lies at or below aMax and b
//     at or above bMin; null if they overlap by more than `give` (CONTACT,
//     or more where one gives: a netted bundle under an arm)
//   separations(a, b, give = CONTACT) -> [{ axis, aMax, bMin }]   every plane between
//     them among the candidates apart() tries (the line between their
//     middles, their faces' ways, the crosses of their edges); empty if they overlap
//   CONTACT   things resting on or against each other touch: a gap down to
//     -1 cm counts as apart (the sim places a resting thing on its support
//     to about that)

import { dot3, sub3 } from "./vectors.mjs";

export const CONTACT = 0.01;
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (p) => { const l = Math.hypot(p[0], p[1], p[2]); return l > 1e-12 ? [p[0] / l, p[1] / l, p[2] / l] : null; };

// The corners in this order: corner n has signs i, j, k = bits of n (-1 or 1).
const SIGNS = [];
for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) SIGNS.push([i, j, k]);
// Its faces (corner indices, any order) and edges (corner index pairs).
const FACES = [0, 1, 2].flatMap((axis) => [-1, 1].map((s) => SIGNS.map((g, n) => (g[axis] === s ? n : -1)).filter((n) => n >= 0)));
const EDGES = [];
for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if (SIGNS[a].filter((v, i) => v !== SIGNS[b][i]).length === 1) EDGES.push([a, b]);

// Ways, one of each: a way parallel to one kept already (either way round) shows the same planes.
const distinct = (ways) => ways.filter((w, i) => !ways.slice(0, i).some((v) => Math.hypot(...cross(v, w)) < 1e-9));

// A six-faced convex solid from its eight corners, in SIGNS order. Its normals and edges are its
// distinct ways (a box's twelve edges run three ways, its six faces face three), so the planes
// between two solids are tried once each.
function solid(pts) {
  const c = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / 8);
  const normals = FACES.map((f) => {
    const [a, b, d] = f, n = unit(cross(sub3(pts[b], pts[a]), sub3(pts[d], pts[a])));
    // Outward: away from the middle.
    return n && dot3(n, sub3(pts[a], c)) < 0 ? n.map((v) => -v) : n;
  }).filter(Boolean);
  const ways = distinct(normals);
  const edges = distinct(EDGES.map(([a, b]) => unit(sub3(pts[b], pts[a]))).filter(Boolean));
  return { pts, normals: ways, edges, c, r: Math.max(...pts.map((p) => Math.hypot(...sub3(p, c)))) };
}

export const box = (c, u, h) => solid(SIGNS.map(([i, j, k]) => [0, 1, 2].map((n) => c[n] + u[0][n] * h[0] * i + u[1][n] * h[1] * j + u[2][n] * h[2] * k)));

export function boxAround(points, u, pad = 0) {
  const lo = [0, 1, 2].map((i) => Math.min(...points.map((p) => dot3(p, u[i])))), hi = [0, 1, 2].map((i) => Math.max(...points.map((p) => dot3(p, u[i]))));
  const mid = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2);
  return box([0, 1, 2].map((j) => u[0][j] * mid[0] + u[1][j] * mid[1] + u[2][j] * mid[2]), u, [0, 1, 2].map((i) => (hi[i] - lo[i]) / 2 + pad));
}

export function frustum(p, q, rp, rq, across, narrow = 1) {
  const a = unit(sub3(q, p)), b = unit(cross(cross(a, across), a)) ?? unit(cross(a, [0, 1, 0])) ?? [1, 0, 0], d = cross(a, b).map((v) => v * narrow);
  // Signs i: the end (p or q); j, k: across it.
  return solid(SIGNS.map(([i, j, k]) => { const o = i < 0 ? p : q, r = i < 0 ? rp : rq; return [0, 1, 2].map((n) => o[n] + b[n] * r * j + d[n] * r * k); }));
}

export const corners = (s) => s.pts;
// The solid with each corner moved by `fn` (a rigid move keeps it the same shape), its name kept.
export const moved = (s, fn) => Object.assign(solid(s.pts.map(fn)), s.name ? { name: s.name } : {});

// How far a solid reaches along an axis: lowest, highest.
function lowest(s, axis) {
  let lo = Infinity;
  for (const p of s.pts) { const v = dot3(p, axis); if (v < lo) lo = v; }
  return lo;
}
function highest(s, axis) {
  let hi = -Infinity;
  for (const p of s.pts) { const v = dot3(p, axis); if (v > hi) hi = v; }
  return hi;
}

// Two convex solids are apart exactly when one of their faces' ways, or
// the cross of an edge of each, shows a gap between them (the separating
// axis theorem). The widest gap's axis is returned. Solids further apart
// than their reaches are apart along the line between their middles.
export function apart(a, b, give = CONTACT) {
  const between = sub3(b.c, a.c), d = Math.hypot(...between);
  if (d > a.r + b.r + give) { const axis = between.map((v) => v / d); return { axis, aMax: highest(a, axis), bMin: lowest(b, axis) }; }
  const axes = candidates(a, b);
  let best = null;
  for (const n of axes) {
    const axis = dot3(between, n) >= 0 ? n : [-n[0], -n[1], -n[2]], aMax = highest(a, axis), bMin = lowest(b, axis);
    if (bMin - aMax > -give && (!best || bMin - aMax > best.bMin - best.aMax)) best = { axis, aMax, bMin };
  }
  return best;
}

// The candidate axes between two solids: their faces' ways, then the
// crosses of an edge of each.
function candidates(a, b) {
  const axes = [...a.normals, ...b.normals];
  for (const p of a.edges) for (const q of b.edges) { const n = unit(cross(p, q)); if (n) axes.push(n); }
  return axes;
}

// (The axes in candidates' order, the line between the middles first; none built twice.)
export function separations(a, b, give = CONTACT) {
  const between = sub3(b.c, a.c), d = Math.hypot(between[0], between[1], between[2]), out = [];
  const tryAxis = (n) => {
    const axis = dot3(between, n) >= 0 ? n : [-n[0], -n[1], -n[2]], aMax = highest(a, axis), bMin = lowest(b, axis);
    if (bMin - aMax > -give) out.push({ axis, aMax, bMin });
  };
  if (d > 1e-12) tryAxis([between[0] / d, between[1] / d, between[2] / d]);
  for (const n of a.normals) tryAxis(n);
  for (const n of b.normals) tryAxis(n);
  for (const p of a.edges) for (const q of b.edges) { const n = unit(cross(p, q)); if (n) tryAxis(n); }
  return out;
}
