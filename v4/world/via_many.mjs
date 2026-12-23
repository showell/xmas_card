// The shortest way from p to q through any number of given points, each
// leg clear of the obstacles (obstacles.mjs): Dijkstra's search over the
// points. Null if there is none.
//
//   viaMany(p, q, vias, obstacles) -> [[x, z], ..., q] or null

import { dist } from "./ground.mjs";
import { clearWay } from "./obstacles.mjs";

export function viaMany(p, q, vias, obstacles) {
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
