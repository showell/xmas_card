// The world of scene 1, in one 3D model, and the one renderer every shot
// uses. Metres: x east, y up, z north. The street runs east-west; his house
// is on the north side with the driveway, garage, lawn and front door;
// hedges run along his property lines; neighbours' houses stand on both
// sides of the street. From above (north up):
//
//      trees                     trees                       trees
//   [west neighbour] hedge [garage][   his house  (door) ] hedge [east nbr]
//                    |    drive-| lawn       |front path  |
//                    |    way   |            |            |
//                    |  [truck, nose north]  |            |
//   ===================== pavement ====================================
//   --------------------------- street --------------------------------
//   ===================== pavement ====================================
//   [house] [the neighbour's house, camera 1 upstairs] [house] [house]
//
// The story's moves (scene1.js) are written side-on, in pixels along a line
// (100 pixels to the metre). Scene1 lays those lines into this world: the
// driveway line (south from the truck's cab) until he turns with the
// bundle, then the line from there to the front door. A camera (CARD.shots)
// is a position, a point it looks at, and a field of view; `project` maps a
// world point to the screen. Everything is drawn by one painter's
// algorithm: the ground first, then every face, sprite and figure sorted
// far to near by its distance from the camera. Big things are split where
// they interleave: the house front into columns around the doorway, and
// the tree at the door into the part outside and the part inside.
"use strict";

const World = (() => {
  const box = (name, x0, x1, z0, z1, y0, y1, color, more = {}) => ({ name, x0, x1, z0, z1, y0, y1, color, ...more });
  const house = (name, x0, x1, z0, z1, h, wall, facing) => ({ name, x0, x1, z0, z1, h, wall, facing });

  const DOOR = { x0: 12.1, x1: 13.1, z: 16, h: 2.1 };

  // Inside his house, the ground floor, as data. Rooms tile the house's
  // footprint (x 6 to 20, z 16 to 26), each a box of walls CEIL high. From
  // the front door a hall runs north through the house; the living room is
  // east of it, through a wide arch by the front door; the kitchen is west
  // of it at the back, through its own door, so nothing in the living room
  // can be seen from the kitchen. From above, north up:
  //
  //   z 26 +-------------------+------+-----------------------+
  //        | kitchen  [counter, oven] |  living room  [tree]  |
  //        | [fridge]   [table]  door |  [armchair]           |
  //   20.5 +-------------------+ hall |      [rug] [fireplace]|
  //        | study (shut)     door    arch        [shelf]     |
  //   z 16 +-------------------+-door-+-----------------------+
  //       x 6                11.6   13.6                     20
  const CEIL = 2.6;
  const INSIDE = {
    ceiling: CEIL,
    rooms: [
      { name: "study", x0: 6.0, x1: 11.6, z0: 16, z1: 20.5, floor: "#9a7a58", wall: "#ddd5c2" },
      { name: "kitchen", x0: 6.0, x1: 11.6, z0: 20.5, z1: 26, floor: "tiles", wall: "#d6eadf" },
      { name: "hall", x0: 11.6, x1: 13.6, z0: 16, z1: 26, floor: "#946640", wall: "#efe2c4" },
      { name: "living room", x0: 13.6, x1: 20, z0: 16, z1: 26, floor: "#a0683a", wall: "#f3e3c3" },
    ],
    // Openings through a wall (the line x = or z =, the span a to b along
    // it, the height): what joins the rooms, and the front door.
    openings: [
      { name: "front door", z: 16, a: DOOR.x0, b: DOOR.x1, h: DOOR.h },
      { name: "the arch", x: 13.6, a: 16.6, b: 19.0, h: 2.3 },
      { name: "kitchen door", x: 11.6, a: 22.6, b: 23.6, h: 2.1 },
    ],
    // Painted on the walls: windows (where the outside's are, and two at
    // the back) and the study's door, shut.
    windows: [
      { z: 16, a: 14.0, b: 15.4, y0: 1.0, y1: 2.2 },
      { z: 16, a: 7.2, b: 8.6, y0: 1.0, y1: 2.2 },
      { z: 26, a: 16.4, b: 18.6, y0: 0.9, y1: 2.2 },
      { z: 26, a: 9.0, b: 10.2, y0: 1.2, y1: 2.1 },
    ],
    shut: [{ x: 11.6, a: 17.4, b: 18.3, h: 2.1 }],
    // Pictures on the walls: a frame and its picture's two colours.
    pictures: [
      { room: "living room", x: 13.6, a: 23.7, b: 24.7, y0: 1.45, y1: 2.05, c: ["#6fa8dc", "#3c8d4a"] },
      { room: "living room", z: 16, a: 16.0, b: 17.4, y0: 1.3, y1: 2.0, c: ["#f2c230", "#c0392b"] },
      { room: "hall", x: 11.6, a: 20.2, b: 20.9, y0: 1.4, y1: 1.9, c: ["#8e44ad", "#f3e3c3"] },
    ],
    // Rugs on the floor: the hall's runner, the dog's rug.
    rugs: [
      { name: "runner", x0: 12.2, x1: 13.0, z0: 16.6, z1: 25.2, color: "#8a2f2a" },
      { name: "the dog's rug", cx: 16.1, cz: 23.2, rx: 0.65, rz: 0.45, color: "#4f7aa6" },
      { name: "the tree skirt", cx: 18.4, cz: 24.2, rx: 0.7, rz: 0.7, color: "#b8322a" },
    ],
    // The tree's place: the stand, by the back window, in the corner.
    treeSpot: [18.4, 0, 24.2],
    // Furniture: each piece one figure for the painter, made of boxes.
    furniture: [
      { name: "armchair", room: "living room", parts: [
        box("seat", 13.8, 14.7, 23.7, 24.7, 0, 0.45, "#8e3b46", { top: "#a3485a" }),
        box("back", 13.65, 13.85, 23.6, 24.8, 0, 1.05, "#8e3b46", { top: "#a3485a" }),
        box("south arm", 13.8, 14.7, 23.55, 23.75, 0, 0.65, "#7d323c", { top: "#a3485a" }),
        box("north arm", 13.8, 14.7, 24.65, 24.85, 0, 0.65, "#7d323c", { top: "#a3485a" }),
        box("cushion", 13.86, 14.06, 24.3, 24.6, 0.45, 0.8, "#e9c46a", { top: "#f0d48a" }),
      ] },
      { name: "sofa", room: "living room", parts: [
        box("sofa seat", 15.6, 17.8, 16.2, 16.95, 0, 0.42, "#4f6f8f", { top: "#5d7fa1" }),
        box("sofa back", 15.6, 17.8, 16.0, 16.25, 0, 0.9, "#4f6f8f", { top: "#5d7fa1" }),
        box("sofa west arm", 15.45, 15.65, 16.0, 16.95, 0, 0.6, "#45627f", { top: "#5d7fa1" }),
        box("sofa east arm", 17.75, 17.95, 16.0, 16.95, 0, 0.6, "#45627f", { top: "#5d7fa1" }),
      ] },
      { name: "floor lamp", room: "living room", parts: [
        box("lamp foot", 13.75, 14.05, 25.3, 25.6, 0, 0.04, "#333"),
        box("lamp pole", 13.88, 13.92, 25.43, 25.47, 0, 1.5, "#444"),
        box("lamp shade", 13.72, 14.08, 25.27, 25.63, 1.5, 1.8, "#f4e2a8", { top: "#fff4c8" }),
      ] },
      { name: "side table", room: "living room", parts: [
        box("table", 13.7, 14.2, 22.9, 23.4, 0, 0.6, "#6b4423", { top: "#7d5430" }),
        box("lamp", 13.85, 14.05, 23.05, 23.25, 0.6, 1.0, "#e9d9a8", { top: "#fff4c8" }),
      ] },
      { name: "bookshelf", room: "living room", books: true, parts: [
        box("shelf", 19.62, 20.0, 17.6, 18.9, 0, 1.8, "#7a4a2a", { top: "#8c5a34" }),
      ] },
      { name: "fireplace", room: "living room", parts: [
        box("hearth", 19.5, 20.0, 20.6, 22.2, 0, 1.0, "#b0573f", { top: "#c26a50" }),
        box("mantel", 19.4, 20.0, 20.5, 22.3, 1.0, 1.1, "#f0e8d8"),
        box("firebox", 19.49, 19.5, 21.05, 21.75, 0.05, 0.65, "#2a1d15"),
      ] },
      { name: "front door, open", room: "hall", panel: true, parts: [] },
      { name: "counter", room: "kitchen", parts: [
        box("west counter", 6.0, 7.9, 25.35, 26.0, 0, 0.9, "#f2f2ee", { top: "#9aa3ab" }),
        box("east counter", 8.7, 11.0, 25.35, 26.0, 0, 0.9, "#f2f2ee", { top: "#9aa3ab" }),
      ] },
      { name: "oven", room: "kitchen", parts: [
        box("range", 7.9, 8.7, 25.3, 26.0, 0, 0.92, "#3d4650", { top: "#22282e" }),
        box("oven window", 8.05, 8.55, 25.29, 25.3, 0.25, 0.6, "#e6a046"),
      ] },
      { name: "fridge", room: "kitchen", parts: [
        box("fridge", 6.0, 6.75, 21.0, 21.8, 0, 1.9, "#f4f6f8", { top: "#e2e6ea" }),
      ] },
      { name: "kitchen table", room: "kitchen", parts: [
        box("top", 6.9, 8.1, 21.9, 22.8, 0.7, 0.78, "#a87a4a", { top: "#c08c58" }),
        box("leg", 7.4, 7.6, 22.25, 22.45, 0, 0.7, "#7d5430"),
      ] },
      { name: "desk", room: "study", parts: [
        box("desk", 6.2, 7.6, 18.6, 19.4, 0, 0.75, "#6b4423", { top: "#7d5430" }),
      ] },
    ],
  };
  // The front door, 0 shut to 1 open (swung in 95 degrees, back against
  // the hall's wall, so the doorway reads as open from the lawn), at story second
  // `story`. Shut at the start; his wife opens it to let the dog out and
  // shuts it against the snow (CARD.scene1 `wifeOpens`, `wifeShuts`); he
  // opens it for the tree (`openDoor`) and leaves it open until he's in
  // with the bundle, when it swings shut (CARD.indoors.doorShut). Each
  // swing takes 0.45 s. `now` is the story second being drawn.
  const doorOpen = (story) => {
    const K = CARD.scene1, M = Motion, swing = (a) => M.smooth(M.progress(story, a, a + 0.45));
    const wife = swing(K.wifeOpens) * (1 - swing(K.wifeShuts));
    const his = K.openDoor == null ? 0 : swing(K.openDoor) * (1 - swing(CARD.indoors.doorShut));
    return Math.max(wife, his);
  };
  let now = 0;
  const doorAngle = () => ((95 * Math.PI) / 180) * doorOpen(now);
  // The door's panel at angle `a`, hinged on the west jamb: swung in, it
  // lies back along the hall's west side, behind the wall west of the
  // opening, so the cameras west of the door (the doorway gag, the re-bag)
  // see the dark hall through the doorway, not the panel face on; and it
  // never swings across the arch to the living room, east of the door.
  const doorPanel = (a) => {
    const { x0, h, z } = DOOR, px = x0 + Math.cos(a) * 0.95, pz = z + Math.sin(a) * 0.95;
    return [[x0, 0, z + 0.02], [px, 0, pz], [px, h - 0.05, pz], [x0, h - 0.05, z + 0.02]];
  };
  const roomAt = (x, z) => INSIDE.rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) || null;
  // A shot is drawn as the inside when its camera is in a room, below the
  // ceiling, or it's a cutaway (the roof and upstairs off, a doll's house).
  const interiorShot = (shot) => !!shot.cutaway || (!!roomAt(shot.pos[0], shot.pos[2]) && shot.pos[1] < CEIL);

  // Everything that stands, as data.
  const houses = [
    house("his house", 6.0, 20, 16, 26, 5.5, "#e8d6b0", "south"),
    house("west neighbour", -19, -3, 16, 26, 5.5, "#c9d3dc", "south"),
    house("east neighbour", 25, 40, 16, 26, 5.5, "#d9c2b0", "south"),
    house("across, west", -19, -3, -26, -16, 5.5, "#d6c2b0", "north"),
    house("the neighbour's house (camera 1)", -1, 9, -26, -16, 6.2, "#c9b9a6", "north"),
    house("across, middle", 12, 26, -26, -16, 5.5, "#b8c4cf", "north"),
    house("across, east", 29, 42, -26, -16, 5.5, "#d6c2b0", "north"),
  ];
  const boxes = [
    box("garage", 1.0, 6.0, 16, 23, 0, 3.0, "#d9cbb2", { top: "#f7f9fb" }),
    box("west hedge", -0.45, 0.45, 5.6, 24, 0, 1.3, "#4f7a55", { top: "#e9f0ea" }),
    box("east hedge", 21.55, 22.45, 5.6, 24, 0, 1.3, "#4f7a55", { top: "#e9f0ea" }),
    box("front step", 11.94, 13.26, 15.75, 16, 0, 0.15, "#b9b3a8"),
  ];
  // The truck, in its own frame (metres from its middle, nose toward +z);
  // parked nose first up his driveway at PARKED, tailgate to the street.
  const PARKED = { x: 3.1, z: 12.6, heading: 0 };
  const truckParts = [
    box("truck chassis", -0.85, 0.85, -2.2, 2.2, 0.25, 0.45, "#333"),
    box("hood", -0.9, 0.9, 1.4, 2.2, 0.45, 1.15, "#c0392b", { top: "#d04a3c" }),
    box("cab", -0.9, 0.9, 0, 1.4, 0.45, 1.9, "#c0392b", { top: "#d04a3c", window: true }),
    box("bed floor", -0.9, 0.9, -2.2, 0, 0.45, 0.55, "#7d241a", { top: "#7d241a" }),
    box("bed west wall", -0.9, -0.78, -2.2, 0, 0.55, 0.95, "#c0392b", { top: "#d04a3c" }),
    box("bed east wall", 0.78, 0.9, -2.2, 0, 0.55, 0.95, "#c0392b", { top: "#d04a3c" }),
    box("bed front wall", -0.9, 0.9, -0.12, 0, 0.55, 0.95, "#a83024", { top: "#d04a3c" }),
  ];
  const truckWheels = [[-0.95, -1.65], [0.95, -1.65], [-0.95, 1.3], [0.95, 1.3]];
  // Where the truck is at a story second: driving in off the street from
  // the east, swinging nose first into the driveway, stopping at PARKED.
  function truckPose(story) {
    const end = CARD.scene1.parked;
    if (story >= end) return PARKED;
    const u = Motion.easeOut(Math.max(0, story) / end);
    const P = [[17, -1.8], [6.5, -1.8], [3.1, 1.5], [PARKED.x, PARKED.z]];
    const b = (i) => { const w = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3]; return w.reduce((a, wi, k) => a + wi * P[k][i], 0); };
    const d = (i) => 3 * (1 - u) ** 2 * (P[1][i] - P[0][i]) + 6 * u * (1 - u) * (P[2][i] - P[1][i]) + 3 * u * u * (P[3][i] - P[2][i]);
    return { x: b(0), z: b(1), heading: Math.atan2(d(0), d(1)) };
  }
  const truckPoint = (pose, lx, y, lz) => [pose.x + lx * Math.cos(pose.heading) + lz * Math.sin(pose.heading), y, pose.z - lx * Math.sin(pose.heading) + lz * Math.cos(pose.heading)];
  // A world point riding in the truck: where a point of the parked truck is
  // at this second.
  function inTruck(story, p) {
    const pose = truckPose(story), lx = p[0] - PARKED.x, lz = p[2] - PARKED.z;
    return truckPoint(pose, lx, p[1], lz);
  }
  const ground = [
    { pts: [[-80, -60], [90, -60], [90, 60], [-80, 60]], color: "#f3f6f9" },
    { pts: [[-80, -4], [90, -4], [90, 4], [-80, 4]], color: "#9aa3ab" },
    { pts: [[-80, 4], [90, 4], [90, 5.6], [-80, 5.6]], color: "#d7dde2" },
    { pts: [[-80, -5.6], [90, -5.6], [90, -4], [-80, -4]], color: "#d7dde2" },
    { pts: [[1.6, 5.6], [4.6, 5.6], [4.6, 16], [1.6, 16]], color: "#c9d0d6" },
    { pts: [[12.1, 5.6], [13.1, 5.6], [13.1, 16], [12.1, 16]], color: "#d2d8dd" },
    { pts: [[-14, 5.6], [-11, 5.6], [-11, 16], [-14, 16]], color: "#c9d0d6" },
    { pts: [[30, 5.6], [33, 5.6], [33, 16], [30, 16]], color: "#c9d0d6" },
    { pts: [[2, -5.6], [5, -5.6], [5, -16], [2, -16]], color: "#c9d0d6" },
    { pts: [[17, -5.6], [20, -5.6], [20, -16], [17, -16]], color: "#c9d0d6" },
  ];
  const trees = [];
  for (let i = 0; i < 22; i++) trees.push([-40 + i * 4.6, 34 + 3 * Motion.random(71, i)], [-38 + i * 4.6, -34 - 3 * Motion.random(72, i)]);

  // The camera: basis vectors, and the projection.
  function camera(shot, W, H) {
    const C = shot.pos, A = shot.at;
    let f = [A[0] - C[0], A[1] - C[1], A[2] - C[2]];
    const n = Math.hypot(...f); f = f.map((v) => v / n);
    let r = [f[2], 0, -f[0]]; const rn = Math.hypot(...r); r = r.map((v) => v / rn);
    const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    const F = W / 2 / Math.tan((shot.fov * Math.PI) / 360);
    const cam = { C, f, r, u, F, W, H, near: 0.3 };
    cam.view = (p) => {
      const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]];
      return [d[0] * r[0] + d[1] * r[1] + d[2] * r[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2], d[0] * f[0] + d[1] * f[1] + d[2] * f[2]];
    };
    cam.screen = (v) => ({ x: W / 2 + (F * v[0]) / v[2], y: H / 2 - (F * v[1]) / v[2] });
    cam.project = (p) => { const v = cam.view(p); return v[2] > cam.near ? cam.screen(v) : null; };
    cam.depth = (p) => Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]);
    return cam;
  }

  // A polygon in the world, clipped at the camera's near plane, projected.
  function screenPoly(cam, pts) {
    const v = pts.map(cam.view), out = [];
    for (let i = 0; i < v.length; i++) {
      const a = v[i], b = v[(i + 1) % v.length];
      const ain = a[2] > cam.near, bin = b[2] > cam.near;
      if (ain) out.push(a);
      if (ain !== bin) {
        const k = (cam.near - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, cam.near]);
      }
    }
    return out.length >= 3 ? out.map(cam.screen) : null;
  }
  const fillPoly = (ctx, sp, fill, stroke) => {
    ctx.beginPath(); sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  };
  const centre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);

  // A face of the world for the painter: drawn if it faces the camera.
  function face(prims, cam, pts, normal, fill, stroke, bias = 0) {
    const c = centre(pts);
    if (normal) {
      const toCam = [cam.C[0] - c[0], cam.C[1] - c[1], cam.C[2] - c[2]];
      if (toCam[0] * normal[0] + toCam[1] * normal[1] + toCam[2] * normal[2] <= 0) return;
    }
    prims.push({ d: cam.depth(c) - bias, draw: (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); } });
  }

  // A box's faces; `pose` places a box given in the truck's own frame.
  function boxFaces(prims, cam, b, pose) {
    const { x0, x1, z0, z1, y0, y1 } = b, edge = "rgba(0,0,0,0.25)";
    const P = pose ? (x, y, z) => truckPoint(pose, x, y, z) : (x, y, z) => [x, y, z];
    const N = pose ? (nx, ny, nz) => [nx * Math.cos(pose.heading) + nz * Math.sin(pose.heading), ny, -nx * Math.sin(pose.heading) + nz * Math.cos(pose.heading)] : (nx, ny, nz) => [nx, ny, nz];
    const q = (pts, n, fill, stroke, bias) => face(prims, cam, pts.map(([x, y, z]) => P(x, y, z)), N(...n), fill, stroke, bias);
    q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], b.color, edge);
    q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], b.color, edge);
    q([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(b.color), edge);
    q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(b.color), edge);
    q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], b.top || b.color, edge);
    if (b.window) {
      q([[x0 + 0.15, 1.2, z0 - 0.01], [x1 - 0.15, 1.2, z0 - 0.01], [x1 - 0.15, 1.8, z0 - 0.01], [x0 + 0.15, 1.8, z0 - 0.01]], [0, 0, -1], "#bfe0f5", null, 0.3);
      q([[x0 + 0.15, 1.2, z1 + 0.01], [x1 - 0.15, 1.2, z1 + 0.01], [x1 - 0.15, 1.8, z1 + 0.01], [x0 + 0.15, 1.8, z1 + 0.01]], [0, 0, 1], "#bfe0f5", null, 0.3);
      for (const x of [x0 - 0.01, x1 + 0.01]) q([[x, 1.2, z0 + 0.15], [x, 1.2, z1 - 0.5], [x, 1.8, z1 - 0.5], [x, 1.8, z0 + 0.15]], [x < x0 ? -1 : 1, 0, 0], "#bfe0f5", null, 0.3);
    }
  }
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16), k = 0.85;
    return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
  }

  // A house: walls in columns a metre wide (so figures sort against the
  // right part), a gable roof with snow, windows, and on his house the
  // front door: an opening with the dark hall behind, the frame, the panel
  // swung in with the wreath on it.
  function houseFaces(prims, cam, h) {
    const front = h.facing === "south" ? h.z0 : h.z1, out = h.facing === "south" ? -1 : 1;
    const isHis = h.name === "his house";
    for (let x = h.x0; x < h.x1 - 1e-6; x += 1) {
      const xa = x, xb = Math.min(h.x1, x + 1);
      if (isHis && xb > DOOR.x0 && xa < DOOR.x1) {
        // The column with the doorway: wall beside it and above it only.
        // In metre rows too, like the rest of the wall.
        const rows = (x0, x1, y0) => {
          for (let y = y0; y < h.h - 1e-6; y = Math.min(h.h, Math.floor(y) + 1)) {
            const yb = Math.min(h.h, Math.floor(y) + 1);
            face(prims, cam, [[x0, y, front], [x1, y, front], [x1, yb, front], [x0, yb, front]], [0, 0, out], h.wall, null);
          }
        };
        if (xa < DOOR.x0) rows(xa, DOOR.x0, 0);
        if (xb > DOOR.x1) rows(DOOR.x1, xb, 0);
        rows(DOOR.x0, DOOR.x1, DOOR.h);
        continue;
      }
      // Metre squares, so a figure in front sorts against the wall at its height.
      for (let y = 0; y < h.h - 1e-6; y += 1) {
        const yb = Math.min(h.h, y + 1);
        face(prims, cam, [[xa, y, front], [xb, y, front], [xb, yb, front], [xa, yb, front]], [0, 0, out], h.wall, null);
      }
    }
    const back = h.facing === "south" ? h.z1 : h.z0;
    for (const [x, nx] of [[h.x0, -1], [h.x1, 1]]) {
      face(prims, cam, [[x, 0, h.z0], [x, 0, h.z1], [x, h.h, h.z1], [x, h.h, h.z0]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
      face(prims, cam, [[x, h.h, h.z0], [x, h.h, h.z1], [x, h.h + 2.6, (h.z0 + h.z1) / 2]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
    }
    face(prims, cam, [[h.x0, 0, back], [h.x1, 0, back], [h.x1, h.h, back], [h.x0, h.h, back]], [0, 0, -out], shade(h.wall), null);
    const ridge = (h.z0 + h.z1) / 2;
    for (const [z, nz] of [[h.z0, -1], [h.z1, 1]]) {
      face(prims, cam, [[h.x0 - 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h + 2.6, ridge], [h.x0 - 0.3, h.h + 2.6, ridge]], [0, 0.8, nz], "#eef2f5", "#7a4a2a", -0.2);
    }
    // Windows: a row upstairs, two downstairs; nudged off the wall.
    const wins = [];
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) wins.push([x, 3.2]);
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 6.8) if (!isHis || Math.abs(x + 0.7 - (DOOR.x0 + DOOR.x1) / 2) > 1.4) wins.push([x, 1.0]);
    for (const [x, y] of wins) {
      const z = front + out * 0.02;
      face(prims, cam, [[x, y, z], [x + 1.4, y, z], [x + 1.4, y + 1.2, z], [x, y + 1.2, z]], [0, 0, out], "#9cc3e6", "#fffaf0", 1.0);
    }
    if (h.name === "the neighbour's house (camera 1)") return;
    if (isHis) doorFaces(prims, cam, front);
  }

  function doorFaces(prims, cam, front) {
    const { x0, x1, h } = DOOR, z = front;
    // The inside of the house, dark, seen only through the doorway: a wide
    // back wall well in (so nothing beyond the house shows through), and
    // the hall a metre in.
    // The inside, as one far layer: a wide back wall well in (so nothing
    // beyond the house shows through), the hall a metre in, its sides, and
    // the panel swung in on its west hinge (doorPanel) with the wreath on it.
    const hall = [];
    const flatFace = (pts, fill, stroke) => hall.push((ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); });
    flatFace([[x0 - 4, 0, z + 3], [x1 + 4, 0, z + 3], [x1 + 4, 4.5, z + 3], [x0 - 4, 4.5, z + 3]], "#1f1610");
    flatFace([[x0, 0, z + 1], [x1, 0, z + 1], [x1, h, z + 1], [x0, h, z + 1]], "#2a1d15");
    flatFace([[x0, 0, z], [x0, 0, z + 1], [x0, h, z + 1], [x0, h, z]], "#3a2a1e");
    flatFace([[x1, 0, z], [x1, 0, z + 1], [x1, h, z + 1], [x1, h, z]], "#3a2a1e");
    const a = doorAngle(), panel = doorPanel(a), px = panel[1][0], pz = panel[1][2], hinge = panel[0][0];
    // Nearly shut, the panel is part of the front wall: it hides the hall.
    // (v2 sets DOOR.openFill: the swung panel in the hall's shadow, so the
    // doorway reads as open from beside the path too.)
    if (a > 0.35) flatFace(panel, DOOR.openFill || "#7a3b2a", DOOR.openEdge || "#4a2418");
    const shutPanel = a > 0.35 ? null : (ctx) => { const sp = screenPoly(cam, panel); if (sp) fillPoly(ctx, sp, "#7a3b2a", "#4a2418"); };
    const w = [(hinge + px) / 2, 1.5, (z + pz) / 2];
    const wreath = (ctx) => {
      const p = cam.project(w); if (!p) return;
      const r = (cam.F * 0.2) / cam.view(w)[2];
      ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
    };
    if (shutPanel) prims.push({ d: doorDepth(cam) - 0.5, draw: (ctx) => { shutPanel(ctx); wreath(ctx); } });
    else hall.push(wreath);
    prims.push({ d: cam.depth([(x0 + x1) / 2, 1, z + 3]), draw: (ctx) => { for (const f of hall) f(ctx); } });
    // The frame, jambs to the ground and the head, as one figure on the
    // wall, sorted like the windows (well in front of the wall it's on);
    // it's in the buildings' layer, so he and the tree still draw over it.
    const frame = [];
    for (const [xa, xb] of [[x0 - 0.1, x0], [x1, x1 + 0.1]]) frame.push([[xa, 0, z - 0.03], [xb, 0, z - 0.03], [xb, h + 0.1, z - 0.03], [xa, h + 0.1, z - 0.03]]);
    frame.push([[x0 - 0.1, h, z - 0.03], [x1 + 0.1, h, z - 0.03], [x1 + 0.1, h + 0.12, z - 0.03], [x0 - 0.1, h + 0.12, z - 0.03]]);
    prims.push({ d: doorDepth(cam) - 1.0, draw: (ctx) => { for (const pts of frame) { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, "#fffaf0", "#c8bfae"); } } });
  }
  // How far the doorway is from the camera, at its middle.
  const doorDepth = (cam) => cam.depth([(DOOR.x0 + DOOR.x1) / 2, 1.05, DOOR.z]);

  // A sprite standing at a world point: a snowy fir far behind the houses.
  function fir(prims, cam, x, z) {
    const b = [x, 0, z], top = [x, 7, z];
    prims.push({ d: cam.depth(b), draw: (ctx) => {
      const pb = cam.project(b), pt = cam.project(top); if (!pb || !pt) return;
      const hgt = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - hgt * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + hgt * 0.3, pb.y); ctx.fill();
    } });
  }

  function wheel(prims, cam, pose, lx, lz) {
    const c = truckPoint(pose, lx, 0.4, lz);
    // The wheels stand outside the body, so they sort a little nearer.
    const out = truckPoint(pose, lx + (lx < 0 ? -0.3 : 0.3), 0.4, lz);
    prims.push({ d: cam.depth(out), draw: (ctx) => {
      const p = cam.project(c); if (!p) return;
      const r = (cam.F * 0.4) / cam.view(c)[2];
      const side = Math.abs(cam.f[0]);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.35, r * side), r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#aaa"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.15, r * side * 0.4), r * 0.4, 0, 0, 7); ctx.fill();
    } });
  }

  // Convex hull of screen points (monotone chain).
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower = [], upper = [];
    for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
    return lower.slice(0, -1).concat(upper.slice(0, -1));
  }

  // The tree in volume, from base to tip (world points): a cone of tiers,
  // each tier a short frustum whose rims are circles square to the trunk,
  // drawn as the outline of its two rims seen from the camera, so it reads
  // end on, side on and between. Each tier is its own figure for the
  // painter. The netting pulls the covered tiers in tight; `open` is how far
  // the rest have sprung. Branches can't go under the ground or the truck's
  // bed floor; at the front door they press flat on the wall around the
  // opening, and the part that gets through squeezes to the opening.
  // `netTip`, netting on from the tip end instead: the fraction covered.
  // `door` false: no front door to squeeze through (indoors).
  function treeFigures(prims, cam, base, tip, { net = 0, netTip = 0, open = 1, depth = null, behind = prims, at = null, door = true } = {}) {
    const wrapped = (f) => f < net || f > 1 - netTip;
    const ax = [tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]], len = Math.hypot(...ax);
    if (len < 1e-3) return;
    const a = ax.map((v) => v / len);
    let p1 = [a[2], 0, -a[0]]; const n1 = Math.hypot(...p1);
    p1 = n1 < 1e-3 ? [1, 0, 0] : p1.map((v) => v / n1);
    const p2 = [a[1] * p1[2] - a[2] * p1[1], a[2] * p1[0] - a[0] * p1[2], a[0] * p1[1] - a[1] * p1[0]];
    const floorAt = (x, z) => (x > 2.2 && x < 4.0 && z > 10.4 && z < 12.6 ? 0.57 : 0.02);
    const N = 14, K = 14;
    const rim = (f) => {
      const c = [base[0] + ax[0] * f, base[1] + ax[1] * f, base[2] + ax[2] * f];
      const spread = wrapped(f) ? Tree.wrapped : open;
      const r = (Tree.halfWidth(Math.min(f, 0.999)) / 100) * 1.35 * spread;
      // A tier goes through the doorway only if it fits; a wide one stops
      // at the wall, bunched against it, however hard he pushes.
      const nearDoor = door && c[0] > DOOR.x0 - 1.5 && c[0] < DOOR.x1 + 1.5;
      const fits = r <= 0.62;
      // The wider the tier, the further back from the wall it bunches, so
      // the jammed tiers stack along the trunk instead of lying in one plane.
      if (nearDoor && !fits) c[2] = Math.min(c[2], DOOR.z - 0.06 - 0.4 * (r - 0.62));
      const inside = nearDoor && fits && c[2] >= DOOR.z;
      const pts = [];
      for (let k = 0; k < K; k++) {
        const t = (k / K) * Math.PI * 2;
        const q = [c[0] + (p1[0] * Math.cos(t) + p2[0] * Math.sin(t)) * r, c[1] + (p1[1] * Math.cos(t) + p2[1] * Math.sin(t)) * r, c[2] + (p1[2] * Math.cos(t) + p2[2] * Math.sin(t)) * r];
        q[1] = Math.max(q[1], floorAt(q[0], q[2]));
        if (inside) {
          q[0] = Math.min(Math.max(q[0], DOOR.x0 + 0.05), DOOR.x1 - 0.05);
          q[1] = Math.min(q[1], DOOR.h - 0.05);
        } else if (door && q[2] > DOOR.z - 0.03 && c[0] > DOOR.x0 - 2 && c[0] < DOOR.x1 + 2) {
          const through = q[0] > DOOR.x0 + 0.05 && q[0] < DOOR.x1 - 0.05 && q[1] < DOOR.h - 0.05;
          if (!through) q[2] = DOOR.z - 0.03;
        }
        pts.push(q);
      }
      return { c, pts, inside, r };
    };
    const rims = [];
    for (let i = 0; i <= N; i++) rims.push(rim(i / N));
    // The tree is one figure for the painter (its tiers drawn far to near
    // within it), at `depth` if given, else at its middle; only the part
    // through the doorway is a figure of its own, inside the house.
    const outside = [], inside = [];
    const butt = [base[0] - a[0] * 0.2, base[1] - a[1] * 0.2, base[2] - a[2] * 0.2];
    outside.push({ d: cam.depth(butt), draw: (ctx) => {
      const p = cam.project(butt), q = cam.project(base); if (!p || !q) return;
      ctx.strokeStyle = "#6b4423"; ctx.lineWidth = Math.max(3, (cam.F * 0.1) / cam.view(base)[2]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    } });
    for (let i = 0; i < N; i++) {
      const A = rims[i], B = rims[i + 1], f = (i + 0.5) / N, netted = wrapped(f);
      const c = [(A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2];
      const through = A.inside && B.inside;
      // A tier with one rim through the doorway and one not stays outside:
      // its inside rim is pulled back to the wall face, not left deep in the
      // hall, so it never lands on the wall beside the frame.
      if (!through && (A.inside || B.inside)) {
        for (const R of [A, B]) if (R.inside) R.pts = R.pts.map((q) => [q[0], q[1], Math.min(q[2], DOOR.z - 0.03)]);
      }
      (through ? inside : outside).push({ d: cam.depth(c), c, draw: (ctx) => {
        const sp = A.pts.concat(B.pts).map(cam.project);
        if (sp.some((p) => !p)) return;
        const h = hull(sp);
        fillPoly(ctx, h, i % 2 ? "#2f7a3a" : "#2b7035", "#1d5226");
        // Branch tips: spikes out from the wider rim, so it reads as a fir
        // from any side, not a smooth cone.
        if (!netted) {
          const R = A.r >= B.r ? 0 : K, cx = sp.slice(R, R + K).reduce((s, p) => s + p.x, 0) / K, cy = sp.slice(R, R + K).reduce((s, p) => s + p.y, 0) / K;
          ctx.fillStyle = "#26662f";
          for (let k = 0; k < K; k++) {
            const q = sp[R + k], dx = q.x - cx, dy = q.y - cy, n = Math.hypot(dx, dy) || 1, len = Math.min(18, n * 0.22);
            const tx = -dy / n, ty = dx / n, w = len * 0.45;
            ctx.beginPath(); ctx.moveTo(q.x + tx * w, q.y + ty * w); ctx.lineTo(q.x + (dx / n) * len, q.y + (dy / n) * len); ctx.lineTo(q.x - tx * w, q.y - ty * w); ctx.fill();
          }
        }
        if (netted) {
          ctx.strokeStyle = "rgba(245,240,225,0.9)"; ctx.lineWidth = 1.4;
          for (let k = 0; k < K; k++) {
            const q = A.pts[k], toCam = [cam.C[0] - q[0], cam.C[1] - q[1], cam.C[2] - q[2]], out = [q[0] - A.c[0], q[1] - A.c[1], q[2] - A.c[2]];
            if (toCam[0] * out[0] + toCam[1] * out[1] + toCam[2] * out[2] <= 0) continue;
            const s0 = sp[k], s1 = sp[K + ((k + 3) % K)], s2 = sp[K + ((k - 3 + K) % K)];
            ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
          }
        }
      } });
    }
    // `at`, the world point the tree's figure is at (the room it's in,
    // indoors), is its middle unless given; the part through the doorway
    // is at its own middle.
    const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
    outside.sort((p, q) => q.d - p.d);
    prims.push({ d: depth == null ? cam.depth(mid) : depth, at: at || mid, draw: (ctx) => { for (const part of outside) part.draw(ctx); } });
    if (inside.length) {
      inside.sort((p, q) => q.d - p.d);
      behind.push({ d: inside.reduce((s, p) => s + p.d, 0) / inside.length, at: centre(inside.map((p) => p.c)), draw: (ctx) => { for (const part of inside) part.draw(ctx); } });
    }
  }

  // The stage-plane drawing (the robot, the tree) at a point of a story
  // line: a canvas transform from the line's pixels to the screen, the
  // plane's own perspective at that point. For a figure (`keepWide`), seen
  // nearly edge on, it's kept at least 0.6 as wide as it's tall, so he
  // never thins to a sliver; which way he faces follows the line's
  // direction on screen. The tree takes the plane as it is, so seen end on
  // it is short.
  // `faceDir`, a world direction, if given, decides which way +px (his
  // facing) points on screen, whatever the line does: he looks that way.
  function stageTransform(cam, line, px, keepWide = true, faceDir = null) {
    const G = GROUND;
    const o = cam.project(line.at(px, G)), ex = cam.project(line.at(px + 100, G)), ey = cam.project(line.at(px, G - 100));
    if (!o || !ex || !ey) return null;
    let ax = ex.x - o.x, ay = ex.y - o.y;
    const cx = ey.x - o.x, cy = ey.y - o.y, tall = Math.hypot(cx, cy);
    const wide = Math.hypot(ax, ay);
    const look = faceDir || (line.dirAt ? line.dirAt(px) : line.dir);
    const sign = look[0] * cam.r[0] + look[2] * cam.r[2] >= 0 ? 1 : -1;
    // How wide he'd be across his own height (seen from above or coming at
    // the camera, the plane goes thin however long its line looks).
    const perp = Math.abs(ax * cy - ay * cx) / (tall || 1);
    if (keepWide && perp < 0.6 * tall) {
      // Seen nearly end on: kept wide, facing the way the line (or his
      // look) runs on screen.
      ax = sign * 0.6 * tall; ay = 0;
    } else if (faceDir && Math.sign(ax) !== sign) { ax = -ax; ay = -ay; }
    const a = ax / 100, b = ay / 100, c = -cx / 100, d = -cy / 100;
    return { a, b, c, d, e: o.x - a * px - c * G, f: o.y - b * px - d * G, scale: tall / 100 };
  }

  // The inside, painted room by room. A room is convex, so its own inner
  // faces never hide one another: it's drawn as its ceiling, floor and
  // walls (each wall's room side only, with what's painted on it), then its
  // furniture and figures far to near. The rooms go far to near (the
  // camera's own room last), so a room seen through an opening is painted
  // first and the wall round the opening over it. A figure belongs to the
  // room its `at` (a world point) is in; without one, the camera's room.
  const wallsOf = (r) => [
    { axis: "z", at: r.z0, a0: r.x0, a1: r.x1, n: [0, 0, 1] },
    { axis: "z", at: r.z1, a0: r.x0, a1: r.x1, n: [0, 0, -1] },
    { axis: "x", at: r.x0, a0: r.z0, a1: r.z1, n: [1, 0, 0] },
    { axis: "x", at: r.x1, a0: r.z0, a1: r.z1, n: [-1, 0, 0] },
  ];
  const onWall = (w, o) => o[w.axis] === w.at && o.b > w.a0 && o.a < w.a1;
  // A point on a wall, `a` along it, `inset` metres out into the room.
  const wallPt = (w, a, y, inset = 0) => (w.axis === "z" ? [a, y, w.at + w.n[2] * inset] : [w.at + w.n[0] * inset, y, a]);
  const quadOn = (w, a, b, y0, y1, inset = 0) => [wallPt(w, a, y0, inset), wallPt(w, b, y0, inset), wallPt(w, b, y1, inset), wallPt(w, a, y1, inset)];
  const sees = (cam, p, n) => (cam.C[0] - p[0]) * n[0] + (cam.C[1] - p[1]) * n[1] + (cam.C[2] - p[2]) * n[2] > 0;
  // A line in the world, clipped at the near plane.
  function segment(ctx, cam, p, q) {
    let a = cam.view(p), b = cam.view(q);
    if (a[2] <= cam.near && b[2] <= cam.near) return;
    if (a[2] <= cam.near || b[2] <= cam.near) {
      const k = (cam.near - a[2]) / (b[2] - a[2]), m = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, cam.near];
      if (a[2] <= cam.near) a = m; else b = m;
    }
    const s = cam.screen(a), e = cam.screen(b);
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(e.x, e.y); ctx.stroke();
  }
  // How far the camera is from the nearest point of a room (0 inside it).
  const roomDistance = (cam, r) => Math.hypot(cam.C[0] - Motion.clamp(cam.C[0], r.x0, r.x1), cam.C[1] - Motion.clamp(cam.C[1], 0, CEIL), cam.C[2] - Motion.clamp(cam.C[2], r.z0, r.z1));

  // A room's surfaces, as draws in order, under its furniture and figures.
  // In a cutaway, the top of each far wall is a dark cap (half the wall's
  // thickness, on this side).
  function roomLayer(cam, r) {
    const under = [];
    const poly = (list, pts, fill, stroke) => list.push((ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); });
    const { x0, x1, z0, z1 } = r;
    if (cam.C[1] < CEIL) poly(under, [[x0, CEIL, z0], [x1, CEIL, z0], [x1, CEIL, z1], [x0, CEIL, z1]], "#fbf6ea", "#fbf6ea");
    if (r.floor === "tiles") {
      for (let i = 0; x0 + i * 0.5 < x1 - 1e-6; i++) for (let j = 0; z0 + j * 0.5 < z1 - 1e-6; j++) {
        const xa = x0 + i * 0.5, za = z0 + j * 0.5, xb = Math.min(x1, xa + 0.5), zb = Math.min(z1, za + 0.5), c = (i + j) % 2 ? "#b9c6cc" : "#eeeae2";
        poly(under, [[xa, 0, za], [xb, 0, za], [xb, 0, zb], [xa, 0, zb]], c, c);
      }
    } else {
      poly(under, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], r.floor);
      // Floorboards, running north and south.
      under.push((ctx) => { ctx.strokeStyle = "rgba(60,30,10,0.22)"; ctx.lineWidth = 1; for (let x = x0 + 0.2; x < x1 - 0.05; x += 0.2) segment(ctx, cam, [x, 0, z0], [x, 0, z1]); });
    }
    for (const g of INSIDE.rugs) {
      const oval = g.cx != null;
      if (roomAt(oval ? g.cx : (g.x0 + g.x1) / 2, oval ? g.cz : (g.z0 + g.z1) / 2) !== r) continue;
      const pts = oval ? Array.from({ length: 24 }, (_, k) => [g.cx + g.rx * Math.cos((k * Math.PI) / 12), 0.01, g.cz + g.rz * Math.sin((k * Math.PI) / 12)])
        : [[g.x0, 0.01, g.z0], [g.x1, 0.01, g.z0], [g.x1, 0.01, g.z1], [g.x0, 0.01, g.z1]];
      poly(under, pts, g.color, "rgba(0,0,0,0.25)");
    }
    for (const w of wallsOf(r)) {
      const cap = [wallPt(w, w.a0, CEIL), wallPt(w, w.a1, CEIL), wallPt(w, w.a1, CEIL, 0.07), wallPt(w, w.a0, CEIL, 0.07)];
      // A near wall, cut away: only its line along the floor.
      if (!sees(cam, wallPt(w, w.a0, 0), w.n)) { if (cam.C[1] > CEIL) poly(under, [wallPt(w, w.a0, 0.015), wallPt(w, w.a1, 0.015), wallPt(w, w.a1, 0.015, 0.07), wallPt(w, w.a0, 0.015, 0.07)], "#5a4a3c"); continue; }
      const holes = INSIDE.openings.filter((o) => onWall(w, o)).sort((p, q) => p.a - q.a);
      const fill = w.axis === "x" ? shade(r.wall) : r.wall;
      const piece = (a, b, y0, y1) => { if (b - a > 1e-6 && y1 - y0 > 1e-6) poly(under, quadOn(w, a, b, y0, y1), fill, fill); };
      let a = w.a0;
      for (const o of holes) { piece(a, o.a, 0, CEIL); piece(o.a, o.b, o.h, CEIL); a = o.b; }
      piece(a, w.a1, 0, CEIL);
      // The skirting board, and white trim round each opening.
      a = w.a0;
      for (const o of holes) { if (o.a > a) poly(under, quadOn(w, a, o.a, 0, 0.1, 0.005), "#fffaf0", "#d8ccb0"); a = o.b; }
      if (w.a1 > a) poly(under, quadOn(w, a, w.a1, 0, 0.1, 0.005), "#fffaf0", "#d8ccb0");
      for (const o of holes) {
        for (const q of [quadOn(w, o.a - 0.08, o.a, 0, o.h + 0.08, 0.01), quadOn(w, o.b, o.b + 0.08, 0, o.h + 0.08, 0.01), quadOn(w, o.a - 0.08, o.b + 0.08, o.h, o.h + 0.08, 0.01)]) poly(under, q, "#fffaf0", "#c8bfae");
      }
      // Windows: the snowy garden beyond, a white frame and bars, a sill.
      for (const v of INSIDE.windows.filter((v) => onWall(w, v))) {
        const mid = (v.a + v.b) / 2, ym = (v.y0 + v.y1) / 2;
        poly(under, quadOn(w, v.a, v.b, v.y0, v.y1, 0.01), "#a9cbe8");
        poly(under, quadOn(w, v.a, v.b, v.y0, v.y0 + 0.3 * (v.y1 - v.y0), 0.011), "#f3f6f9");
        for (const q of [quadOn(w, v.a - 0.06, v.a, v.y0, v.y1, 0.012), quadOn(w, v.b, v.b + 0.06, v.y0, v.y1, 0.012), quadOn(w, v.a - 0.06, v.b + 0.06, v.y1, v.y1 + 0.06, 0.012),
          quadOn(w, mid - 0.025, mid + 0.025, v.y0, v.y1, 0.012), quadOn(w, v.a, v.b, ym - 0.025, ym + 0.025, 0.012)]) poly(under, q, "#fffaf0");
        poly(under, quadOn(w, v.a - 0.1, v.b + 0.1, v.y0 - 0.06, v.y0, 0.03), "#fffaf0", "#c8bfae");
      }
      // Pictures: a frame, a sky and a hill.
      for (const v of INSIDE.pictures.filter((v) => onWall(w, v) && v.room === r.name)) {
        poly(under, quadOn(w, v.a - 0.05, v.b + 0.05, v.y0 - 0.05, v.y1 + 0.05, 0.01), "#6b4423");
        poly(under, quadOn(w, v.a, v.b, v.y0, v.y1, 0.012), v.c[0]);
        poly(under, quadOn(w, v.a, v.b, v.y0, (v.y0 + v.y1) / 2, 0.014), v.c[1]);
      }
      // A shut door: the panel, its trim, a knob.
      for (const d of INSIDE.shut.filter((d) => onWall(w, d))) {
        poly(under, quadOn(w, d.a, d.b, 0, d.h, 0.01), "#a0683a", "#6b4423");
        for (const q of [quadOn(w, d.a - 0.07, d.a, 0, d.h + 0.07, 0.012), quadOn(w, d.b, d.b + 0.07, 0, d.h + 0.07, 0.012), quadOn(w, d.a - 0.07, d.b + 0.07, d.h, d.h + 0.07, 0.012)]) poly(under, q, "#fffaf0", "#c8bfae");
        const knob = w.axis === "x" ? (w.n[0] > 0 ? d.a + 0.12 : d.b - 0.12) : d.a + 0.12;
        poly(under, quadOn(w, knob - 0.04, knob + 0.04, 0.98, 1.06, 0.03), "#e2b33c");
      }
      if (cam.C[1] > CEIL) poly(under, cap, "#5a4a3c");
    }
    return under;
  }

  // A piece of furniture as one figure: its boxes drawn far to near.
  function furniturePrim(cam, f) {
    if (f.panel) {
      // The front door, swung in on its west hinge (doorPanel).
      const pts = doorPanel(doorAngle());
      return { d: cam.depth(centre(pts)), draw: (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, "#7a3b2a", "#4a2418"); } };
    }
    const mid = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
    const parts = f.parts.map((b) => { const faces = []; boxFaces(faces, cam, b); faces.sort((p, q) => q.d - p.d); return { d: cam.depth(mid(b)), faces }; });
    parts.sort((p, q) => q.d - p.d);
    const lo = (k) => Math.min(...f.parts.map((b) => b[k])), hi = (k) => Math.max(...f.parts.map((b) => b[k]));
    return { d: cam.depth([(lo("x0") + hi("x1")) / 2, (lo("y0") + hi("y1")) / 2, (lo("z0") + hi("z1")) / 2]), draw: (ctx) => {
      for (const p of parts) for (const fc of p.faces) fc.draw(ctx);
      if (f.books && cam.C[0] < f.parts[0].x0) {
        // Book spines on the shelf's open (west) side, three rows.
        const b = f.parts[0], colors = ["#c0392b", "#2e6da4", "#3c8d4a", "#d4a017", "#8e44ad"];
        for (let row = 0; row < 3; row++) for (let i = 0; i < 10; i++) {
          const z = b.z0 + 0.08 + i * 0.112, y = 0.15 + row * 0.55;
          const sp = screenPoly(cam, [[b.x0 - 0.01, y, z], [b.x0 - 0.01, y, z + 0.09], [b.x0 - 0.01, y + 0.4 - 0.08 * ((i * 7 + row) % 3), z + 0.09], [b.x0 - 0.01, y + 0.4 - 0.08 * ((i * 7 + row) % 3), z]]);
          if (sp) fillPoly(ctx, sp, colors[(i + row * 2) % 5]);
        }
      }
      if (f.name === "fireplace" && cam.C[0] < f.parts[0].x0) {
        // Two stockings hung from the mantel.
        for (const z of [20.85, 21.95]) {
          const sp = screenPoly(cam, [[19.38, 1.0, z - 0.1], [19.38, 1.0, z + 0.1], [19.38, 0.62, z + 0.1], [19.38, 0.55, z + 0.25], [19.38, 0.48, z + 0.22], [19.38, 0.55, z - 0.1]]);
          if (sp) fillPoly(ctx, sp, "#c0392b", "#7d1f16");
          const cuff = screenPoly(cam, [[19.37, 1.0, z - 0.11], [19.37, 1.0, z + 0.11], [19.37, 0.9, z + 0.11], [19.37, 0.9, z - 0.11]]);
          if (cuff) fillPoly(ctx, cuff, "#fffaf0");
        }
      }
    } };
  }

  // An inside shot: outdoors beyond the house (seen through the windows'
  // places, the front door, and around a cutaway), the rooms, then
  // anything outdoors nearer than the house.
  function renderInside(ctx, s, cam, figure) {
    const out = [];
    for (const [x, z] of trees) fir(out, cam, x, z);
    for (const h of houses) if (h.name !== "his house") houseFaces(out, cam, h);
    for (const b of boxes) boxFaces(out, cam, b);
    const tp = truckPose(s.story);
    for (const b of truckParts) boxFaces(out, cam, b, tp);
    for (const [x, z] of truckWheels) wheel(out, cam, tp, x, z);
    const figs = [];
    figure(figs, cam, figs);
    const home = cam.C[1] < CEIL ? roomAt(cam.C[0], cam.C[2]) : null;
    const things = new Map(INSIDE.rooms.map((r) => [r, []])), loose = [];
    for (const f of INSIDE.furniture) things.get(INSIDE.rooms.find((r) => r.name === f.room)).push(furniturePrim(cam, f));
    // A figure at a point outdoors is drawn with the outdoors.
    for (const p of figs) {
      const r = p.at ? roomAt(p.at[0], p.at[2]) : home;
      if (r) things.get(r).push(p); else if (p.at) out.push(p); else loose.push(p);
    }
    const house = { x0: 6, x1: 20, z0: 16, z1: 26 }, near = roomDistance(cam, house);
    out.sort((p, q) => q.d - p.d);
    for (const p of out) if (p.d >= near) p.draw(ctx);
    // Far to near; but of two rooms sharing a wall, the one on the camera's
    // side of it is painted later, whatever their distances.
    const order = INSIDE.rooms.slice().sort((a, b) => roomDistance(cam, b) - roomDistance(cam, a));
    const later = (a, b) => {
      // +1 if a must paint after b, -1 before, 0 if they share no wall.
      const zo = a.z0 < b.z1 && b.z0 < a.z1, xo = a.x0 < b.x1 && b.x0 < a.x1;
      if (zo && a.x1 === b.x0) return cam.C[0] < a.x1 ? 1 : -1;
      if (zo && b.x1 === a.x0) return cam.C[0] > a.x0 ? 1 : -1;
      if (xo && a.z1 === b.z0) return cam.C[2] < a.z1 ? 1 : -1;
      if (xo && b.z1 === a.z0) return cam.C[2] > a.z0 ? 1 : -1;
      return 0;
    };
    for (let pass = 0; pass < order.length; pass++) for (let i = 0; i + 1 < order.length; i++) if (later(order[i], order[i + 1]) > 0) [order[i], order[i + 1]] = [order[i + 1], order[i]];
    for (const r of order) {
      const list = things.get(r);
      for (const f of roomLayer(cam, r)) f(ctx);
      list.sort((p, q) => q.d - p.d);
      for (const p of list) p.draw(ctx);
    }
    loose.sort((p, q) => q.d - p.d);
    for (const p of loose) p.draw(ctx);
    for (const p of out) if (p.d < near) p.draw(ctx);
  }

  // The plan of the ground floor, for the map in an inside shot: rooms,
  // walls with their openings, windows, furniture, the figure, and the
  // inside shots' cameras with their view cones (the current one bold).
  function drawPlan(ctx, W, H, shots, current, fig) {
    const k = 34, P = (x, z) => ({ x: W / 2 + (x - 13) * k, y: 20 + (27 - z) * k });
    const rect = (x0, z0, x1, z1, fill, stroke) => { const a = P(x0, z1), b = P(x1, z0); ctx.fillStyle = fill; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); } };
    ctx.fillStyle = "#f3f6f9"; ctx.fillRect(0, 0, W, H);
    rect(12.1, 13, 13.1, 16, "#d2d8dd");
    for (const r of INSIDE.rooms) rect(r.x0, r.z0, r.x1, r.z1, r.floor === "tiles" ? "#dcdcd4" : r.floor);
    for (const g of INSIDE.rugs) {
      ctx.fillStyle = g.color;
      if (g.cx != null) { const c = P(g.cx, g.cz); ctx.beginPath(); ctx.ellipse(c.x, c.y, g.rx * k, g.rz * k, 0, 0, 7); ctx.fill(); } else rect(g.x0, g.z0, g.x1, g.z1, g.color);
    }
    for (const f of INSIDE.furniture) for (const b of f.parts) rect(b.x0, b.z0, b.x1, b.z1, b.top || b.color, "#333");
    const ts = P(INSIDE.treeSpot[0], INSIDE.treeSpot[2]);
    ctx.strokeStyle = "#2f7a3a"; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ts.x, ts.y, 1.0 * k, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    // Walls, gaps at the openings; windows blue; the shut door brown.
    for (const r of INSIDE.rooms) for (const w of wallsOf(r)) {
      let a = w.a0;
      const line = (a, b, color, width) => { const p = P(...(w.axis === "z" ? [a, w.at] : [w.at, a])), q = P(...(w.axis === "z" ? [b, w.at] : [w.at, b])); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
      for (const o of INSIDE.openings.filter((o) => onWall(w, o)).sort((p, q) => p.a - q.a)) { line(a, o.a, "#333", 5); a = o.b; }
      line(a, w.a1, "#333", 5);
      for (const v of INSIDE.windows.filter((v) => onWall(w, v))) line(v.a, v.b, "#6fa8dc", 5);
      for (const d of INSIDE.shut.filter((d) => onWall(w, d))) line(d.a, d.b, "#a0683a", 5);
    }
    ctx.fillStyle = "#222"; ctx.font = "bold 13px sans-serif";
    for (const r of INSIDE.rooms) { const c = P(r.x0 + 0.2, r.z0 + 0.35); ctx.fillText(r.name, c.x, c.y); }
    ctx.font = "11px sans-serif";
    for (const o of INSIDE.openings) { const c = o.z != null ? P((o.a + o.b) / 2 - 0.5, o.z - 0.35) : P(o.x + 0.1, (o.a + o.b) / 2); ctx.fillText(o.name, c.x, c.y); }
    for (const f of INSIDE.furniture) if (f.parts.length) { const b = f.parts[0], c = P(b.x0, b.z0 - 0.3); ctx.fillText(f.name, c.x, c.y); }
    if (fig) {
      ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 4;
      const b = P(fig.base[0], fig.base[2]), t = P(fig.tip[0], fig.tip[2]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.fillStyle = "#4f6378"; const rp = P(fig.robot[0], fig.robot[2]); ctx.beginPath(); ctx.arc(rp.x, rp.y, 6, 0, 7); ctx.fill();
    }
    shots.forEach((sh, i) => {
      if (!sh.pos || !interiorShot(sh)) return;
      const c = P(sh.pos[0], sh.pos[2]), d = [sh.at[0] - sh.pos[0], sh.at[2] - sh.pos[2]];
      const half = (sh.fov * Math.PI) / 360, ang = Math.atan2(d[1], d[0]), L = 5;
      ctx.strokeStyle = sh === current ? "#c0392b" : "#888"; ctx.lineWidth = sh === current ? 2.5 : 1;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(ang - half) * L * k, c.y - Math.sin(ang - half) * L * k);
      ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(ang + half) * L * k, c.y - Math.sin(ang + half) * L * k); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, 7); ctx.fill();
      ctx.font = "12px sans-serif"; ctx.fillText(`${i + 1} ${sh.name}${sh.cutaway ? " (cutaway, " + sh.pos[1] + " m up)" : ""}`, c.x + 6, c.y - 6);
    });
    ctx.fillStyle = "#222"; ctx.font = "bold 14px sans-serif"; ctx.fillText("map (M): the ground floor, north up, 1 m = " + k + " px", 14, H - 14);
  }

  return {
    DOOR, CEIL, INSIDE, houses, boxes, treeFigures, inTruck, doorDepth, roomAt, interiorShot, box, doorOpen, doorPanel,
    // A thing made of boxes (`box`), as one figure for the painter.
    thing: (cam, parts) => furniturePrim(cam, { name: "thing", parts }),

    render(ctx, s, shot, W, H, figure) {
      now = s.story;
      const cam = camera(shot, W, H);
      // Sky, then the ground (all of it lies flat, under everything).
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#9cc3e6"); sky.addColorStop(1, "#e3eef7");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      for (const g of ground) {
        const sp = screenPoly(cam, g.pts.map(([x, z]) => [x, 0, z]));
        if (sp) fillPoly(ctx, sp, g.color);
      }
      if (interiorShot(shot)) { renderInside(ctx, s, cam, figure); return cam; }
      // Two layers, each sorted far to near: the buildings (houses, garage,
      // hedges, firs, the doorway's inside and frame, and any part of the
      // tree that's got inside), then everything out in front of them (the
      // truck, the front step, him, the tree, the netting). The action is
      // always in front of the house fronts, so nothing out there is ever
      // painted over by a wall, however the two sort by distance.
      const back = [], front = [];
      for (const [x, z] of trees) fir(back, cam, x, z);
      for (const h of houses) houseFaces(back, cam, h);
      for (const b of boxes) boxFaces(b.name === "front step" ? front : back, cam, b);
      const tp = truckPose(s.story);
      for (const b of truckParts) boxFaces(front, cam, b, tp);
      for (const [x, z] of truckWheels) wheel(front, cam, tp, x, z);
      figure(front, cam, back);
      for (const layer of [back, front]) {
        layer.sort((p, q) => q.d - p.d);
        for (const p of layer) p.draw(ctx);
      }
      return cam;
    },

    stageTransform,

    // The map: the world from above, every object, the figure, and each
    // shot's camera with its view cone (the current one bold).
    // In an inside shot, the plan of the ground floor instead.
    drawMap(ctx, s, W, H, shots, current, figureAt) {
      if (current && current.pos && interiorShot(current)) return drawPlan(ctx, W, H, shots, current, figureAt);
      const k = 11, ox = W / 2 - 10 * k, oz = H / 2 + 5 * k;
      const P = (x, z) => ({ x: ox + x * k, y: oz - z * k });
      ctx.fillStyle = "#f3f6f9"; ctx.fillRect(0, 0, W, H);
      const rect = (x0, z0, x1, z1, fill, stroke) => { const a = P(x0, z1), b = P(x1, z0); ctx.fillStyle = fill; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); } };
      for (const g of ground.slice(1)) { const xs = g.pts.map((p) => p[0]), zs = g.pts.map((p) => p[1]); rect(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), g.color); }
      for (const h of houses) rect(h.x0, h.z0, h.x1, h.z1, h.wall, "#555");
      // His house's rooms, faintly.
      for (const r of INSIDE.rooms) rect(r.x0, r.z0, r.x1, r.z1, "rgba(0,0,0,0)", "rgba(0,0,0,0.25)");
      for (const b of boxes) rect(b.x0, b.z0, b.x1, b.z1, b.color, "#555");
      const tp = truckPose(s.story);
      rect(tp.x - 0.9, tp.z - 2.2, tp.x + 0.9, tp.z + 2.2, "#c0392b", "#555");
      rect(DOOR.x0, DOOR.z - 0.2, DOOR.x1, DOOR.z + 0.2, "#2a1d15");
      ctx.fillStyle = "#222"; ctx.font = "11px sans-serif";
      for (const h of houses) { const c = P(h.x0 + 0.3, (h.z0 + h.z1) / 2); ctx.fillText(h.name, c.x, c.y); }
      const fig = figureAt;
      ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(P(fig.base[0], fig.base[2]).x, P(fig.base[0], fig.base[2]).y); ctx.lineTo(P(fig.tip[0], fig.tip[2]).x, P(fig.tip[0], fig.tip[2]).y); ctx.stroke();
      ctx.fillStyle = "#4f6378"; const rp = P(fig.robot[0], fig.robot[2]); ctx.beginPath(); ctx.arc(rp.x, rp.y, 5, 0, 7); ctx.fill();
      shots.forEach((sh, i) => {
        if (!sh.pos) return;
        const c = P(sh.pos[0], sh.pos[2]), d = [sh.at[0] - sh.pos[0], sh.at[2] - sh.pos[2]];
        const half = (sh.fov * Math.PI) / 360, ang = Math.atan2(d[1], d[0]), L = 14;
        ctx.strokeStyle = sh === current ? "#c0392b" : "#888"; ctx.lineWidth = sh === current ? 2.5 : 1;
        ctx.beginPath(); ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(ang - half) * L * k, c.y - Math.sin(ang - half) * L * k); ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(ang + half) * L * k, c.y - Math.sin(ang + half) * L * k); ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, 7); ctx.fill();
        ctx.fillText(`${i + 1} ${sh.name}`, c.x + 6, c.y - 6);
      });
      ctx.fillStyle = "#222"; ctx.font = "bold 14px sans-serif"; ctx.fillText("map (M): north up", 14, H - 14);
    },
  };
})();
