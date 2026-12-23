// A way across a crowded floor: from p to q over a grid of points, each
// step to a clear neighbour, the shortest; then pulled straight. For when
// no way round the obstacles' corners is clear.
//
//   acrossTheFloor(p, q, obstacles) -> [[x, z], ..., q] or null
//   CELL   the grid's spacing, metres

import { isClear, clearWay } from "./obstacles.mjs";

export const CELL = 0.15;
// The way from p to q over a grid of points CELL apart round them (2 m past
// either), each step to a clear neighbour (eight ways round), the shortest
// (Dijkstra's search), then pulled straight: from each point, on to the
// furthest point ahead it can reach clear. Null if none.
export function acrossTheFloor(p, q, obstacles) {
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
