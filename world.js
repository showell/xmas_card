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

  const DOOR = { x0: 10.38, x1: 11.38, z: 16, h: 2.1 };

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
    box("front step", 10.22, 11.54, 15.75, 16, 0, 0.15, "#b9b3a8"),
    // The truck, nose north into the driveway, tailgate to the street.
    box("truck chassis", 2.25, 3.95, 10.4, 14.8, 0.25, 0.45, "#333"),
    box("hood", 2.2, 4.0, 14.0, 14.8, 0.45, 1.15, "#c0392b", { top: "#d04a3c" }),
    box("cab", 2.2, 4.0, 12.6, 14.0, 0.45, 1.9, "#c0392b", { top: "#d04a3c", window: true }),
    box("bed floor", 2.2, 4.0, 10.4, 12.6, 0.45, 0.55, "#7d241a", { top: "#7d241a" }),
    box("bed west wall", 2.2, 2.32, 10.4, 12.6, 0.55, 0.95, "#c0392b", { top: "#d04a3c" }),
    box("bed east wall", 3.88, 4.0, 10.4, 12.6, 0.55, 0.95, "#c0392b", { top: "#d04a3c" }),
    box("bed front wall", 2.2, 4.0, 12.48, 12.6, 0.55, 0.95, "#a83024", { top: "#d04a3c" }),
  ];
  const wheels = [[2.15, 10.95], [4.05, 10.95], [2.15, 13.9], [4.05, 13.9]];
  const ground = [
    { pts: [[-80, -60], [90, -60], [90, 60], [-80, 60]], color: "#f3f6f9" },
    { pts: [[-80, -4], [90, -4], [90, 4], [-80, 4]], color: "#9aa3ab" },
    { pts: [[-80, 4], [90, 4], [90, 5.6], [-80, 5.6]], color: "#d7dde2" },
    { pts: [[-80, -5.6], [90, -5.6], [90, -4], [-80, -4]], color: "#d7dde2" },
    { pts: [[1.6, 5.6], [4.6, 5.6], [4.6, 16], [1.6, 16]], color: "#c9d0d6" },
    { pts: [[10.38, 5.6], [11.38, 5.6], [11.38, 16], [10.38, 16]], color: "#d2d8dd" },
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

  function boxFaces(prims, cam, b) {
    const { x0, x1, z0, z1, y0, y1 } = b, edge = "rgba(0,0,0,0.25)";
    face(prims, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], b.color, edge);
    face(prims, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], b.color, edge);
    face(prims, cam, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(b.color), edge);
    face(prims, cam, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(b.color), edge);
    face(prims, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], b.top || b.color, edge);
    if (b.window) {
      face(prims, cam, [[x0 + 0.15, 1.2, z0 - 0.01], [x1 - 0.15, 1.2, z0 - 0.01], [x1 - 0.15, 1.8, z0 - 0.01], [x0 + 0.15, 1.8, z0 - 0.01]], [0, 0, -1], "#bfe0f5", null, 0.3);
      for (const x of [x0 - 0.01, x1 + 0.01]) face(prims, cam, [[x, 1.2, z0 + 0.15], [x, 1.2, z1 - 0.5], [x, 1.8, z1 - 0.5], [x, 1.8, z0 + 0.15]], [x < x0 ? -1 : 1, 0, 0], "#bfe0f5", null, 0.3);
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
        if (xa < DOOR.x0) face(prims, cam, [[xa, 0, front], [DOOR.x0, 0, front], [DOOR.x0, h.h, front], [xa, h.h, front]], [0, 0, out], h.wall, null);
        if (xb > DOOR.x1) face(prims, cam, [[DOOR.x1, 0, front], [xb, 0, front], [xb, h.h, front], [DOOR.x1, h.h, front]], [0, 0, out], h.wall, null);
        face(prims, cam, [[DOOR.x0, DOOR.h, front], [DOOR.x1, DOOR.h, front], [DOOR.x1, h.h, front], [DOOR.x0, h.h, front]], [0, 0, out], h.wall, null);
        continue;
      }
      face(prims, cam, [[xa, 0, front], [xb, 0, front], [xb, h.h, front], [xa, h.h, front]], [0, 0, out], h.wall, null);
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
      face(prims, cam, [[x, y, z], [x + 1.4, y, z], [x + 1.4, y + 1.2, z], [x, y + 1.2, z]], [0, 0, out], "#9cc3e6", "#fffaf0", 0.4);
    }
    if (h.name === "the neighbour's house (camera 1)") return;
    if (isHis) doorFaces(prims, cam, front);
  }

  function doorFaces(prims, cam, front) {
    const { x0, x1, h } = DOOR, z = front;
    // The hall: dark, a metre in.
    face(prims, cam, [[x0, 0, z + 1], [x1, 0, z + 1], [x1, h, z + 1], [x0, h, z + 1]], null, "#2a1d15", null);
    face(prims, cam, [[x0, 0, z], [x0, 0, z + 1], [x0, h, z + 1], [x0, h, z]], null, "#3a2a1e", null);
    face(prims, cam, [[x1, 0, z], [x1, 0, z + 1], [x1, h, z + 1], [x1, h, z]], null, "#3a2a1e", null);
    // The panel, swung in 70 degrees on its east hinge, the wreath on it.
    const a = (70 * Math.PI) / 180, px = x1 - Math.cos(a) * 0.95, pz = z + Math.sin(a) * 0.95;
    face(prims, cam, [[x1, 0, z + 0.02], [px, 0, pz], [px, h - 0.05, pz], [x1, h - 0.05, z + 0.02]], null, "#7a3b2a", "#4a2418", -0.1);
    const w = [(x1 + px) / 2, 1.5, (z + pz) / 2];
    prims.push({ d: cam.depth(w) - 0.2, draw: (ctx) => {
      const p = cam.project(w); if (!p) return;
      const r = (cam.F * 0.2) / cam.view(w)[2];
      ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
    } });
    // The frame: jambs to the ground and the head, standing proud.
    for (const [xa, xb] of [[x0 - 0.1, x0], [x1, x1 + 0.1]]) face(prims, cam, [[xa, 0, z - 0.03], [xb, 0, z - 0.03], [xb, h + 0.1, z - 0.03], [xa, h + 0.1, z - 0.03]], [0, 0, -1], "#fffaf0", "#c8bfae", 0.5);
    face(prims, cam, [[x0 - 0.1, h, z - 0.03], [x1 + 0.1, h, z - 0.03], [x1 + 0.1, h + 0.12, z - 0.03], [x0 - 0.1, h + 0.12, z - 0.03]], [0, 0, -1], "#fffaf0", "#c8bfae", 0.5);
  }

  // A sprite standing at a world point: a snowy fir far behind the houses.
  function fir(prims, cam, x, z) {
    const b = [x, 0, z], top = [x, 7, z];
    prims.push({ d: cam.depth(b), draw: (ctx) => {
      const pb = cam.project(b), pt = cam.project(top); if (!pb || !pt) return;
      const hgt = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - hgt * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + hgt * 0.3, pb.y); ctx.fill();
    } });
  }

  function wheel(prims, cam, x, z) {
    const c = [x, 0.4, z];
    prims.push({ d: cam.depth(c) - 0.05, draw: (ctx) => {
      const p = cam.project(c); if (!p) return;
      const r = (cam.F * 0.4) / cam.view(c)[2];
      const side = Math.abs(cam.f[0]);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.35, r * side), r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#aaa"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.15, r * side * 0.4), r * 0.4, 0, 0, 7); ctx.fill();
    } });
  }

  // The stage-plane drawing (the robot, the tree) at a point of a story
  // line: a canvas transform from the line's pixels to the screen, the
  // plane's own perspective at that point. For a figure (`keepWide`), seen
  // nearly edge on, it's kept at least 0.6 as wide as it's tall, so he
  // never thins to a sliver; which way he faces follows the line's
  // direction on screen. The tree takes the plane as it is, so seen end on
  // it is short.
  function stageTransform(cam, line, px, keepWide = true) {
    const G = GROUND;
    const o = cam.project(line.at(px, G)), ex = cam.project(line.at(px + 100, G)), ey = cam.project(line.at(px, G - 100));
    if (!o || !ex || !ey) return null;
    let ax = ex.x - o.x, ay = ex.y - o.y;
    const cx = ey.x - o.x, cy = ey.y - o.y, tall = Math.hypot(cx, cy);
    const wide = Math.hypot(ax, ay);
    if (keepWide && wide < 0.6 * tall) {
      const sign = line.dir[0] * cam.r[0] + line.dir[2] * cam.r[2] >= 0 ? 1 : -1;
      ax = sign * 0.6 * tall; ay = 0;
    }
    const a = ax / 100, b = ay / 100, c = -cx / 100, d = -cy / 100;
    return { a, b, c, d, e: o.x - a * px - c * G, f: o.y - b * px - d * G, scale: tall / 100 };
  }

  return {
    DOOR, houses, boxes,

    render(ctx, s, shot, W, H, figure) {
      const cam = camera(shot, W, H);
      // Sky, then the ground (all of it lies flat, under everything).
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#9cc3e6"); sky.addColorStop(1, "#e3eef7");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      for (const g of ground) {
        const sp = screenPoly(cam, g.pts.map(([x, z]) => [x, 0, z]));
        if (sp) fillPoly(ctx, sp, g.color);
      }
      const prims = [];
      for (const [x, z] of trees) fir(prims, cam, x, z);
      for (const h of houses) houseFaces(prims, cam, h);
      for (const b of boxes) boxFaces(prims, cam, b);
      for (const [x, z] of wheels) wheel(prims, cam, x, z);
      figure(prims, cam);
      prims.sort((p, q) => q.d - p.d);
      for (const p of prims) p.draw(ctx);
      return cam;
    },

    stageTransform,

    // The map: the world from above, every object, the figure, and each
    // shot's camera with its view cone (the current one bold).
    drawMap(ctx, s, W, H, shots, current, figureAt) {
      const k = 11, ox = W / 2 - 10 * k, oz = H / 2 + 5 * k;
      const P = (x, z) => ({ x: ox + x * k, y: oz - z * k });
      ctx.fillStyle = "#f3f6f9"; ctx.fillRect(0, 0, W, H);
      const rect = (x0, z0, x1, z1, fill, stroke) => { const a = P(x0, z1), b = P(x1, z0); ctx.fillStyle = fill; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); } };
      for (const g of ground.slice(1)) { const xs = g.pts.map((p) => p[0]), zs = g.pts.map((p) => p[1]); rect(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), g.color); }
      for (const h of houses) rect(h.x0, h.z0, h.x1, h.z1, h.wall, "#555");
      for (const b of boxes) rect(b.x0, b.z0, b.x1, b.z1, b.color, "#555");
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
