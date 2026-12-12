// The house and its lot: where a body can be. Fixed for the whole movie;
// nothing here moves. Metres, x east, z north, y up (v3's floor plan,
// cribbed). The house owns the walls, the front door's hinge, the sill, and
// the paths between named spots; an actor asks it for a path and walks it
// at its own gait.

export const ROOMS = {
  street: { x0: -20, x1: 25, z0: -4, z1: 5.6 },
  driveway: { x0: 0.5, x1: 3.6, z0: 5.6, z1: 16 },
  lawn: { x0: 3.6, x1: 21.5, z0: 5.6, z1: 16 },
  hall: { x0: 11.6, x1: 13.6, z0: 16, z1: 26 },
  "living room": { x0: 13.6, x1: 20, z0: 16, z1: 26 },
  kitchen: { x0: 6, x1: 11.6, z0: 20.5, z1: 26 },
};
export const OUTDOORS = new Set(["street", "driveway", "lawn"]);
export const HOUSE = { x0: 6, x1: 20, z0: 16, z1: 26 };

// Openings in the inside walls and the front wall: [wall, at, from, to].
export const OPENINGS = [
  { name: "front doorway", z: 16, a: 12.1, b: 13.1 },
  { name: "arch", x: 13.6, a: 16.6, b: 19.0 },
  { name: "kitchen doorway", x: 11.6, a: 22.6, b: 23.6 },
];

// The front door: hinged on its west jamb, it swings into the hall. Its
// angle is 0 shut and up to its stop, 95 degrees open.
export const FRONT_DOOR = { hinge: [12.1, 16.0], width: 1.0, stopRadians: (95 * Math.PI) / 180, height: 2.1 };

export const SILL = { x0: 14.0, x1: 15.4, z0: 16.0, z1: 16.45, y: 0.9 };

export function roomAt([x, z]) {
  for (const [name, r] of Object.entries(ROOMS)) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return name;
  return "street";
}
export const isOutdoors = (p) => OUTDOORS.has(roomAt(p));

// The spots the paths join. Outside, the lot is open but for the parked
// truck, which the paths go round (it is parked before anyone walks).
export const SPOTS = {
  // The truck parked nose north in the driveway; its driver's seat.
  seat: [2.15, 13.4],
  "cab door": [1.25, 13.4],
  "truck west rear": [1.25, 9.35],
  "truck rear": [2.6, 9.25],
  tailgate: [2.6, 9.95],
  halfway: [7.9, 12.4],
  // Inside.
  "by the oven": [8.4, 24.3],
  "kitchen doorway, kitchen side": [11.1, 23.1],
  "kitchen doorway, hall side": [12.2, 23.1],
  "hall north": [12.6, 21.6],
  "hall south": [12.75, 18.2],
  "beside the front door": [13.25, 16.7],
  "the door's edge, open": [12.55, 17.35],
  "dog's bed": [13.1, 19.2],
  "dog waits": [12.75, 17.45],
  "inside the doorway": [12.6, 16.35],
  doorstep: [12.6, 15.3],
  "sill": [14.7, 16.25],
};

const EDGES = [
  ["seat", "cab door"], ["cab door", "truck west rear"], ["truck west rear", "truck rear"], ["truck rear", "tailgate"],
  ["by the oven", "kitchen doorway, kitchen side"], ["kitchen doorway, kitchen side", "kitchen doorway, hall side"],
  ["kitchen doorway, hall side", "hall north"], ["hall north", "hall south"], ["hall south", "beside the front door"],
  ["hall south", "the door's edge, open"], ["beside the front door", "the door's edge, open"],
  ["dog's bed", "hall south"], ["dog's bed", "dog waits"], ["hall south", "dog waits"],
  ["dog waits", "inside the doorway"], ["inside the doorway", "doorstep"],
];

// The path between two spots: the spots along it, by breadth-first search.
export function path(from, to) {
  if (!SPOTS[from] || !SPOTS[to]) throw new Error(`[house] no spot "${!SPOTS[from] ? from : to}"`);
  const prev = new Map([[from, null]]), queue = [from];
  while (queue.length) {
    const s = queue.shift();
    if (s === to) break;
    for (const [a, b] of EDGES) for (const [p, q] of [[a, b], [b, a]]) if (p === s && !prev.has(q)) { prev.set(q, s); queue.push(q); }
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

// Is the straight step from p to q through a wall? The house's walls are
// its outline and the inside walls; a step crosses one only at an opening
// (the front doorway only while the door is open far enough).
export function crossesWall(p, q, doorAngle) {
  const walls = [
    { z: HOUSE.z0, a: HOUSE.x0, b: HOUSE.x1, gaps: doorAngle > 1.2 ? [[12.1, 13.1]] : [] },
    { z: HOUSE.z1, a: HOUSE.x0, b: HOUSE.x1, gaps: [] },
    { x: HOUSE.x0, a: HOUSE.z0, b: HOUSE.z1, gaps: [] },
    { x: HOUSE.x1, a: HOUSE.z0, b: HOUSE.z1, gaps: [] },
    { x: 11.6, a: 16, b: 26, gaps: [[22.6, 23.6]] },
    { x: 13.6, a: 16, b: 26, gaps: [[16.6, 19.0]] },
    { z: 20.5, a: 6, b: 11.6, gaps: [] },
  ];
  for (const w of walls) {
    if (w.z !== undefined) {
      if ((p[1] - w.z) * (q[1] - w.z) >= 0) continue;
      const k = (w.z - p[1]) / (q[1] - p[1]), x = p[0] + k * (q[0] - p[0]);
      if (x < w.a || x > w.b) continue;
      if (!w.gaps.some(([a, b]) => x > a && x < b)) return true;
    } else {
      if ((p[0] - w.x) * (q[0] - w.x) >= 0) continue;
      const k = (w.x - p[0]) / (q[0] - p[0]), z = p[1] + k * (q[1] - p[1]);
      if (z < w.a || z > w.b) continue;
      if (!w.gaps.some(([a, b]) => z > a && z < b)) return true;
    }
  }
  return false;
}
