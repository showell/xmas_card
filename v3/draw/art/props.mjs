// Scene 1's props and set dressing, cribbed from v1 (repo root), never
// imported: the tree in volume (tree.js and world.js `treeFigures`), the
// truck (world.js `truckParts`, `wheel`), the neighbours' houses, the garage
// and the hedges (world.js `houses`, `boxes`), the cut-off netting in a heap,
// the netting over him and the scissors (scene1.js `netting`, `bagOn`,
// `tool`), his chest hatch, the dazed stars, the puff of snow and the idea
// in its thought bubble (scene1.js `hatch`, `stars`, `puff`, `idea`). World
// points are [x, y, z] in metres (x east, y up, z north); `cam` is
// crew/projection.mjs's project(). Flat art (the netting on him, the
// scissors, the hatch, the stars) is in the robot's own frame, 100 units to
// the metre, as v1 drew it.

import { Motion } from "./motion.mjs";
import { Robot } from "./robot.mjs";

// ---- tree.js: the cone of tiers.
export const Tree = {
  length: 195, width: 75, wrapped: 0.26,
  halfWidth(f) {
    const cone = Tree.width * Math.pow(1 - f, 0.95) * (f < 0.08 ? 0.7 + 3.75 * f : 1);
    return cone * (0.74 + 0.26 * ((f * 7) % 1));
  },
  // scene1.js `spring`: the branches springing open, `u` seconds after the
  // cut: they overshoot and wobble before they settle.
  spring: (u) => 1 - (1 - Tree.wrapped) * Math.exp(-7 * u) * Math.cos(16 * u),
  // scene1.js `lyingY`: how high the trunk lies off the ground, in metres, its branches `open`.
  lyingY: (open) => Motion.lerp(0.2, 0.58, Motion.clamp((open - Tree.wrapped) / (1 - Tree.wrapped), 0, 1.15)),
};

// ---- world.js's painter helpers.
function screenPoly(cam, pts) {
  const v = pts.map(cam.view), out = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length];
    const ain = a[2] > cam.near, bin = b[2] > cam.near;
    if (ain) out.push(a);
    if (ain !== bin) { const k = (cam.near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, cam.near]); }
  }
  return out.length >= 3 ? out.map(cam.screen) : null;
}
function fillPoly(ctx, sp, fill, stroke) {
  ctx.beginPath(); sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
const centre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
const faces = (cam, n, p) => (cam.C[0] - p[0]) * n[0] + (cam.C[1] - p[1]) * n[1] + (cam.C[2] - p[2]) * n[2] > 0;
function face(prims, cam, pts, normal, fill, stroke, bias = 0) {
  const c = centre(pts);
  if (normal && !faces(cam, normal, c)) return;
  prims.push({ d: cam.depth(c) - bias, draw: (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); } });
}
function shade(hex, k = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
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
// A box's faces, as one figure (world.js `boxFaces`); `P` maps a point of the box's own frame to the world.
function boxFigure(cam, b, color, top, P = (x, y, z) => [x, y, z], extra = {}) {
  const fs = [], { x0, x1, y0, y1, z0, z1 } = b, edge = "rgba(0,0,0,0.25)";
  const Q = (pts) => pts.map((p) => P(...p));
  const nrm = (n) => { const o = P(0, 0, 0), q = P(n[0], n[1], n[2]); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
  face(fs, cam, Q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]), nrm([0, 0, -1]), color, edge);
  face(fs, cam, Q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), nrm([0, 0, 1]), color, edge);
  face(fs, cam, Q([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]), nrm([-1, 0, 0]), shade(color), edge);
  face(fs, cam, Q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]), nrm([1, 0, 0]), shade(color), edge);
  face(fs, cam, Q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), nrm([0, 1, 0]), top ?? color, edge);
  if (extra.window) {
    // The cab's windows: the windscreen and the side windows, dark glass.
    const g = "#2a3a48";
    face(fs, cam, Q([[x0 + 0.1, 1.2, z1 + 0.01], [x1 - 0.1, 1.2, z1 + 0.01], [x1 - 0.1, 1.75, z1 + 0.01], [x0 + 0.1, 1.75, z1 + 0.01]]), nrm([0, 0, 1]), g, null, 0.05);
    for (const [x, n] of [[x0 - 0.01, -1], [x1 + 0.01, 1]]) face(fs, cam, Q([[x, 1.2, z0 + 0.15], [x, 1.2, z1 - 0.15], [x, 1.75, z1 - 0.15], [x, 1.75, z0 + 0.15]]), nrm([n, 0, 0]), g, null, 0.05);
  }
  fs.sort((p, q) => q.d - p.d);
  const mid = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return { d: cam.depth(mid), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}

// ---- The set dressing outside (world.js `houses`, `boxes`), as data: his
// neighbours on both sides, the houses across the street, the garage at the
// top of his driveway, the hedges on his property lines.
const HOUSES = [
  { x0: -19, x1: -3, z0: 16, z1: 26, h: 5.5, wall: "#c9d3dc", facing: "south" },
  { x0: 25, x1: 40, z0: 16, z1: 26, h: 5.5, wall: "#d9c2b0", facing: "south" },
  { x0: -19, x1: -3, z0: -26, z1: -16, h: 5.5, wall: "#d6c2b0", facing: "north" },
  // The neighbour's house the establishing wide is shot from (v1's camera 1).
  { x0: -1, x1: 9, z0: -26, z1: -16, h: 6.2, wall: "#c9b9a6", facing: "north" },
  { x0: 12, x1: 26, z0: -26, z1: -16, h: 5.5, wall: "#b8c4cf", facing: "north" },
  { x0: 29, x1: 42, z0: -26, z1: -16, h: 5.5, wall: "#d6c2b0", facing: "north" },
];
const BOXES = [
  { b: { x0: 1.0, x1: 6.0, z0: 16, z1: 23, y0: 0, y1: 3.0 }, color: "#d9cbb2", top: "#f7f9fb" },      // the garage
  { b: { x0: -0.45, x1: 0.45, z0: 5.6, z1: 24, y0: 0, y1: 1.3 }, color: "#4f7a55", top: "#e9f0ea" },  // the west hedge
  { b: { x0: 21.55, x1: 22.45, z0: 5.6, z1: 24, y0: 0, y1: 1.3 }, color: "#4f7a55", top: "#e9f0ea" }, // the east hedge
];
export function neighbourhood(prims, cam) {
  for (const h of HOUSES) {
    // A house whose face is right at the camera (the one the wide is shot from) is behind it.
    const front = h.facing === "south" ? h.z0 : h.z1, out = h.facing === "south" ? -1 : 1, back = h.facing === "south" ? h.z1 : h.z0;
    if (cam.C[0] > h.x0 && cam.C[0] < h.x1 && Math.abs(cam.C[2] - front) < 1) continue;
    for (let x = h.x0; x < h.x1 - 1e-6; x += 1) for (let y = 0; y < h.h - 1e-6; y += 1) {
      const xb = Math.min(h.x1, x + 1), yb = Math.min(h.h, y + 1);
      face(prims, cam, [[x, y, front], [xb, y, front], [xb, yb, front], [x, yb, front]], [0, 0, out], h.wall, null);
    }
    for (const [x, nx] of [[h.x0, -1], [h.x1, 1]]) {
      face(prims, cam, [[x, 0, h.z0], [x, 0, h.z1], [x, h.h, h.z1], [x, h.h, h.z0]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
      face(prims, cam, [[x, h.h, h.z0], [x, h.h, h.z1], [x, h.h + 2.6, (h.z0 + h.z1) / 2]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
    }
    face(prims, cam, [[h.x0, 0, back], [h.x1, 0, back], [h.x1, h.h, back], [h.x0, h.h, back]], [0, 0, -out], shade(h.wall), null);
    const ridge = (h.z0 + h.z1) / 2;
    for (const [z, nz] of [[h.z0, -1], [h.z1, 1]]) face(prims, cam, [[h.x0 - 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h + 2.6, ridge], [h.x0 - 0.3, h.h + 2.6, ridge]], [0, 0.8, nz], "#eef2f5", "#7a4a2a", -0.2);
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) face(prims, cam, [[x, 3.2, front + out * 0.02], [x + 1.4, 3.2, front + out * 0.02], [x + 1.4, 4.4, front + out * 0.02], [x, 4.4, front + out * 0.02]], [0, 0, out], "#9cc3e6", "#fffaf0", 1.0);
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 6.8) face(prims, cam, [[x, 1.0, front + out * 0.02], [x + 1.4, 1.0, front + out * 0.02], [x + 1.4, 2.2, front + out * 0.02], [x, 2.2, front + out * 0.02]], [0, 0, out], "#9cc3e6", "#fffaf0", 1.0);
  }
  for (const { b, color, top } of BOXES) prims.push(boxFigure(cam, b, color, top));
}

// ---- The truck (world.js): in its own frame, metres from its middle, nose
// toward +z. The world places it by his wheel, 1.0 m ahead of its middle.
const TRUCK_PARTS = [
  { b: { x0: -0.85, x1: 0.85, z0: -2.2, z1: 2.2, y0: 0.25, y1: 0.45 }, color: "#333" },
  { b: { x0: -0.9, x1: 0.9, z0: 1.4, z1: 2.2, y0: 0.45, y1: 1.15 }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: -0.9, x1: 0.9, z0: 0, z1: 1.4, y0: 0.45, y1: 1.9 }, color: "#c0392b", top: "#d04a3c", window: true },
  { b: { x0: -0.9, x1: 0.9, z0: -2.2, z1: 0, y0: 0.45, y1: 0.55 }, color: "#7d241a", top: "#7d241a" },
  { b: { x0: -0.9, x1: -0.78, z0: -2.2, z1: 0, y0: 0.55, y1: 0.95 }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: 0.78, x1: 0.9, z0: -2.2, z1: 0, y0: 0.55, y1: 0.95 }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: -0.9, x1: 0.9, z0: -0.12, z1: 0, y0: 0.55, y1: 0.95 }, color: "#a83024", top: "#d04a3c" },
];
const TRUCK_WHEELS = [[-0.95, -1.65], [0.95, -1.65], [-0.95, 1.3], [0.95, 1.3]];
export const TRUCK_WHEEL_AHEAD_METRES = 1.0;
export function truck(prims, cam, wheel, heading) {
  const c = Math.cos(heading), s = Math.sin(heading);
  const mx = wheel[0] - s * TRUCK_WHEEL_AHEAD_METRES, mz = wheel[1] - c * TRUCK_WHEEL_AHEAD_METRES;
  const P = (lx, y, lz) => [mx + lx * c + lz * s, y, mz - lx * s + lz * c];
  for (const p of TRUCK_PARTS) prims.push(boxFigure(cam, p.b, p.color, p.top, P, { window: p.window }));
  for (const [lx, lz] of TRUCK_WHEELS) {
    const ctr = P(lx, 0.4, lz), out = P(lx + (lx < 0 ? -0.3 : 0.3), 0.4, lz);
    prims.push({ d: cam.depth(out), draw: (ctx) => {
      const p = cam.project(ctr); if (!p) return;
      const r = (cam.F * 0.4) / cam.view(ctr)[2];
      const side = Math.abs(cam.f[0] * c - cam.f[2] * s);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.35, r * side), r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#aaa"; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(r * 0.15, r * side * 0.4), r * 0.4, 0, 0, 7); ctx.fill();
    } });
  }
}

// ---- The tree in volume (world.js `treeFigures`): a cone of tiers from base
// to tip, each tier the outline of its two rims seen from the camera. The
// netting (`net` 1) pulls the tiers in tight (`loose` lets them bulge, the
// careless re-bag); `open` is how far the rest have sprung. At the front
// door (`door`: { x0, x1, z, h }) a tier that doesn't fit bunches against
// the wall. `bands`: the rope's twine round the bundle; `bow`: tied in a bow.
export function treeFigures(prims, cam, base, tip, { net = 0, loose = 0, open = 1, door = null, floorAt = () => 0.02, bands = false, bow = false, squeeze = 0 } = {}) {
  const ax = [tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]], len = Math.hypot(...ax);
  if (len < 1e-3) return;
  const a = ax.map((v) => v / len);
  let p1 = [a[2], 0, -a[0]]; const n1 = Math.hypot(...p1);
  p1 = n1 < 1e-3 ? [1, 0, 0] : p1.map((v) => v / n1);
  const p2 = [a[1] * p1[2] - a[2] * p1[1], a[2] * p1[0] - a[0] * p1[2], a[0] * p1[1] - a[1] * p1[0]];
  const N = 14, K = 14;
  const rim = (f) => {
    const c = [base[0] + ax[0] * f, base[1] + ax[1] * f, base[2] + ax[2] * f];
    const spread = net > 0 ? Tree.wrapped * (1 + loose * (0.6 + 0.4 * Math.sin(f * 9))) : open;
    const nearDoor = door && c[0] > door.x0 - 1.5 && c[0] < door.x1 + 1.5;
    // Shoved into the doorway (`squeeze` 0..1), the tiers by the base fold
    // back and squash: narrower, and pressed flat against the wall.
    const r = (Tree.halfWidth(Math.min(f, 0.999)) / 100) * 1.35 * spread * (nearDoor ? 1 - 0.3 * squeeze * Math.max(0, 1 - 1.5 * f) : 1);
    const fits = r <= 0.62;
    if (nearDoor && !fits) c[2] = Math.min(c[2], door.z - 0.06 - 0.4 * (r - 0.62));
    const inside = nearDoor && fits && c[2] >= door.z;
    const pts = [];
    for (let k = 0; k < K; k++) {
      const t = (k / K) * Math.PI * 2;
      const q = [c[0] + (p1[0] * Math.cos(t) + p2[0] * Math.sin(t)) * r, c[1] + (p1[1] * Math.cos(t) + p2[1] * Math.sin(t)) * r, c[2] + (p1[2] * Math.cos(t) + p2[2] * Math.sin(t)) * r];
      q[1] = Math.max(q[1], floorAt(q[0], q[2]));
      if (inside) { q[0] = Math.min(Math.max(q[0], door.x0 + 0.05), door.x1 - 0.05); q[1] = Math.min(q[1], door.h - 0.05); }
      else if (door && q[2] > door.z - 0.03 && c[0] > door.x0 - 2 && c[0] < door.x1 + 2) {
        const through = q[0] > door.x0 + 0.05 && q[0] < door.x1 - 0.05 && q[1] < door.h - 0.05;
        if (!through) q[2] = door.z - 0.03;
      }
      pts.push(q);
    }
    return { c, pts, inside, r };
  };
  const rims = [];
  for (let i = 0; i <= N; i++) rims.push(rim(i / N));
  const outside = [], inside = [];
  const butt = [base[0] - a[0] * 0.2, base[1] - a[1] * 0.2, base[2] - a[2] * 0.2];
  outside.push({ d: cam.depth(butt), draw: (ctx) => {
    const p = cam.project(butt), q = cam.project(base); if (!p || !q) return;
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = Math.max(3, (cam.F * 0.1) / cam.view(base)[2]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  } });
  for (let i = 0; i < N; i++) {
    const A = rims[i], B = rims[i + 1], netted = net > 0;
    const c = [(A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2];
    const through = A.inside && B.inside;
    if (!through && (A.inside || B.inside)) for (const R of [A, B]) if (R.inside) R.pts = R.pts.map((q) => [q[0], q[1], Math.min(q[2], door.z - 0.03)]);
    (through ? inside : outside).push({ d: cam.depth(c), c, draw: (ctx) => {
      const sp = A.pts.concat(B.pts).map(cam.project);
      if (sp.some((p) => !p)) return;
      fillPoly(ctx, hull(sp), i % 2 ? "#2f7a3a" : "#2b7035", "#1d5226");
      if (!netted) {
        const R = A.r >= B.r ? 0 : K, cx = sp.slice(R, R + K).reduce((s, p) => s + p.x, 0) / K, cy = sp.slice(R, R + K).reduce((s, p) => s + p.y, 0) / K;
        ctx.fillStyle = "#26662f";
        for (let k = 0; k < K; k++) {
          const q = sp[R + k], dx = q.x - cx, dy = q.y - cy, n = Math.hypot(dx, dy) || 1, l = Math.min(18, n * 0.22), tx = -dy / n, ty = dx / n, w = l * 0.45;
          ctx.beginPath(); ctx.moveTo(q.x + tx * w, q.y + ty * w); ctx.lineTo(q.x + (dx / n) * l, q.y + (dy / n) * l); ctx.lineTo(q.x - tx * w, q.y - ty * w); ctx.fill();
        }
      } else {
        ctx.strokeStyle = "rgba(245,240,225,0.9)"; ctx.lineWidth = 1.4;
        for (let k = 0; k < K; k++) {
          const q = A.pts[k], toCam = [cam.C[0] - q[0], cam.C[1] - q[1], cam.C[2] - q[2]], out = [q[0] - A.c[0], q[1] - A.c[1], q[2] - A.c[2]];
          if (toCam[0] * out[0] + toCam[1] * out[1] + toCam[2] * out[2] <= 0) continue;
          const s0 = sp[k], s1 = sp[K + ((k + 3) % K)], s2 = sp[K + ((k - 3 + K) % K)];
          ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
        }
        // The rope's twine round the bundle: bands at a third and two thirds.
        if (bands && (i === 4 || i === 9)) {
          const ring = A.pts.filter((q) => { const out = [q[0] - A.c[0], q[1] - A.c[1], q[2] - A.c[2]]; return (cam.C[0] - q[0]) * out[0] + (cam.C[1] - q[1]) * out[1] + (cam.C[2] - q[2]) * out[2] > 0; }).map(cam.project).filter(Boolean);
          ctx.strokeStyle = "#c9a45a"; ctx.lineWidth = Math.max(2, (cam.F * 0.03) / Math.max(0.5, cam.view(A.c)[2]));
          ctx.beginPath(); ring.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
        }
      }
    } });
  }
  if (bow) {
    // The shorter rope tied in a bow round the bundle's middle, on top.
    const m = rims[6], top = [m.c[0], m.c[1] + m.r + 0.02, m.c[2]];
    outside.push({ d: cam.depth(top) - 0.3, draw: (ctx) => {
      const p = cam.project(top); if (!p) return;
      const r = Math.max(4, (cam.F * 0.09) / cam.view(top)[2]);
      ctx.strokeStyle = "#c9a45a"; ctx.fillStyle = "#d8b56a"; ctx.lineWidth = Math.max(1.5, r * 0.25);
      for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(p.x + sgn * r * 0.8, p.y - r * 0.2, r * 0.8, r * 0.45, sgn * 0.4, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - r * 0.5, p.y + r * 1.1); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + r * 0.6, p.y + r * 1.0); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.25, 0, 7); ctx.fill();
    } });
  }
  const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
  outside.sort((p, q) => q.d - p.d);
  prims.push({ d: cam.depth(mid), at: mid, draw: (ctx) => { for (const part of outside) part.draw(ctx); } });
  if (inside.length) {
    inside.sort((p, q) => q.d - p.d);
    prims.push({ d: inside.reduce((s, p) => s + p.d, 0) / inside.length + 0.8, at: centre(inside.map((p) => p.c)), draw: (ctx) => { for (const part of inside) part.draw(ctx); } });
  }
}

// ---- scene1.js `netting`: the netting cut off and crumpled in a heap, at a
// world point on the ground, sized to the camera.
export function heap(prims, cam, at, size = 1) {
  prims.push({ d: cam.depth(at), draw: (ctx) => {
    const p = cam.project(at); if (!p) return;
    const k = ((cam.F * 0.01) / cam.view(at)[2]) * size;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
    nettingFlat(ctx, { x: 0, y: 0 });
    ctx.restore();
  } });
}
export function nettingFlat(ctx, at, shadow = true) {
  if (shadow) { ctx.fillStyle = "rgba(60,80,100,0.15)"; ctx.beginPath(); ctx.ellipse(at.x, at.y, 40, 6, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "#1d5226"; ctx.lineWidth = 3.5; ctx.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    const cx = at.x + (Motion.random(33, i) - 0.5) * 56, cy = at.y - 6 - Motion.random(34, i) * 12;
    ctx.beginPath(); ctx.ellipse(cx, cy, 8 + Motion.random(35, i) * 12, 4 + Motion.random(36, i) * 6, (Motion.random(37, i) - 0.5) * 1.2, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = "#efe6cc"; ctx.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    const cx = at.x + (Motion.random(33, i) - 0.5) * 56, cy = at.y - 6 - Motion.random(34, i) * 12;
    ctx.beginPath(); ctx.ellipse(cx, cy, 8 + Motion.random(35, i) * 12, 4 + Motion.random(36, i) * 6, (Motion.random(37, i) - 0.5) * 1.2, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = "#d8cba6"; ctx.lineWidth = 1.2;
  for (let i = 0; i < 10; i++) {
    const x0 = at.x + (Motion.random(38, i) - 0.5) * 60, x1 = x0 + (Motion.random(39, i) - 0.5) * 30;
    ctx.beginPath(); ctx.moveTo(x0, at.y - 2); ctx.lineTo(x1, at.y - 12 - Motion.random(40, i) * 10); ctx.stroke();
  }
}

// The rope off the bag: a short length of twine, loosely curled on the
// ground (or coiled, by the door), at a world point. (v1 drew the twine on
// the netting only; the loose rope is drawn in its colours.)
export function ropeOnGround(prims, cam, at, coiled = false) {
  prims.push({ d: cam.depth(at) - 0.05, draw: (ctx) => {
    const p = cam.project(at); if (!p) return;
    const k = (cam.F * 0.01) / cam.view(at)[2];
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
    ctx.strokeStyle = "#c9a45a"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath();
    if (coiled) for (let i = 0; i < 3; i++) ctx.ellipse(2 * i, -2, 14 - 2 * i, 4 - i * 0.6, 0, 0, 7);
    else { ctx.moveTo(-30, -1); ctx.bezierCurveTo(-15, -9, -5, 5, 8, -3); ctx.bezierCurveTo(16, -8, 24, 2, 32, -2); }
    ctx.stroke();
    ctx.restore();
  } });
}

// The scissors lying on the lawn where he dropped them (scene1.js `tool`, flat).
export function scissorsOnGround(prims, cam, at) {
  prims.push({ d: cam.depth(at) - 0.05, draw: (ctx) => {
    const p = cam.project(at); if (!p) return;
    const k = (cam.F * 0.01) / cam.view(at)[2];
    ctx.save(); ctx.translate(p.x, p.y - 1); ctx.scale(k, k * 0.6);
    scissors(ctx, { at: { x: 0, y: 0 }, facing: 1, open: 0.35, scale: 0.9 });
    ctx.restore();
  } });
}

// scene1.js `tool`: scissors, open by `open`, in his own frame or on the ground.
export function scissors(ctx, tl) {
  ctx.save(); ctx.lineCap = "round";
  const sc = tl.scale || 1;
  ctx.translate(tl.at.x, tl.at.y); ctx.rotate(tl.spin || 0); ctx.scale(tl.facing === 1 ? -sc : sc, sc);
  const open = tl.open ?? 0.3, P = 2;
  ctx.lineJoin = "round";
  for (const sgn of [-1, 1]) {
    const tipY = sgn * 7 * open;
    ctx.beginPath(); ctx.moveTo(P + 1.5, -sgn * 1.6);
    ctx.quadraticCurveTo(-9, sgn * 3 * open - sgn * 1.2, -20, tipY);
    ctx.quadraticCurveTo(-9, sgn * 3 * open + sgn * 1.2, P - 1.5, sgn * 1.2);
    ctx.closePath(); ctx.fillStyle = sgn < 0 ? "#c9d0d6" : "#aeb7bf"; ctx.fill();
    ctx.strokeStyle = "#5f6870"; ctx.lineWidth = 0.6; ctx.stroke();
    const ly = -sgn * (3.4 + 2 * open);
    ctx.strokeStyle = "#d9772b"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(P + 1.5, -sgn * 1.2); ctx.lineTo(P + 4.5, ly * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(P + 7.8, ly, 3.4, 2.1, -sgn * 0.35, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = "#3d454c"; ctx.beginPath(); ctx.arc(P, 0, 1.1, 0, 7); ctx.fill();
  ctx.restore();
}

// scene1.js `bagOn`: the netting on him, the outline of all of him side on
// plus a margin, cinched at the antenna and the ankles, with a window at his
// face; `slip` 0..1 rides it off over his head as he wriggles free. In his
// own frame, ground at 0.
export function bagOn(ctx, pose, slip = 0) {
  const G = 0, S = Robot.size, J = Robot.joints(pose, G), w0 = (p) => Robot.localToWorld(pose, G, p);
  const up = J.up, side = { x: -up.y, y: up.x };
  const w = (p) => w0({ x: p.x + up.x * 90 * slip, y: p.y + up.y * 90 * slip });
  ctx.save(); ctx.globalAlpha = 1 - slip * slip;
  const pt = (b, a, o) => w({ x: b.x + up.x * a + side.x * o, y: b.y + up.y * a + side.y * o });
  const pts = [
    pt(J.neck, S.headH + 16, 0),
    pt(J.neck, S.headH, -S.headW / 2 - 6), pt(J.neck, S.headH, S.headW / 2 + 6),
    pt(J.hip, S.torso, -S.width / 2 - 7), pt(J.hip, S.torso, S.width / 2 + 7),
    pt(J.hip, 0, -S.width / 2 - 7), pt(J.hip, 0, S.width / 2 + 7),
    w(J.legs[0].joint), w(J.legs[1].joint), w(J.legs[0].end), w(J.legs[1].end),
  ];
  const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const out = pts.map((p) => { const dx = p.x - cx, dy = p.y - cy, n = Math.hypot(dx, dy) || 1; return { x: p.x + (dx / n) * 6, y: p.y + (dy / n) * 6 }; });
  const h2 = hull(out);
  const hc = w({ x: J.neck.x + up.x * 14 + Math.cos(pose.lean) * 16, y: J.neck.y + up.y * 14 + Math.sin(pose.lean) * 16 });
  const xs = h2.map((p) => p.x), ys = h2.map((p) => p.y);
  const x0 = Math.min(...xs) - 10, x1 = Math.max(...xs) + 10, y0 = Math.min(...ys) - 10, y1 = Math.max(...ys) + 10, h = y1 - y0;
  const mesh = (color, width, step) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    for (let x = x0 - h; x < x1 + h; x += step) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + h, y1); ctx.moveTo(x + h, y0); ctx.lineTo(x, y1); ctx.stroke(); }
  };
  ctx.save();
  ctx.beginPath(); h2.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7);
  ctx.fillStyle = "rgba(29,82,38,0.2)"; ctx.fill("evenodd");
  ctx.clip("evenodd");
  mesh("#1d5226", 1.8, 11);
  mesh("#efe6cc", 1.0, 22);
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7); ctx.clip();
  ctx.globalAlpha = 0.6; mesh("#efe6cc", 0.8, 14); ctx.restore();
  ctx.fillStyle = "#efe6cc";
  for (const p of [out[0], { x: (out[9].x + out[10].x) / 2, y: (out[9].y + out[10].y) / 2 }]) { ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); }
  ctx.restore();
}

// scene1.js `hatch`: his tool stash, a hatch in his chest, its lid swung up
// `open` (0..1). In his own frame, ground at 0.
export function hatch(ctx, pose, open) {
  const q = Robot.spot(pose, 0, "chest"), f = pose.facing * Robot.turnScale(pose);
  ctx.save(); ctx.translate(q.x, q.y); ctx.scale(f, 1);
  ctx.fillStyle = "#1f2732"; ctx.fillRect(-2, -6, 13, 11);
  ctx.strokeStyle = "#9aa3ab"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, 3); ctx.lineTo(8, -3); ctx.stroke();
  ctx.fillStyle = "#b8c6d4"; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.rect(-2, -6 - 11 * open, 13, 11 * (1 - 0.15 * open)); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// scene1.js `stars`: dazed stars circling over his head. In his own frame.
export function stars(ctx, t, pose) {
  const head = Robot.localToWorld(pose, 0, { x: 0, y: -pose.hip - 60 });
  ctx.fillStyle = "#f2c230";
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + (i * 2 * Math.PI) / 3, x = head.x + Math.cos(a) * 22, y = head.y - 30 + Math.sin(a) * 7;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.5 : 6, b = (k * Math.PI) / 5 - Math.PI / 2; ctx.lineTo(x + r * Math.cos(b), y + r * Math.sin(b)); }
    ctx.closePath(); ctx.fill();
  }
}

// scene1.js `puff`: snow and needles thrown off as the branches burst open,
// `dt` seconds after, round a world point.
export function puff(prims, cam, at, dt) {
  if (dt < 0 || dt > 0.7) return;
  prims.push({ d: cam.depth(at) - 1.5, draw: (ctx) => {
    const p = cam.project(at); if (!p) return;
    const k = (cam.F * 0.01) / cam.view(at)[2];
    for (let i = 0; i < 14; i++) {
      const a = Motion.random(41, i) * Math.PI - Math.PI, r = 30 + dt * (90 + Motion.random(42, i) * 80);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - dt / 0.7)})`;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r * 1.3 * k, p.y - 40 * k + Math.sin(a) * r * 0.6 * k, (5 + dt * 10) * k, 0, 7); ctx.fill();
    }
  } });
}

// scene1.js `idea`: the idea in a big thought bubble over him, at (x, y) on
// a pane W by H (v1's 960 by 540, scaled), kept on screen: first the open
// tree going at the doorway and bumping the frame, then the wrapped bundle
// sliding right through. `u` 0..1 runs the two. v3: two thirds of v1's
// size, and beside his head (the side with more room) rather than over it,
// so it never covers him.
export function idea(ctx, x, y, u, W, H, flip = false) {
  const k = (H / 540) * 0.66, rx = 215, ry = 145, sx = x / k, sy = y / k, Wk = W / k, Hk = H / k;
  ctx.save(); ctx.scale(k, k);
  const left = sx > Wk / 2, want = left ? sx - rx - 90 : sx + rx + 90;
  const cx = Math.min(Wk - rx - 20, Math.max(rx + 20, want)), cy = Math.min(Hk - ry - 16, Math.max(ry + 16, sy - 60));
  ctx.fillStyle = "#f4f8fc"; ctx.strokeStyle = "#5f7890"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
  const ang = Math.atan2(sy - 10 - cy, sx - cx), ex = cx + Math.cos(ang) * rx, ey = cy + Math.sin(ang) * ry;
  for (const [f, r] of [[0.15, 5], [0.4, 8], [0.7, 12]]) { ctx.beginPath(); ctx.arc(Motion.lerp(sx, ex, f), Motion.lerp(sy - 10, ey, f), r, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(cx, cy, rx - 6, ry - 6, 0, 0, 7); ctx.clip();
  if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
  let bumpAt = null;
  const g = cy + 70, dx = cx + 60;
  ctx.fillStyle = "#eef3f7"; ctx.fillRect(cx - rx, g, rx * 2, ry);
  ctx.fillStyle = "#e3ecf4"; ctx.fillRect(cx - rx, cy - ry, rx * 2, g - cy + ry);
  ctx.fillStyle = "#2a1d15"; ctx.fillRect(dx - 18, g - 90, 36, 90);
  ctx.fillStyle = "#fffaf0"; ctx.fillRect(dx - 24, g - 96, 6, 96); ctx.fillRect(dx + 18, g - 96, 6, 96); ctx.fillRect(dx - 24, g - 96, 48, 6);
  const tri = (tipX, half, len, netted) => {
    ctx.fillStyle = "#2f7a3a"; ctx.strokeStyle = "#1d5226"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tipX, g - 45); ctx.lineTo(tipX - len, g - 45 - half); ctx.lineTo(tipX - len, g - 45 + half); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6b4423"; ctx.fillRect(tipX - len - 14, g - 49, 14, 8);
    if (!netted) {
      ctx.fillStyle = "#26662f";
      for (let i = 10; i < len; i += 14) { const hh = half * (i / len); for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tipX - i - 5, g - 45 + sg * hh); ctx.lineTo(tipX - i, g - 45 + sg * (hh + 10)); ctx.lineTo(tipX - i + 5, g - 45 + sg * hh); ctx.fill(); } }
    } else {
      ctx.strokeStyle = "#f5f0e1"; ctx.lineWidth = 1.2;
      for (let i = 6; i < len; i += 9) { const hh = half * (i / len); ctx.beginPath(); ctx.moveTo(tipX - i, g - 45 - hh); ctx.lineTo(tipX - i - 9, g - 45 + hh); ctx.moveTo(tipX - i, g - 45 + hh); ctx.lineTo(tipX - i - 9, g - 45 - hh); ctx.stroke(); }
    }
  };
  if (u < 0.5) {
    const v = Math.min(1, u / 0.3), bump = u > 0.3 ? Math.sin((u - 0.3) * 60) * 3 * (1 - (u - 0.3) / 0.2) : 0;
    tri(dx - 150 + 150 * v + bump, 56, 120, false);
    if (u > 0.3) bumpAt = { x: flip ? 2 * cx - (dx - 70) : dx - 70, y: cy - 40 };
  } else tri(dx - 120 + 300 * Math.min(1, (u - 0.5) / 0.45), 14, 120, true);
  ctx.fillStyle = "#e3ecf4"; ctx.fillRect(dx + 24, cy - ry, cx + rx - dx, g - cy + ry);
  ctx.restore();
  if (bumpAt) { ctx.save(); ctx.scale(k, k); ctx.fillStyle = "#c0392b"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.fillText("bump!", bumpAt.x, bumpAt.y); ctx.restore(); }
}
