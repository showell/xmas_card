// The lot as the world uses it: which room a point is in, the walks between
// named spots, and the walls a step may not cross. Every number comes from
// the plan (plan.mjs); nothing here moves but the front door, whose angle
// is given. Points are [x, z] in metres.
//
//   ROOMS      name -> box { x0, x1, z0, z1 }, outside first, then the house's
//   OUTDOORS   the names of the rooms that are outside
//   SPOTS      name -> [x, z], the story's named places
//   roomAt(p) -> a room's name
//   isOutdoors(p) -> boolean
//   walkBetween(from, to) -> [[x, z], ...]   spot names in; the walk's spots out, both ends included
//   spotsBetween(from, to) -> [name, ...]    the same walk, by name (the spots
//                                            round the truck move with it: truck.mjs spots)
//   crossesWall(p, q, doorAngle) -> boolean   doorAngle in radians, 0 shut

import { PLAN } from "./plan.mjs";
import { segmentsCross } from "./segments.mjs";
import { doorEdge } from "../house/door_opening.mjs";

export const ROOMS = PLAN.rooms;
export const OUTDOORS = new Set(["street", "driveway", "lawn"]);
export const SPOTS = PLAN.spots;

// The room a point is in; anywhere off the lot is the street.
export function roomAt([x, z]) {
  for (const [name, r] of Object.entries(ROOMS)) if (name !== "street" && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return name;
  return "street";
}
export const isOutdoors = (p) => OUTDOORS.has(roomAt(p));

// The walk between two spots along the plan's walks (`PLAN.edges`): the
// spots along it, by breadth-first search, so the fewest walks, not the
// fewest metres. It throws for an unknown spot or no path.
export const walkBetween = (from, to) => spotsBetween(from, to).map((s) => SPOTS[s]);
// The same walk, as the spots' names.
export function spotsBetween(from, to) {
  if (!SPOTS[from] || !SPOTS[to]) throw new Error(`[places] no spot "${!SPOTS[from] ? from : to}"`);
  const prev = new Map([[from, null]]), queue = [from];
  while (queue.length) {
    const s = queue.shift();
    if (s === to) break;
    for (const [a, b] of PLAN.edges) for (const [p, q] of [[a, b], [b, a]]) if (p === s && !prev.has(q)) { prev.set(q, s); queue.push(q); }
  }
  if (!prev.has(to)) throw new Error(`[places] no path from "${from}" to "${to}"`);
  const out = [];
  for (let s = to; s !== null; s = prev.get(s)) out.unshift(s);
  return out;
}

// Is the straight step from p to q through a wall? A step crosses a wall
// only at a gap; the front doorway is a gap while the door is open, and the
// door's panel itself, swung in, is a wall.
export function crossesWall(p, q, doorAngle) {
  if (doorAngle > 0 && crossesPanel(p, q, doorAngle)) return true;
  for (const w of PLAN.walls) {
    const gaps = w.door && doorAngle > 0 ? [...w.gaps, w.door] : w.gaps;
    const along = w.z !== undefined;
    const [pc, qc, at] = along ? [p[1], q[1], w.z] : [p[0], q[0], w.x];
    if ((pc - at) * (qc - at) >= 0) continue;
    const k = (at - pc) / (qc - pc), s = along ? p[0] + k * (q[0] - p[0]) : p[1] + k * (q[1] - p[1]);
    if (s < w.a || s > w.b) continue;
    if (!gaps.some(([a, b]) => s > a && s < b)) return true;
  }
  return false;
}
// Does the step from p to q cross the front door's panel, hinge to free edge?
function crossesPanel(p, q, angle) {
  return segmentsCross(p, q, PLAN.door.hinge, doorEdge(angle));
}
