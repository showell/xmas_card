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
    "greet": [7.1, 12.05],        // where the dog meets him, beside the bundle's base end, within his pat's reach of `lawn spot`
    "watch": [10.22, 12.66],      // where the dog bounds off to (1.15): 3.2 m, a gallop as long as the old trot, so nothing after moves
    "doorstep": [12.6, 15.3],
    "round the dog": [11.4, 12.2],  // his run to the door (1.36) swings round the dog at `watch`, not through him
    "latch side": [13.55, 15.45],   // where he shoves the door (1.37): at its latch side, east, so he doesn't stand in front of it
    "doorside": [13.9, 15.5],
    "bag tip": [12.6, 11.6],
    "bag base": [12.6, 14.1],       // the trunk end, 0.5 m past the bundle's base, so he bags it beside the branches, not inside them, and C sees the knot past him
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
    "at the oven": [7.7, 24.42],     // west of the oven door, so F in the kitchen's south-east corner sees the door past her
    "oven side": [7.75, 24.0],      // where she stands back with the mitts, west of the door
    "mitt spot": [8.75, 24.45],     // beside him at the heave, 0.73 m off, where she pulls the mitts onto his hands (6.9) before stepping back
    "heave": [9.25, 24.98],         // where he grabs the pan, east of the oven door, north of F's line to it
    "counter": [10.88, 24.95],      // where he sets the turkey down
    // Added by lane 1 (lane1-notes.md): places the plan's events need and
    // its table doesn't name.
    "door east": [13.2, 16.5],      // the wife, inside, east of the door, before 1.3
    "threshold": [13.0, 16.25],     // the wife at the open doorway's east side, clear of the dog trotting out    // the wife in the open doorway, where 1a sees her wave and shiver (1.6, 1.6a), once the dog is out
    "snip spot": [7.96, 11.88],     // where he snips the netting (1.28): past the bundle's base end, not inside it, so the spring and the heap read from B
    "bowled": [8.5, 10.95],         // the way the spring bowls him (1.30): south, away from the base, toward the street side, so the knock's camera (where he falls) keeps the line
    "by the heap": [7.36, 11.88],   // where he stands at the heap for the magnetism (2.16): west of it, so A sees the shears and the heap past his side
    "truck corner": [1.9, 10.1],    // the truck's south-west corner, walked around
    "bag middle": [12.6, 12.6],     // the middle of the tree at `bag spot`, where he shoulders it
    "west of the bag": [12.0, 13.1], // his way from the trunk end to the middle (2.29) on the bundle's far side from C, never in front of it
    "push spot": [12.6, 14.0],      // he holds the tip here; the base, 2 m ahead, meets the door line
    "charge spot": [12.6, 12.5],    // 1.5 m back from `push spot`, where the charge starts
    "cab door": [1.5, 13.2],        // outside the driver's door, where he steps down (1.4)
    "hall in": [12.6, 17.3],
    "hopped clear": [13.4, 14.7], // where his two stiff hops take him (2.23), 1 m from `bag base`: clear of the open tree's branches, so C sees him topple and wriggle        // where 2.30's carry stops: the bundle's tip (1 m behind him) clear of the doorway
    // Added for scenes 3 to 8 (lane1-notes.md, "Scenes 3 to 8").
    // These three lie 2 cm south-east of the line to the stand, so his push
    // on to the stand (3.4b) passes the dog at 0.47 m, not 0.449 (overlap).
    "rug approach": [14.92, 21.84], // 3.1 pushes the bundle up to the rug along the line to the stand
    "beside the rug": [15.75, 22.40], // where 3.1 stops, the bundle's base 2 m on toward the stand
    "tree tip end": [16.75, 23.07], // where 3.4b stops: the bundle's base is then at the stand
    "hop spot": [15.6, 22.3],      // where he hops clear of the spring (3.7): south-west of the dog's rug, so neither D nor G sees him in front of the dog
    "at the stand": [17.75, 23.35], // kneeling at the stand: the screws, the books
    "tree front": [17.5, 22.55],    // where he decorates, within a lean of the box and the branches
    "behind him": [17.1, 22.4],     // where the dog lies down, between him and the box (3.11); clear of his path when he slinks back to the rug
    "by the rug": [16.35, 22.65],   // where the stray stops rolling, at the rug's south edge: his lecture mark, so that D sees the cat, her, him and the dog apart
    "off the rug": [16.38, 22.55],  // where the dog startles to when the tree leans (3.18a); east of the line from G at the fireside through the cat, so every camera sees the cat west of him
    "clear of the tree": [18.5, 22.05], // where his tiptoe away ends (3.28)
    "by the side table": [14.3, 22.65], // south of the side table (the plan's mark is its top), so G sees the cat on the armchair past him
    "side table south": [14.22, 22.55], // where he puts the empty box on the side table, from its south: D in the corner sees the cat on the armchair past him (5.12)
    "the long way out": [15.16, 20.01], // his way from the side table to the arch (5.13): the walk as long as from the old side-table mark
    "squeezed out": [17.3, 22.1],   // where he backs out from under the branches (5.10)
    "by the table": [8.4, 21.75],   // the kitchen table's south-east corner (the plan's mark is its top)
    "kitchen side": [11.2, 24.57],  // where he stops inside the kitchen, behind her (5.13), east of F's line to the oven door; his walks in and on to `heave` as long as before
    "counter south": [10.6, 24.0],  // his way out from the counter to the kitchen door (7.1): the walk as long as from the old counter mark
    "counter west": [9.31, 25.0],    // where she carves, west of him at the counter
    "past the table": [8.42, 23.12], // her way from the table to the oven, round its east end (5.7)
    "off the chair": [15.0, 23.9],  // where the cat lands off the armchair (6.6)
    "in front of the rug": [16.1, 22.3], // the cat's gallop to the tree passes south of the dog on his rug, so D in the corner never sees him behind the dog (6.6a)
    "tree foot": [17.45, 24.0],     // the cat's take-off, west of the tree
    "branch": [17.95, 24.0],        // the cat's branch, low on the tree's west side
    "branch tip": [17.74, 23.82],   // out along a branch over the rug, where the cat creeps to look down at the dog (6.13b)
    "tree south": [17.8, 22.85],    // where the cat lands, leaping down south of the tree (7.3)
    "chair front": [15.0, 23.75],   // where the cat leaps back onto the armchair from
    "in front of the dog": [16.6, 22.75], // the cat's dash passes here, 0.65 m south of the cowering dog (7.3a)
    "arch side": [13.2, 17.8],      // in the hall, just short of the arch
    "in the arch": [14.3, 18.6],    // just through the arch, where he stops dead (7.5)
    "by the armchair": [15.24, 24.15], // where he pats the cat, east of him and within a pat's reach, so D sees the cat past his side
    "chair south": [14.4, 23.42],   // where the cat lands off the south arm, east of the side table
    "west wall": [13.85, 21.0],     // the cat's way along the living room's west wall
    "hall middle": [12.6, 18.6],    // where the cat stops in the hall, fled
    "beside him": [15.85, 22.45],   // beside him at the lecture, south-west of him, where she puts a hand on his arm: G at the sofa sees her clear of him and the cat clear of her
    // The dog cowers at the east edge of his rug from 6.13a, so the marks
    // round him lie 0.6 m west of where they were round the tree's foot.
    "rug east edge": [16.85, 23.35], // where the dog cowers, the tree's branch reaching over him (6.13a)
    // Scene 8 is blocked for D in the corner: from there the lecture mark,
    // the dog and the tree run right to left, so each of her marks and his
    // crouch sit across D's lens from the others, never behind them.
    "south-west of him": [15.8, 22.0], // her way to the dog (8.8) runs south of him, on D's side, never behind him
    "by the dog": [17.2, 24.0],     // where she kneels to the dog, north-east of him: D sees her over his back
    "dog's west": [16.2, 23.2],     // where he crouches to pet the dog (8.12), left of him as D sees them
    // Her way to his back (8.14) and on to the tree (8.15) runs south of
    // them, on D's side, so she passes in front of them, never behind.
    "east of the dog": [17.9, 23.2],
    "south-east of the dog": [18.0, 21.95], // she turns west here, so she crosses in front of the dog and him only once the lick and the pet are done
    "south of him": [15.4, 22.1],
    "at his back": [15.8, 22.85],   // where she plucks the pink off his back, south-west of him and within her reach of it: left of him and the pink as D sees them
    "at the tree": [18.55, 23.05],  // where she hangs the pink and the green
    "beside the dog, by the tree": [17.5, 23.6], // the end: him, the dog and her left to right as D sees them, the tree beyond
    // The cat's sill in the living room's front window (world.js's window
    // at z 16, x 14.0 to 15.4): he watches the lawn from it in scenes 1
    // and 2, and leaves it for the armchair in scene 3.
    "sill": [14.7, 16.2],
    "below the sill": [14.7, 16.9], // where he lands, leaping down from it (3.9a)
  };

  // Place boxes: floor areas that a place state means, finer than a room
  // ("in the cab" is inside the cab, not anywhere outdoors). Story.placeRegions
  // maps each place state to a room, "outdoors" or one of these. Their
  // edges are crossed like openings, so a path's place moves can be timed
  // at them. The cat's are lane 1's first guess; scene 3 tunes them.
  const placeBoxes = {
    "the cab": { x0: 1.8, x1: 2.6, z0: 12.6, z1: 13.8 },          // the driver's seat and door, round the `cab` mark
    "the armchair": { x0: 13.8, x1: 14.7, z0: 23.7, z1: 24.7 },   // its seat (world.js's armchair)
    "the front window sill": { x0: 14.0, x1: 15.4, z0: 16.0, z1: 16.45 }, // the living room's front window, its deep sill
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
  const reach = {
    // To 17.4 m: his heel kick (2.31) reaches back half a metre to the panel.
    "front door": { x0: 11.6, x1: 13.6, z0: 15.0, z1: 17.4 },
    // The kitchen's doors (scenes 5 and 6): in front of the fridge, and in
    // front of the oven, `oven side` included.
    "fridge door": { x0: 6.75, x1: 7.6, z0: 20.9, z1: 21.9 },
    "oven door": { x0: 7.0, x1: 9.0, z0: 24.0, z1: 25.3 },
  };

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
          if (hi >= w.a && lo <= w.b) out.push({ what: `the ${w.room}'s wall`, segment: i, wall: true });
          continue;
        }
        const along = A[1 - key] + (B[1 - key] - A[1 - key]) * (fa / (fa - fb));
        if (along >= w.a && along <= w.b) out.push({ what: `the ${w.room}'s wall at ${w.x != null ? "x" : "z"} ${line}`, segment: i, wall: true });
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
