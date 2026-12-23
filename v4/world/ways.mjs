// Finding a way on the ground round obstacles (obstacles.mjs): straight if
// it is clear, else by one or two points round the obstacles' corners and
// ends, the shortest that is clear; else through any number of them
// (via_many.mjs); else across the floor (across_the_floor.mjs). Any actor
// may use it. Points are [x, z] in metres.
//
//   findWay(p, q, obstacles) -> [[x, z], ..., q]   the points to walk through

import { dist } from "./ground.mjs";
import { isClear, clearWay, roundPoints } from "./obstacles.mjs";
import { viaMany } from "./via_many.mjs";
import { acrossTheFloor } from "./across_the_floor.mjs";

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
