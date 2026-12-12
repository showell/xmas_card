// The house and its lot as the world uses them: where a body can be, the
// paths between named spots, and the walls a step may not cross. Every
// number comes from plan.mjs; nothing here moves.

import { PLAN } from "./plan.mjs";

export { PLAN };
export const ROOMS = PLAN.rooms;
export const OUTDOORS = new Set(["street", "driveway", "lawn"]);
export const HOUSE = PLAN.house;
export const SPOTS = PLAN.spots;
export const SILL = PLAN.sill;
export const FRONT_DOOR = { hinge: PLAN.door.hinge, width: PLAN.door.width, height: PLAN.door.height, stopRadians: PLAN.door.stopRadians };

// The room a point is in; anywhere off the lot is the street.
export function roomAt([x, z]) {
  for (const [name, r] of Object.entries(ROOMS)) if (name !== "street" && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return name;
  return "street";
}
export const isOutdoors = (p) => OUTDOORS.has(roomAt(p));

// The path between two spots: the spots along it, by breadth-first search.
export function path(from, to) {
  if (!SPOTS[from] || !SPOTS[to]) throw new Error(`[house] no spot "${!SPOTS[from] ? from : to}"`);
  const prev = new Map([[from, null]]), queue = [from];
  while (queue.length) {
    const s = queue.shift();
    if (s === to) break;
    for (const [a, b] of PLAN.edges) for (const [p, q] of [[a, b], [b, a]]) if (p === s && !prev.has(q)) { prev.set(q, s); queue.push(q); }
  }
  if (!prev.has(to)) throw new Error(`[house] no path from "${from}" to "${to}"`);
  const out = [];
  for (let s = to; s !== null; s = prev.get(s)) out.unshift(SPOTS[s]);
  return out;
}

// The front door's free edge, at an angle.
export function doorEdge(angle) {
  const [hx, hz] = FRONT_DOOR.hinge;
  return [hx + Math.cos(angle) * FRONT_DOOR.width, hz + Math.sin(angle) * FRONT_DOOR.width];
}

// Is the straight step from p to q through a wall? A step crosses a wall
// only at a gap; the front doorway is a gap only while the door is open
// far enough to pass.
export function crossesWall(p, q, doorAngle) {
  for (const w of PLAN.walls) {
    const gaps = w.door && doorAngle > 1.2 ? [...w.gaps, w.door] : w.gaps;
    const along = w.z !== undefined;
    const [pc, qc, at] = along ? [p[1], q[1], w.z] : [p[0], q[0], w.x];
    if ((pc - at) * (qc - at) >= 0) continue;
    const k = (at - pc) / (qc - pc), s = along ? p[0] + k * (q[0] - p[0]) : p[1] + k * (q[1] - p[1]);
    if (s < w.a || s > w.b) continue;
    if (!gaps.some(([a, b]) => s > a && s < b)) return true;
  }
  return false;
}
