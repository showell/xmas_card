// Finding a way on the ground round obstacles: straight if it is clear,
// else by one or two points round the obstacles' corners and ends, the
// shortest that is clear. Any actor may use it.
//
// An obstacle is one of
//   { box: { c: [x, z], ax: [ux, uz], hl, hw }, clear }   a rectangle: centre, long axis, half length and width
//   { segment: { a: [x, z], b: [x, z] }, clear }           a long thin thing (a tree on its side)
//   { circle: { c: [x, z], r }, clear }                    a body
// each to be kept `clear` metres from. Points are [x, z] in metres.
//
//   clearance(p, o) -> metres outside o's keep-clear zone (negative inside)
//   isClear(p, obstacles) -> boolean
//   clearWay(p, q, obstacles) -> boolean
//   findWay(p, q, obstacles) -> [[x, z], ..., q]   the points to walk through

import { dist } from "./ground.mjs";
import { fromSegment } from "./segments.mjs";

// How far a point is outside an obstacle's keep-clear zone (negative inside).
export function clearance(p, o) {
  if (o.circle) return dist(p, o.circle.c) - o.circle.r - o.clear;
  if (o.segment) return fromSegment(p, o.segment.a, o.segment.b) - o.clear;
  const { c, ax, hl, hw } = o.box, dx = p[0] - c[0], dz = p[1] - c[1];
  const along = Math.abs(dx * ax[0] + dz * ax[1]) - hl, across = Math.abs(dx * ax[1] - dz * ax[0]) - hw;
  return Math.hypot(Math.max(along, 0), Math.max(across, 0)) + Math.min(Math.max(along, across), 0) - o.clear;
}

export const isClear = (p, obstacles) => obstacles.every((o) => clearance(p, o) >= 0);

// Is the straight way p..q clear of every obstacle (sampled every 10 cm)?
export function clearWay(p, q, obstacles) {
  const n = Math.max(2, Math.ceil(dist(p, q) / 0.1));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    if (!isClear([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], obstacles)) return false;
  }
  return true;
}

// Points to go round an obstacle by: past its corners (a box), past its
// ends and beside them (a segment), or round it (a circle), each 0.3 m
// beyond its keep-clear zone.
function roundPoints(o) {
  const m = o.clear + 0.3;
  if (o.circle) {
    const { c, r } = o.circle, R = r + m, out = [];
    for (let k = 0; k < 8; k++) out.push([c[0] + R * Math.cos((k * Math.PI) / 4), c[1] + R * Math.sin((k * Math.PI) / 4)]);
    return out;
  }
  if (o.segment) {
    const { a, b } = o.segment, len = dist(a, b) || 1, u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-u[1], u[0]], out = [];
    for (const [e, s] of [[a, -1], [b, 1]]) for (const side of [-1, 0, 1]) out.push([e[0] + s * u[0] * m + side * n[0] * m, e[1] + s * u[1] * m + side * n[1] * m]);
    return out;
  }
  const { c, ax, hl, hw } = o.box, n = [ax[1], -ax[0]], out = [];
  for (const s of [-1, 1]) for (const t of [-1, 1]) out.push([c[0] + ax[0] * s * (hl + m) + n[0] * t * (hw + m), c[1] + ax[1] * s * (hl + m) + n[1] * t * (hw + m)]);
  return out;
}

const length = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);

// The nearest clear point to p (when something has come into p's room).
function escape(p, obstacles) {
  for (let r = 0.1; r <= 3; r += 0.1) for (let k = 0; k < 24; k++) {
    const v = [p[0] + r * Math.cos((k * Math.PI) / 12), p[1] + r * Math.sin((k * Math.PI) / 12)];
    if (isClear(v, obstacles)) return v;
  }
  return null;
}

// The way from p to q: the points to walk through, ending at q. If p is
// inside a keep-clear zone (the tree has swung toward him), the way starts
// by getting out of it, to the nearest clear point (searched to 3 m). If
// no way by one or two points is clear, the way is straight to q.
export function findWay(p, q, obstacles) {
  if (!isClear(p, obstacles)) {
    const e = escape(p, obstacles);
    if (e) return [e, ...findWay(e, q, obstacles)];
  }
  const clearBetween = (a, b) => clearWay(a, b, obstacles);
  if (clearBetween(p, q)) return [q];
  const vias = obstacles.flatMap(roundPoints).filter((v) => isClear(v, obstacles));
  let best = null;
  const consider = (pts) => { if (!best || length([p, ...pts]) < length([p, ...best])) best = pts; };
  for (const v of vias) if (clearBetween(p, v) && clearWay(v, q, obstacles)) consider([v, q]);
  if (best) return best;
  for (const v of vias) if (clearBetween(p, v)) for (const w of vias) if (w !== v && clearWay(v, w, obstacles) && clearWay(w, q, obstacles)) consider([v, w, q]);
  return best ?? [q];
}
