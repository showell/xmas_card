// The floor plan: the story's marks, the rooms and openings (from world.js's
// INSIDE), the walls and obstacles a path may not pass through, and paths
// (polylines on the floor, metres, x east, z north).
//
// The design calls this module `Map`; it is `FloorPlan` because a global
// `const Map` would shadow JavaScript's own Map for every script on the page,
// and world.js uses `new Map(...)`.
"use strict";

const FloorPlan = (() => {
  // The places laws work out (each scene's `computed`), with the plan's
  // expected places, for printing beside them only. Nothing reads these as
  // places; the solved ones are the only home.
  const expected = { "lawn spot": [8.6, 11.0], "flung": [12.6, 12.1] };

  // The story plan's marks (story-plan.md section 4), [x, z] in metres.
  const marks = {
    "cab": [2.0, 13.2],
    "tailgate": [3.1, 9.9],
    "path": [12.2, 13.6],
    "greet": [9.4, 11.8],
    "watch": [10.4, 12.6],
    "doorstep": [12.6, 15.3],
    "doorside": [13.9, 15.5],
    "bag tip": [12.6, 11.6],
    "bag base": [12.6, 13.6],
    "hall": [12.6, 16.8],
    "arch": [13.6, 17.8],
    "rug": [16.1, 23.2],
    "armchair": [14.25, 24.2],
    "side table": [13.95, 23.15],
    "stand": [18.4, 24.2],
    "under the tree": [17.5, 23.4],
    "box": [17.1, 21.8],
    "kitchen door": [11.6, 23.1],
    "fridge": [7.1, 21.4],
    "table": [7.5, 22.35],
    "at the oven": [8.3, 24.6],
    "oven side": [7.4, 24.4],
    "heave": [8.4, 24.5],
    "counter": [10.0, 24.8],
    // Added by lane 1 (lane1-notes.md): places the plan's events need and
    // its table doesn't name.
    "door east": [13.2, 16.5],      // the wife, inside, east of the door, before 1.3
    "truck corner": [1.9, 10.1],    // the truck's south-west corner, walked around
    "bag middle": [12.6, 12.6],     // the middle of the tree at `bag spot`, where he shoulders it
    "push spot": [12.6, 14.0],      // he holds the tip here; the base, 2 m ahead, meets the door line
    "charge spot": [12.6, 12.5],    // 1.5 m back from `push spot`, where the charge starts
    "cab door": [1.5, 13.2],        // outside the driver's door, where he steps down (1.4)
  };

  // Place boxes: floor areas that a place state means, finer than a room
  // ("in the cab" is inside the cab, not anywhere outdoors). Story.placeRegions
  // maps each place state to a room, "outdoors" or one of these. Their
  // edges are crossed like openings, so a path's place moves can be timed
  // at them. The cat's are lane 1's first guess; scene 3 tunes them.
  const placeBoxes = {
    "the cab": { x0: 1.8, x1: 2.6, z0: 12.6, z1: 13.8 },          // the driver's seat and door, round the `cab` mark
    "the armchair": { x0: 13.8, x1: 14.7, z0: 23.7, z1: 24.7 },   // its seat (world.js's armchair)
    "the tree": { x0: 17.7, x1: 19.1, z0: 23.5, z1: 24.9 },       // the tree skirt round the stand
  };

  const rooms = World.INSIDE.rooms.map((r) => ({ name: r.name, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 }));

  // Openings a path may pass through. `machine` names the door machine that
  // must be `open` when a path crosses it; an opening with no panel has none.
  const DOOR_MACHINES = { "front door": "front door" };
  const openings = World.INSIDE.openings.map((o) => ({
    name: o.name, x: o.x, z: o.z, a: o.a, b: o.b, machine: DOOR_MACHINES[o.name] || null,
  }));
  // Where an actor must stand to swing a door: the box (x0 to x1, z0 to z1,
  // edges included) from the step outside to just inside the hall.
  const reach = { "front door": { x0: 11.6, x1: 13.6, z0: 15.0, z1: 17.2 } };

  // The walls: each room's four sides, less the openings on them. A wall is
  // a line (`x` or `z` fixed) and a span `a` to `b` along it.
  const walls = [];
  for (const r of rooms) {
    const sides = [{ z: r.z0, a: r.x0, b: r.x1 }, { z: r.z1, a: r.x0, b: r.x1 }, { x: r.x0, a: r.z0, b: r.z1 }, { x: r.x1, a: r.z0, b: r.z1 }];
    for (const s of sides) {
      const holes = openings.filter((o) => (s.x != null ? o.x === s.x : o.z === s.z) && o.a < s.b && o.b > s.a).sort((p, q) => p.a - q.a);
      let a = s.a;
      for (const h of holes) {
        if (h.a > a) walls.push({ ...s, a, b: h.a, room: r.name });
        a = h.b;
      }
      if (a < s.b) walls.push({ ...s, a, b: s.b, room: r.name });
    }
  }

  // The parked truck's footprint: world.js keeps PARKED (3.1, 12.6) and the
  // truck's parts (x within 0.9 of its middle, z within 2.2) private, so the
  // numbers are copied here. The paths in scenes 1 and 2 all run after it
  // has parked.
  const TRUCK = { name: "the parked truck", x0: 2.2, x1: 4.0, z0: 10.4, z1: 14.8 };

  // Obstacles: the floor area of everything a path may not cross. The
  // furniture's boxes, world.js's outdoor boxes taller than a step, the
  // neighbours' houses (his own house is its rooms' walls), and the truck.
  const STEP_HEIGHT = 0.2;
  const obstacles = [];
  for (const f of World.INSIDE.furniture) for (const p of f.parts) obstacles.push({ name: `${f.name}: ${p.name}`, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 });
  for (const b of World.boxes) if (b.y1 > STEP_HEIGHT) obstacles.push({ name: b.name, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 });
  for (const h of World.houses) if (h.name !== "his house") obstacles.push({ name: h.name, x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1 });
  obstacles.push(TRUCK);

  // The room a floor point is in, or "outdoors".
  const roomAt = ([x, z]) => {
    const r = World.roomAt(x, z);
    return r ? r.name : "outdoors";
  };
  // The region a floor point is in: the first of `boxNames` (place boxes)
  // holding it, edges included, else its room.
  const regionAt = (p, boxNames = []) => {
    for (const n of boxNames) { const b = placeBoxes[n]; if (p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.z0 && p[1] <= b.z1) return n; }
    return roomAt(p);
  };
  // Every line a path can cross: the openings, and each place box's four
  // edges (named for the box, with no machine).
  const crossable = [...openings];
  for (const [name, b] of Object.entries(placeBoxes))
    crossable.push({ name, z: b.z0, a: b.x0, b: b.x1, machine: null }, { name, z: b.z1, a: b.x0, b: b.x1, machine: null },
      { name, x: b.x0, a: b.z0, b: b.z1, machine: null }, { name, x: b.x1, a: b.z0, b: b.z1, machine: null });

  // A path: its points and its length, with each point's distance along it.
  function path(points) {
    if (points.length < 2) throw new Error(`a path needs two points, got ${points.length}`);
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    return { points, at, length: at[at.length - 1] };
  }

  // The point `d` metres along a path, and the facing there (radians, 0 is
  // north, positive toward east). Before the start or past the end, the
  // first or last segment is extended.
  function pointAt(p, d) {
    const n = p.points.length;
    let i = 1;
    while (i < n - 1 && d > p.at[i]) i++;
    const A = p.points[i - 1], B = p.points[i], L = p.at[i] - p.at[i - 1];
    const ux = L > 0 ? (B[0] - A[0]) / L : 0, uz = L > 0 ? (B[1] - A[1]) / L : 0, s = d - p.at[i - 1];
    return { x: A[0] + ux * s, z: A[1] + uz * s, facing: Math.atan2(ux, uz) };
  }

  // Every opening or place box edge the path crosses or touches, with the
  // distance along it. A crossing at a shared point of two segments (or two
  // edges of one box) counts once.
  function crossings(p) {
    const out = [];
    for (const o of crossable) {
      const key = o.x != null ? 0 : 1, line = o.x != null ? o.x : o.z;
      for (let i = 1; i < p.points.length; i++) {
        const A = p.points[i - 1], B = p.points[i], fa = A[key] - line, fb = B[key] - line;
        if (fa * fb > 0 || (fa === 0 && fb === 0)) continue;
        const t = fa / (fa - fb), along = A[1 - key] + (B[1 - key] - A[1 - key]) * t;
        if (along < o.a || along > o.b) continue;
        const d = p.at[i - 1] + (p.at[i] - p.at[i - 1]) * t;
        if (!out.some((c) => c.name === o.name && c.distance === d)) out.push({ name: o.name, machine: o.machine, distance: d });
      }
    }
    return out.sort((a, b) => a.distance - b.distance);
  }

  // The walls and obstacles a path passes through, each with the segment's
  // index. Touching an obstacle's edge is not passing through it; touching a
  // wall is (an opening's jambs are the walls' ends).
  function blocked(p) {
    const out = [];
    for (let i = 1; i < p.points.length; i++) {
      const A = p.points[i - 1], B = p.points[i];
      for (const w of walls) {
        const key = w.x != null ? 0 : 1, line = w.x != null ? w.x : w.z, fa = A[key] - line, fb = B[key] - line;
        if (fa * fb > 0) continue;
        if (fa === 0 && fb === 0) {
          const lo = Math.min(A[1 - key], B[1 - key]), hi = Math.max(A[1 - key], B[1 - key]);
          if (hi >= w.a && lo <= w.b) out.push({ what: `the ${w.room}'s wall`, segment: i });
          continue;
        }
        const along = A[1 - key] + (B[1 - key] - A[1 - key]) * (fa / (fa - fb));
        if (along >= w.a && along <= w.b) out.push({ what: `the ${w.room}'s wall at ${w.x != null ? "x" : "z"} ${line}`, segment: i });
      }
      for (const b of obstacles) if (segmentEntersBox(A, B, b)) out.push({ what: b.name, segment: i });
    }
    return out;
  }

  // Whether the segment A-B enters the open box (its inside, not its edge).
  function segmentEntersBox(A, B, b) {
    let t0 = 0, t1 = 1;
    const d = [B[0] - A[0], B[1] - A[1]], lo = [b.x0, b.z0], hi = [b.x1, b.z1];
    for (let k = 0; k < 2; k++) {
      if (d[k] === 0) {
        if (A[k] <= lo[k] || A[k] >= hi[k]) return false;
        continue;
      }
      let ta = (lo[k] - A[k]) / d[k], tb = (hi[k] - A[k]) / d[k];
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 >= t1) return false;
    }
    return true;
  }

  return { marks, expected, rooms, openings, placeBoxes, reach, walls, obstacles, roomAt, regionAt, path, pointAt, crossings, blocked };
})();
