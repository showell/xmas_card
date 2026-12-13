// The truck's look: a red pickup of boxes (chassis, bonnet, cab with dark
// windows, the bed with its sides and tailgate) and four wheels, in its own
// frame [x right, y up, z forward], metres from its middle, nose toward +z.
// The world places it by its wheel (truck.mjs), WHEEL_AHEAD metres ahead of
// its middle (the drawn front wheels are a little further forward, at
// 1.3 m). Pushes its parts into `prims` for the painter (draw/polygons.mjs).
//
//   truckArt(prims, cam, wheel, heading)   wheel [x, z] in metres; heading radians
//   PARTS, WHEELS, WHEEL, WHEEL_AHEAD       its boxes and wheels, its own frame (draw/hulls.mjs reads them)

import { face } from "../draw/polygons.mjs";
import { shade } from "../draw/colour.mjs";
import { SIZE } from "./truck_size.mjs";

// The bed is drawn where the sim has it (truck.mjs SIZE): its floor, its
// sides and its front wall up to the walls' top.
const FLOOR = SIZE.bedFloor, WALLS = SIZE.bedWallTop;
export const PARTS = [
  { b: { x0: -0.85, x1: 0.85, z0: -2.2, z1: 2.2, y0: 0.25, y1: 0.45 }, color: "#333" },
  { b: { x0: -0.9, x1: 0.9, z0: 1.4, z1: 2.2, y0: 0.45, y1: 1.15 }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: -0.9, x1: 0.9, z0: 0, z1: 1.4, y0: 0.45, y1: 1.9 }, color: "#c0392b", top: "#d04a3c", window: true },
  { b: { x0: -0.9, x1: 0.9, z0: -2.2, z1: 0, y0: 0.45, y1: FLOOR }, color: "#7d241a", top: "#7d241a" },
  { b: { x0: -0.9, x1: -0.78, z0: -2.2, z1: 0, y0: FLOOR, y1: WALLS }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: 0.78, x1: 0.9, z0: -2.2, z1: 0, y0: FLOOR, y1: WALLS }, color: "#c0392b", top: "#d04a3c" },
  { b: { x0: -0.78, x1: 0.78, z0: -0.12, z1: 0, y0: FLOOR, y1: WALLS }, color: "#a83024", top: "#d04a3c" },
];
// The parts are solids that only touch (draw/hulls.mjs orders them as
// such): the bed's front wall stands between its sides, and the wheels
// stand outside the body, a tyre's width out.
// A wheel's radius and its tyre's width (it is drawn as a disc at its centre), metres.
export const WHEEL = { r: 0.4, width: 0.2 };
const OUT = 0.9 + WHEEL.width / 2;
export const WHEELS = [[-OUT, -1.65], [OUT, -1.65], [-OUT, 1.3], [OUT, 1.3]];
// How far either side of its middle line it reaches, metres: its wheels' outer faces.
export const HALF_WIDTH = OUT + WHEEL.width / 2;
export const WHEEL_AHEAD = 1.0;

// A box's faces, as one figure; `P` maps a point of the box's own frame to
// the world. `extra.window`: the cab's windscreen and side windows.
function boxFigure(cam, b, color, top, P, extra = {}) {
  const fs = [], { x0, x1, y0, y1, z0, z1 } = b, edge = "rgba(0,0,0,0.25)";
  const Q = (pts) => pts.map((p) => P(...p));
  const nrm = (n) => { const o = P(0, 0, 0), q = P(n[0], n[1], n[2]); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
  face(fs, cam, Q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]), nrm([0, 0, -1]), color, edge);
  face(fs, cam, Q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), nrm([0, 0, 1]), color, edge);
  face(fs, cam, Q([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]), nrm([-1, 0, 0]), shade(color), edge);
  face(fs, cam, Q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]), nrm([1, 0, 0]), shade(color), edge);
  face(fs, cam, Q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), nrm([0, 1, 0]), top ?? color, edge);
  if (extra.window) {
    const g = "#2a3a48";
    face(fs, cam, Q([[x0 + 0.1, 1.2, z1 + 0.01], [x1 - 0.1, 1.2, z1 + 0.01], [x1 - 0.1, 1.75, z1 + 0.01], [x0 + 0.1, 1.75, z1 + 0.01]]), nrm([0, 0, 1]), g, null, 0.05);
    for (const [x, n] of [[x0 - 0.01, -1], [x1 + 0.01, 1]]) face(fs, cam, Q([[x, 1.2, z0 + 0.15], [x, 1.2, z1 - 0.15], [x, 1.75, z1 - 0.15], [x, 1.75, z0 + 0.15]]), nrm([n, 0, 0]), g, null, 0.05);
  }
  fs.sort((p, q) => q.d - p.d);
  const mid = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return { d: cam.depth(mid), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}

export function truckArt(prims, cam, wheel, heading) {
  const c = Math.cos(heading), s = Math.sin(heading);
  const mx = wheel[0] - s * WHEEL_AHEAD, mz = wheel[1] - c * WHEEL_AHEAD;
  const P = (lx, y, lz) => [mx + lx * c + lz * s, y, mz - lx * s + lz * c];
  for (const p of PARTS) prims.push(boxFigure(cam, p.b, p.color, p.top, P, { window: p.window }));
  for (const [lx, lz] of WHEELS) {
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
