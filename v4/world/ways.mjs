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
// no way by one or two points is clear, the shortest by any number of them
// (a search through the points round the obstacles); if none, by a search
// across the floor (a grid, CELL apart, its way then pulled straight where
// it is clear: a crowded room); and if none is, the way is straight to q.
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
  return best ?? viaMany(p, q, vias, obstacles) ?? acrossTheFloor(p, q, obstacles) ?? [q];
}

const CELL = 0.15;
// The way from p to q over a grid of points CELL apart round them (2 m past
// either), each step to a clear neighbour (eight ways round), the shortest
// (Dijkstra's search), then pulled straight: from each point, on to the
// furthest point ahead it can reach clear. Null if none.
function acrossTheFloor(p, q, obstacles) {
  const x0 = Math.min(p[0], q[0]) - 2, z0 = Math.min(p[1], q[1]) - 2, nx = Math.ceil((Math.abs(p[0] - q[0]) + 4) / CELL) + 1, nz = Math.ceil((Math.abs(p[1] - q[1]) + 4) / CELL) + 1;
  const at = (i, j) => [x0 + i * CELL, z0 + j * CELL], key = (i, j) => i * nz + j;
  const near = (v) => [Math.round((v[0] - x0) / CELL), Math.round((v[1] - z0) / CELL)];
  const [si, sj] = near(p), [ti, tj] = near(q), far = new Map([[key(si, sj), 0]]), from = new Map(), open = [[0, si, sj]], done = new Set();
  while (open.length) {
    let b = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[b][0]) b = k;
    const [d, i, j] = open.splice(b, 1)[0], k0 = key(i, j);
    if (done.has(k0)) continue;
    done.add(k0);
    if (i === ti && j === tj) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = i + di, c = j + dj;
      if (a < 0 || c < 0 || a >= nx || c >= nz || done.has(key(a, c))) continue;
      const v = at(a, c), goal = a === ti && c === tj;
      if (!goal && !isClear(v, obstacles)) continue;
      const nd = d + CELL * Math.hypot(di, dj);
      if (nd < (far.get(key(a, c)) ?? Infinity)) { far.set(key(a, c), nd); from.set(key(a, c), k0); open.push([nd, a, c]); }
    }
  }
  if (!done.has(key(ti, tj))) return null;
  const cells = [];
  for (let k = key(ti, tj); k !== undefined; k = from.get(k)) cells.unshift(at(Math.floor(k / nz), k % nz));
  cells[0] = p; cells[cells.length - 1] = q;
  // Pulled straight.
  const out = [];
  for (let i = 0; i < cells.length - 1; ) {
    let j = cells.length - 1;
    while (j > i + 1 && !clearWay(cells[i], cells[j], obstacles)) j--;
    out.push(cells[j]); i = j;
  }
  return out;
}

// The shortest way from p to q through any number of the points `vias`, each
// leg clear (Dijkstra's search); null if there is none.
function viaMany(p, q, vias, obstacles) {
  const nodes = [p, ...vias, q], n = nodes.length, far = new Array(n).fill(Infinity), from = new Array(n).fill(-1), done = new Array(n).fill(false);
  far[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < n; k++) if (!done[k] && far[k] < Infinity && (i < 0 || far[k] < far[i])) i = k;
    if (i < 0) return null;
    if (i === n - 1) break;
    done[i] = true;
    for (let k = 1; k < n; k++) if (!done[k] && clearWay(nodes[i], nodes[k], obstacles)) {
      const d = far[i] + dist(nodes[i], nodes[k]);
      if (d < far[k]) { far[k] = d; from[k] = i; }
    }
  }
  const out = [];
  for (let k = n - 1; k > 0; k = from[k]) out.unshift(nodes[k]);
  return out;
}
