// The drawing (architecture.md, layer 4; roles.md, the renderer).
// draw(world, camera, pane, ctx, set) paints one pane, W by H pixels, from
// ctx's origin: the set (the lawn, the street, the snow, the house and its
// lights, the rooms), the fixtures, the props at their places and the actors
// at theirs, with facing and gesture, through that camera. No story logic
// and no timing: everything it draws is read from the snapshot, the set and
// the camera. The art is v1's (art/, copies of v1's robot.js, pets.js and
// motion.js; the house, rooms and painter's algorithm cribbed from v1's
// world.js).
//
//   setOf(solved) -> the set: the floor plan, and which states of each door are open
//   draw(world, camera, pane = { width, height }, ctx, set) -> { stubs: [captions drawn], drawn: [actors painted] }
//
// Stubs (roles.md, the showrunner: stubs with captions beat storyboards):
// a prop other than a door is a small box with its name; a gesture other
// than "walking" and any face are captioned over their actor; the cat and
// held or worn props are not drawn yet (no snapshot in the demo has them).

import { project } from "../crew/projection.mjs";
import { Motion } from "./art/motion.mjs";
import { Pets } from "./art/pets.mjs";
import { Robot } from "./art/robot.mjs";

// The rooms under the sky; every other room is inside the house.
export const OUTDOOR_ROOMS = ["lawn"];
// The ceiling inside (v1's CEIL), and the house's height outside, to the eaves.
export const CEILING_METRES = 2.6;
const EAVES_METRES = 5.0, ROOF_RISE_METRES = 2.4;
// The openings' heights: a door, else an arch.
const DOOR_HEIGHT = 2.1, ARCH_HEIGHT = 2.3;
// v1's colours.
const ROOM_LOOK = {
  kitchen: { floor: "tiles", wall: "#d6eadf" },
  hall: { floor: "#946640", wall: "#efe2c4" },
  "living room": { floor: "#a0683a", wall: "#f3e3c3" },
};
const ROOM_DEFAULT = { floor: "#9a7a58", wall: "#ddd5c2" };
const FIXTURE_LOOK = { armchair: ["#8e3b46", "#a3485a"], oven: ["#3d4650", "#22282e"], counter: ["#f2f2ee", "#9aa3ab"] };
const FIXTURE_DEFAULT = ["#8a7a6a", "#a08f7e"];
const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };

export function setOf(solved) {
  const openStates = new Map();
  for (const o of solved.plan.openings) if (o.door) {
    const m = solved.world.machines.get(o.door);
    openStates.set(o.door, new Set(m?.openStates ?? []));
  }
  return Object.freeze({ plan: solved.plan, openStates });
}

// ---- v1's painter: polygons clipped at the near plane, faces by depth.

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
function fillPoly(ctx, sp, fill, stroke) {
  ctx.beginPath(); sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
const centre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
const poly = (cam, pts, fill, stroke) => (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); };
const faces = (cam, n, p) => (cam.C[0] - p[0]) * n[0] + (cam.C[1] - p[1]) * n[1] + (cam.C[2] - p[2]) * n[2] > 0;
// A face for the painter, drawn if it faces the camera.
function face(prims, cam, pts, normal, fill, stroke, bias = 0) {
  const c = centre(pts);
  if (normal && !faces(cam, normal, c)) return;
  prims.push({ d: cam.depth(c) - bias, draw: poly(cam, pts, fill, stroke) });
}
function shade(hex, k = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
}
function boxFaces(prims, cam, b, color, top) {
  const { x0, x1, z0, z1, y0, y1 } = b, edge = "rgba(0,0,0,0.25)";
  face(prims, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], color, edge);
  face(prims, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], color, edge);
  face(prims, cam, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(color), edge);
  face(prims, cam, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(color), edge);
  face(prims, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], top ?? color, edge);
}
// One figure for the painter: a piece of furniture, its faces far to near.
function boxFigure(cam, b, color, top) {
  const fs = []; boxFaces(fs, cam, b, color, top); fs.sort((p, q) => q.d - p.d);
  return { d: cam.depth([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2]), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}

// ---- The set as data, from the floor plan.

function houseOf(plan) {
  const inside = [...plan.rooms.entries()].filter(([n]) => !OUTDOOR_ROOMS.includes(n)).map(([, b]) => b);
  return { x0: Math.min(...inside.map((b) => b.x0)), x1: Math.max(...inside.map((b) => b.x1)), z0: Math.min(...inside.map((b) => b.z0)), z1: Math.max(...inside.map((b) => b.z1)) };
}
const openingHeight = (o) => (o.door ? DOOR_HEIGHT : ARCH_HEIGHT);
function doorOpen(world, set, o) {
  if (!o.door) return true;
  const obj = world.objects.get(o.door), state = obj?.states?.[o.door];
  return set.openStates.get(o.door)?.has(state) ?? false;
}

// ---- Outside: snow, street, firs, the house and its lights.

function outdoors(prims, cam, world, set, house) {
  const G = (pts, color) => prims.push({ d: Infinity, ground: true, draw: poly(cam, pts.map(([x, z]) => [x, 0, z]), color) });
  G([[-80, -60], [100, -60], [100, 80], [-80, 80]], "#f3f6f9");
  G([[-80, -8], [100, -8], [100, -2.4], [-80, -2.4]], "#9aa3ab");
  G([[-80, -2.4], [100, -2.4], [100, -0.8], [-80, -0.8]], "#d7dde2");
  const door = set.plan.openings.find((o) => o.z === house.z0 && o.door);
  if (door) G([[door.a, -0.8], [door.b, -0.8], [door.b, house.z0], [door.a, house.z0]], "#d2d8dd");
  // Snowy firs behind the house, in a row (v1's `fir`).
  for (let i = 0; i < 16; i++) {
    const x = house.x0 - 20 + i * 4.6 + 2 * Motion.random(71, i), z = house.z1 + 10 + 3 * Motion.random(72, i);
    const base = [x, 0, z], tip = [x, 7, z];
    prims.push({ d: cam.depth(base), draw: (ctx) => {
      const pb = cam.project(base), pt = cam.project(tip); if (!pb || !pt) return;
      const h = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - h * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + h * 0.3, pb.y); ctx.fill();
      ctx.fillStyle = "#eef3f6"; ctx.beginPath(); ctx.moveTo(pt.x - h * 0.08, pt.y + h * 0.25); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pt.x + h * 0.08, pt.y + h * 0.25); ctx.fill();
    } });
  }
  houseFaces(prims, cam, world, set, house);
}

// v1's houseFaces: the front wall in metre squares round the front door (so
// a figure sorts against the right part), the sides, the back, a gable roof
// with snow, windows, the doorway (dark hall, or the shut panel with its
// wreath), and his simple string of lights along the eaves.
function houseFaces(prims, cam, world, set, h) {
  const wall = "#e8d6b0", front = h.z0;
  const door = set.plan.openings.find((o) => o.z === front);
  for (let x = h.x0; x < h.x1 - 1e-6; x += 1) {
    const xa = x, xb = Math.min(h.x1, x + 1);
    for (let y = 0; y < EAVES_METRES - 1e-6; y += 1) {
      const yb = Math.min(EAVES_METRES, y + 1);
      if (door && xb > door.a && xa < door.b && y < DOOR_HEIGHT) {
        // Round the doorway: the wall beside it and above it only.
        if (xa < door.a) face(prims, cam, [[xa, y, front], [door.a, y, front], [door.a, yb, front], [xa, yb, front]], [0, 0, -1], wall);
        if (xb > door.b) face(prims, cam, [[door.b, y, front], [xb, y, front], [xb, yb, front], [door.b, yb, front]], [0, 0, -1], wall);
        if (yb > DOOR_HEIGHT) face(prims, cam, [[Math.max(xa, door.a), DOOR_HEIGHT, front], [Math.min(xb, door.b), DOOR_HEIGHT, front], [Math.min(xb, door.b), yb, front], [Math.max(xa, door.a), yb, front]], [0, 0, -1], wall);
        continue;
      }
      face(prims, cam, [[xa, y, front], [xb, y, front], [xb, yb, front], [xa, yb, front]], [0, 0, -1], wall);
    }
  }
  for (const [x, nx] of [[h.x0, -1], [h.x1, 1]]) {
    face(prims, cam, [[x, 0, h.z0], [x, 0, h.z1], [x, EAVES_METRES, h.z1], [x, EAVES_METRES, h.z0]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
    face(prims, cam, [[x, EAVES_METRES, h.z0], [x, EAVES_METRES, h.z1], [x, EAVES_METRES + ROOF_RISE_METRES, (h.z0 + h.z1) / 2]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
  }
  face(prims, cam, [[h.x0, 0, h.z1], [h.x1, 0, h.z1], [h.x1, EAVES_METRES, h.z1], [h.x0, EAVES_METRES, h.z1]], [0, 0, 1], shade(wall));
  const ridge = (h.z0 + h.z1) / 2;
  for (const [z, nz] of [[h.z0, -1], [h.z1, 1]]) {
    face(prims, cam, [[h.x0 - 0.3, EAVES_METRES, z + nz * 0.3], [h.x1 + 0.3, EAVES_METRES, z + nz * 0.3], [h.x1 + 0.3, EAVES_METRES + ROOF_RISE_METRES, ridge], [h.x0 - 0.3, EAVES_METRES + ROOF_RISE_METRES, ridge]], [0, 0.8, nz], "#eef2f5", "#7a4a2a", -0.2);
  }
  // Windows: a row upstairs, and downstairs clear of the door.
  const wins = [];
  for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) wins.push([x, 3.0]);
  for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 4.2) if (!door || x + 1.4 < door.a - 0.5 || x > door.b + 0.5) wins.push([x, 1.0]);
  for (const [x, y] of wins) {
    const z = front - 0.02;
    face(prims, cam, [[x, y, z], [x + 1.4, y, z], [x + 1.4, y + 1.2, z], [x, y + 1.2, z]], [0, 0, -1], "#f6d98a", "#fffaf0", 1.0);
  }
  if (door) doorway(prims, cam, world, set, door, front);
  // The lights: one simple string along the front eaves, alternating colours.
  const bulbs = [];
  for (let x = h.x0 + 0.2, k = 0; x < h.x1; x += 0.5, k++) bulbs.push({ p: [x, EAVES_METRES - 0.12 - 0.08 * Math.abs(Math.sin(x * 2.1)), front - 0.05], c: ["#ff5a4a", "#ffd23a", "#4ad06a", "#4aa8ff"][k % 4] });
  prims.push({ d: cam.depth([(h.x0 + h.x1) / 2, EAVES_METRES, front]) - 0.6, draw: (ctx) => {
    ctx.strokeStyle = "#2f3a2f"; ctx.lineWidth = 1; ctx.beginPath();
    bulbs.forEach((b, i) => { const p = cam.project(b.p); if (!p) return; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
    for (const b of bulbs) {
      const p = cam.project(b.p); if (!p) continue;
      const r = Math.max(1.5, (cam.F * 0.05) / cam.view(b.p)[2]);
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(p.x, p.y + r, r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,240,180,0.25)"; ctx.beginPath(); ctx.arc(p.x, p.y + r, r * 2.4, 0, 7); ctx.fill();
    }
  } });
}

function doorway(prims, cam, world, set, o, z) {
  const open = doorOpen(world, set, o), h = DOOR_HEIGHT;
  const dark = [poly(cam, [[o.a - 3, 0, z + 3], [o.b + 3, 0, z + 3], [o.b + 3, 4, z + 3], [o.a - 3, 4, z + 3]], "#1f1610"),
    poly(cam, [[o.a, 0, z], [o.a, 0, z + 1], [o.a, h, z + 1], [o.a, h, z]], "#3a2a1e"),
    poly(cam, [[o.b, 0, z], [o.b, 0, z + 1], [o.b, h, z + 1], [o.b, h, z]], "#3a2a1e")];
  // Open: swung in on its west hinge, back along the hall's side (v1's doorPanel).
  const a = open ? (95 * Math.PI) / 180 : 0, px = o.a + Math.cos(a) * (o.b - o.a), pz = z + Math.sin(a) * (o.b - o.a);
  const panel = [[o.a, 0, z + 0.02], [px, 0, pz], [px, h - 0.05, pz], [o.a, h - 0.05, z + 0.02]];
  const wreathAt = [(o.a + px) / 2, 1.5, (z + pz) / 2 - 0.02];
  const wreath = (ctx) => {
    const p = cam.project(wreathAt); if (!p) return;
    const r = (cam.F * 0.2) / cam.view(wreathAt)[2];
    ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
  };
  const mid = cam.depth([(o.a + o.b) / 2, 1.05, z]);
  prims.push({ d: mid + 2, draw: (ctx) => { for (const f of dark) f(ctx); if (open) { poly(cam, panel, "#5a2c1f", "#3a1c12")(ctx); wreath(ctx); } } });
  if (!open) prims.push({ d: mid - 0.5, draw: (ctx) => { poly(cam, panel, "#7a3b2a", "#4a2418")(ctx); wreath(ctx); } });
  const frame = [[[o.a - 0.1, 0, z - 0.03], [o.a, 0, z - 0.03], [o.a, h + 0.1, z - 0.03], [o.a - 0.1, h + 0.1, z - 0.03]],
    [[o.b, 0, z - 0.03], [o.b + 0.1, 0, z - 0.03], [o.b + 0.1, h + 0.1, z - 0.03], [o.b, h + 0.1, z - 0.03]],
    [[o.a - 0.1, h, z - 0.03], [o.b + 0.1, h, z - 0.03], [o.b + 0.1, h + 0.12, z - 0.03], [o.a - 0.1, h + 0.12, z - 0.03]]];
  prims.push({ d: mid - 1.0, draw: (ctx) => { for (const q of frame) poly(cam, q, "#fffaf0", "#c8bfae")(ctx); } });
  // The front step.
  const step = { x0: o.a - 0.15, x1: o.b + 0.15, y0: 0, y1: 0.15, z0: z - 0.3, z1: z };
  prims.push(boxFigure(cam, step, "#b9b3a8"));
}

// ---- Inside: v1's roomLayer and its order of rooms, far to near.

const wallsOf = (r) => [
  { axis: "z", at: r.z0, a0: r.x0, a1: r.x1, n: [0, 0, 1] },
  { axis: "z", at: r.z1, a0: r.x0, a1: r.x1, n: [0, 0, -1] },
  { axis: "x", at: r.x0, a0: r.z0, a1: r.z1, n: [1, 0, 0] },
  { axis: "x", at: r.x1, a0: r.z0, a1: r.z1, n: [-1, 0, 0] },
];
const wallPt = (w, a, y, inset = 0) => (w.axis === "z" ? [a, y, w.at + w.n[2] * inset] : [w.at + w.n[0] * inset, y, a]);
const quadOn = (w, a, b, y0, y1, inset = 0) => [wallPt(w, a, y0, inset), wallPt(w, b, y0, inset), wallPt(w, b, y1, inset), wallPt(w, a, y1, inset)];
const onWall = (w, o) => (w.axis === "z" ? o.z === w.at : o.x === w.at) && o.b > w.a0 && o.a < w.a1;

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

function roomLayer(cam, name, r, openings, roofless, house) {
  const look = ROOM_LOOK[name] ?? ROOM_DEFAULT, under = [];
  const { x0, x1, z0, z1 } = r;
  if (!roofless) under.push(poly(cam, [[x0, CEILING_METRES, z0], [x1, CEILING_METRES, z0], [x1, CEILING_METRES, z1], [x0, CEILING_METRES, z1]], "#fbf6ea", "#fbf6ea"));
  if (look.floor === "tiles") {
    for (let i = 0; x0 + i * 0.5 < x1 - 1e-6; i++) for (let j = 0; z0 + j * 0.5 < z1 - 1e-6; j++) {
      const xa = x0 + i * 0.5, za = z0 + j * 0.5, xb = Math.min(x1, xa + 0.5), zb = Math.min(z1, za + 0.5), c = (i + j) % 2 ? "#b9c6cc" : "#eeeae2";
      under.push(poly(cam, [[xa, 0, za], [xb, 0, za], [xb, 0, zb], [xa, 0, zb]], c, c));
    }
  } else {
    under.push(poly(cam, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], look.floor));
    under.push((ctx) => { ctx.strokeStyle = "rgba(60,30,10,0.22)"; ctx.lineWidth = 1; for (let x = x0 + 0.2; x < x1 - 0.05; x += 0.2) segment(ctx, cam, [x, 0, z0], [x, 0, z1]); });
  }
  for (const w of wallsOf(r)) {
    // A near wall, cut away: only its line along the floor (seen from above, a cap).
    if (!faces(cam, w.n, wallPt(w, w.a0, 0))) { if (roofless) under.push(poly(cam, [wallPt(w, w.a0, 0.015), wallPt(w, w.a1, 0.015), wallPt(w, w.a1, 0.015, 0.07), wallPt(w, w.a0, 0.015, 0.07)], "#5a4a3c")); continue; }
    const holes = openings.filter((o) => onWall(w, o)).sort((p, q) => p.a - q.a);
    const fill = w.axis === "x" ? shade(look.wall) : look.wall;
    const piece = (a, b, y0, y1) => { if (b - a > 1e-6 && y1 - y0 > 1e-6) under.push(poly(cam, quadOn(w, a, b, y0, y1), fill, fill)); };
    let a = w.a0;
    for (const o of holes) { piece(a, o.a, 0, CEILING_METRES); piece(o.a, o.b, openingHeight(o), CEILING_METRES); a = o.b; }
    piece(a, w.a1, 0, CEILING_METRES);
    // The skirting board, and white trim round each opening.
    a = w.a0;
    for (const o of holes) { if (o.a > a) under.push(poly(cam, quadOn(w, a, o.a, 0, 0.1, 0.005), "#fffaf0", "#d8ccb0")); a = o.b; }
    if (w.a1 > a) under.push(poly(cam, quadOn(w, a, w.a1, 0, 0.1, 0.005), "#fffaf0", "#d8ccb0"));
    for (const o of holes) {
      const oh = openingHeight(o);
      for (const q of [quadOn(w, o.a - 0.08, o.a, 0, oh + 0.08, 0.01), quadOn(w, o.b, o.b + 0.08, 0, oh + 0.08, 0.01), quadOn(w, o.a - 0.08, o.b + 0.08, oh, oh + 0.08, 0.01)]) under.push(poly(cam, q, "#fffaf0", "#c8bfae"));
    }
    // A window on an outside wall (the house's north or south face), the snowy garden beyond.
    if (w.axis === "z" && (w.at === house.z0 || w.at === house.z1)) {
      const mid = (w.a0 + w.a1) / 2, half = Math.min(0.8, (w.a1 - w.a0) / 4);
      const clear = !holes.some((o) => o.b > mid - half - 0.3 && o.a < mid + half + 0.3);
      if (clear) {
        const va = mid - half, vb = mid + half, y0 = 1.0, y1 = 2.1, ym = (y0 + y1) / 2;
        under.push(poly(cam, quadOn(w, va, vb, y0, y1, 0.01), "#a9cbe8"));
        under.push(poly(cam, quadOn(w, va, vb, y0, y0 + 0.3 * (y1 - y0), 0.011), "#f3f6f9"));
        for (const q of [quadOn(w, va - 0.06, va, y0, y1, 0.012), quadOn(w, vb, vb + 0.06, y0, y1, 0.012), quadOn(w, va - 0.06, vb + 0.06, y1, y1 + 0.06, 0.012),
          quadOn(w, mid - 0.025, mid + 0.025, y0, y1, 0.012), quadOn(w, va, vb, ym - 0.025, ym + 0.025, 0.012)]) under.push(poly(cam, q, "#fffaf0"));
        under.push(poly(cam, quadOn(w, va - 0.1, vb + 0.1, y0 - 0.06, y0, 0.03), "#fffaf0", "#c8bfae"));
      }
    }
    if (roofless) under.push(poly(cam, [wallPt(w, w.a0, CEILING_METRES), wallPt(w, w.a1, CEILING_METRES), wallPt(w, w.a1, CEILING_METRES, 0.07), wallPt(w, w.a0, CEILING_METRES, 0.07)], "#5a4a3c"));
  }
  return under;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roomDistance = (cam, r) => Math.hypot(cam.C[0] - clamp(cam.C[0], r.x0, r.x1), cam.C[1] - clamp(cam.C[1], 0, CEILING_METRES), cam.C[2] - clamp(cam.C[2], r.z0, r.z1));

// ---- The figures: v1's flat drawings stood up in the world, square to the
// camera, at 100 drawing units to the metre (v1's scale), turned by how
// side-on the camera sees them (v1's stageTransform, simplified).

const GAIT_STRIDE = 26;
function figure(cam, world, name, o, t, drawn) {
  const [x, z] = o.place.point, y = o.place.heightMetres ?? 0, foot = [x, y, z];
  const dir = [Math.sin(o.facingRadians), 0, Math.cos(o.facingRadians)];
  const side = dir[0] * cam.r[0] + dir[2] * cam.r[2], away = dir[0] * cam.f[0] + dir[2] * cam.f[2];
  // The gait, from the snapshot (gait: { law, metresAlong, metresTotal } | null)
  // when the world gives one; until then, from the gesture's name. The legs
  // are phased by how far along the walk he is, in drawing units (100 to the
  // metre), so his feet plant as he goes (v1's walkFeet); without a gait, by
  // how far along his heading he stands.
  const gait = o.gait ?? null, walking = gait !== null || o.gesture === "walking";
  const along = gait ? gait.metresAlong * 100 : (x * dir[0] + z * dir[2]) * 100;
  return { d: cam.depth([x, y + 0.7, z]), at: foot, name, draw: (ctx) => {
    const p = cam.project(foot), up = cam.project([x, y + 1, z]);
    if (!p || !up) return;
    const s = Math.hypot(up.x - p.x, up.y - p.y) / 100;
    if (s < 0.02) return;
    drawn.add(name);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    // The frame's roll (the knocked-over cameraman) tips the figures with the world.
    ctx.rotate(Math.atan2(up.x - p.x, p.y - up.y));
    const facing = side >= 0 ? 1 : -1;
    if (name === "dog") {
      Pets.dog(ctx, 0, 0, t, walking ? { pose: "trot", u: ((along / 60) % 1 + 1) % 1, facing } : { pose: "sit", facing, look: null });
    } else if (name === "robot" || name === "wife") {
      const gait = walking ? Motion.walkFeet(along, GAIT_STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
      const pose = { x: 0, facing, turn: Math.max(0.45, Math.abs(side)), hip: 54 + gait.bob, lean: walking ? 0.05 : 0, feet: gait.feet, hands: [null, null], tilt: 0,
        mood: "calm", time: t, armSwing: walking ? Math.sin((along / (2 * GAIT_STRIDE)) * 2 * Math.PI) : 0, ...(name === "wife" ? WIFE : {}) };
      if (away > 0.75) Robot.backView(ctx, pose); else Robot.draw(ctx, pose, 0);
    } else {
      stubCaption(ctx, name, 0, -40);
    }
    ctx.restore();
  } };
}

function stubCaption(ctx, text, x, y) {
  ctx.save();
  ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 10;
  ctx.fillStyle = "rgba(255,255,210,0.9)"; ctx.fillRect(x - w / 2, y - 14, w, 18);
  ctx.strokeStyle = "#7a6a20"; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, y - 14, w, 18);
  ctx.fillStyle = "#3a3010"; ctx.fillText(text, x, y);
  ctx.restore();
}

// A prop not yet drawn: a small box where it is, captioned (a stub).
function propStub(cam, name, o) {
  const [x, z] = o.place.point, y = o.place.heightMetres ?? 0;
  const b = { x0: x - 0.12, x1: x + 0.12, y0: y, y1: y + 0.2, z0: z - 0.12, z1: z + 0.12 };
  const box = boxFigure(cam, b, "#c9a0dc");
  return { d: box.d, at: [x, y, z], draw: (ctx) => { box.draw(ctx); const p = cam.project([x, y + 0.3, z]); if (p) stubCaption(ctx, `${name} (stub)`, p.x, p.y); } };
}

// ---- One pane.

export function draw(world, camera, pane, ctx, set) {
  const W = pane.width, H = pane.height, t = world.seconds;
  const cam = project(camera, W, H), plan = set.plan, house = houseOf(plan), stubs = [], drawn = new Set();
  const indoorRooms = [...plan.rooms.entries()].filter(([n]) => !OUTDOOR_ROOMS.includes(n));
  const camRoom = indoorRooms.find(([, r]) => cam.C[0] >= r.x0 && cam.C[0] < r.x1 && cam.C[2] >= r.z0 && cam.C[2] < r.z1 && cam.C[1] < CEILING_METRES);
  const roofless = cam.C[1] > EAVES_METRES + ROOF_RISE_METRES;
  const inside = !!camRoom || roofless;

  // The sky, then the ground and everything outdoors.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // What's in each place: fixtures and figures, by room ("" outdoors).
  const contents = new Map([["", []], ...indoorRooms.map(([n]) => [n, []])]);
  const roomOf = (p) => { const hit = indoorRooms.find(([, r]) => p[0] >= r.x0 && p[0] <= r.x1 && p[1] >= r.z0 && p[1] <= r.z1); return hit ? hit[0] : ""; };
  for (const [name, f] of plan.fixturePlaces) {
    const [c, top] = FIXTURE_LOOK[name] ?? FIXTURE_DEFAULT;
    contents.get(roomOf([(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2])).push(boxFigure(cam, { x0: f.x0, x1: f.x1, z0: f.z0, z1: f.z1, y0: 0, y1: f.heightMetres ?? CEILING_METRES }, c, top));
  }
  const frontDoor = plan.openings.find((o) => o.z === house.z0 && o.door);
  for (const [name, o] of world.objects) {
    if (o.kind === "actors") {
      // Seen from outside, one just in through the open front door is still
      // drawn, behind the wall round the doorway.
      const room = roomOf(o.place.point), [px, pz] = o.place.point;
      const inDoorway = room !== "" && frontDoor && doorOpen(world, set, frontDoor) && pz < house.z0 + 2.5 && px > frontDoor.a - 1 && px < frontDoor.b + 1;
      contents.get(inDoorway && !inside ? "" : room).push(figure(cam, world, name, o, t, drawn));
      const words = [o.gesture && o.gesture !== "walking" ? o.gesture : null, o.face].filter(Boolean);
      if (words.length) { stubs.push(`${name}: ${words.join(", ")}`); contents.get(roomOf(o.place.point)).push(captionFor(cam, o, words.join(", "))); }
    } else if (o.kind === "props" && o.place.opening === undefined && !o.holder && !o.wearer) {
      stubs.push(`${name}: a box`);
      contents.get(roomOf(o.place.point)).push(propStub(cam, name, o));
    }
  }

  const out = [];
  if (!inside) outdoors(out, cam, world, set, house);
  else {
    // From inside (or above), the snow round the house.
    out.push({ d: Infinity, draw: poly(cam, [[-80, 0, -60], [100, 0, -60], [100, 0, 80], [-80, 0, 80]].map((p) => [p[0], -0.01, p[2]]), "#f3f6f9") });
  }
  out.push(...contents.get(""));
  out.sort((p, q) => q.d - p.d);
  for (const p of out) p.draw(ctx);
  if (inside) {
    // Far to near; but of two rooms sharing a wall, the one on the camera's
    // side of it is painted later, whatever their distances (v1).
    const order = indoorRooms.slice().sort((a, b) => roomDistance(cam, b[1]) - roomDistance(cam, a[1]));
    const later = ([, a], [, b]) => {
      const zo = a.z0 < b.z1 && b.z0 < a.z1, xo = a.x0 < b.x1 && b.x0 < a.x1;
      if (zo && a.x1 === b.x0) return cam.C[0] < a.x1 ? 1 : -1;
      if (zo && b.x1 === a.x0) return cam.C[0] > a.x0 ? 1 : -1;
      if (xo && a.z1 === b.z0) return cam.C[2] < a.z1 ? 1 : -1;
      if (xo && b.z1 === a.z0) return cam.C[2] > a.z0 ? 1 : -1;
      return 0;
    };
    for (let pass = 0; pass < order.length; pass++) for (let i = 0; i + 1 < order.length; i++) if (later(order[i], order[i + 1]) > 0) [order[i], order[i + 1]] = [order[i + 1], order[i]];
    for (const [name, r] of order) {
      for (const f of roomLayer(cam, name, r, plan.openings, roofless, house)) f(ctx);
      const list = contents.get(name).sort((p, q) => q.d - p.d);
      for (const p of list) p.draw(ctx);
    }
  }
  if (!inside) snow(ctx, W, H, t);
  return { stubs, drawn: [...drawn].sort() };
}

function captionFor(cam, o, text) {
  const [x, z] = o.place.point, top = [x, (o.place.heightMetres ?? 0) + 1.75, z];
  return { d: cam.depth(top) - 0.5, draw: (ctx) => { const p = cam.project(top); if (p) stubCaption(ctx, text, p.x, p.y); } };
}

// Falling snow over an outdoor frame: a function of the story second alone.
function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}
