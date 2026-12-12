// The set dressing outside, cribbed from v3's art/props.mjs (v1's world.js
// `houses` and `boxes`): the neighbours' houses, the garage at the top of
// the driveway, and the hedges on the property lines. Each hedge is built
// in one-metre sections, so the painter sorts each section on its own:
// where the house stands between the camera and a hedge's far end, the
// house hides it.

function screenPoly(cam, pts) {
  const v = pts.map(cam.view), out = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length], ain = a[2] > cam.near, bin = b[2] > cam.near;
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
// A box's visible faces, one figure sorted at the box's middle; a face is
// left off where `open` says the box continues (a hedge's inner sections).
function boxFigure(cam, b, color, top, open = {}) {
  const fs = [], { x0, x1, y0, y1, z0, z1 } = b, edge = "rgba(0,0,0,0.25)";
  if (!open.z0) face(fs, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], color, edge);
  if (!open.z1) face(fs, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], color, edge);
  face(fs, cam, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(color), open.z0 || open.z1 ? null : edge);
  face(fs, cam, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(color), open.z0 || open.z1 ? null : edge);
  face(fs, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], top ?? color, null);
  fs.sort((p, q) => q.d - p.d);
  return { d: cam.depth([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}

const HOUSES = [
  { x0: -19, x1: -3, z0: 16, z1: 26, h: 5.5, wall: "#c9d3dc", facing: "south" },
  { x0: 25, x1: 40, z0: 16, z1: 26, h: 5.5, wall: "#d9c2b0", facing: "south" },
  { x0: -19, x1: -3, z0: -26, z1: -16, h: 5.5, wall: "#d6c2b0", facing: "north" },
  { x0: -1, x1: 9, z0: -26, z1: -16, h: 6.2, wall: "#c9b9a6", facing: "north" },
  { x0: 12, x1: 26, z0: -26, z1: -16, h: 5.5, wall: "#b8c4cf", facing: "north" },
  { x0: 29, x1: 42, z0: -26, z1: -16, h: 5.5, wall: "#d6c2b0", facing: "north" },
];
const GARAGE = { b: { x0: 1.0, x1: 6.0, z0: 16, z1: 23, y0: 0, y1: 3.0 }, color: "#d9cbb2", top: "#f7f9fb" };
// The hedges: west and east of his lot, from the pavement back to z 24.
const HEDGES = [{ x0: -0.45, x1: 0.45 }, { x0: 21.55, x1: 22.45 }];
const HEDGE = { z0: 5.6, z1: 24, y1: 1.3, color: "#4f7a55", top: "#e9f0ea" };

export function neighbourhood(prims, cam) {
  for (const h of HOUSES) {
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
  prims.push(boxFigure(cam, GARAGE.b, GARAGE.color, GARAGE.top));
  for (const { x0, x1 } of HEDGES) {
    for (let z = HEDGE.z0; z < HEDGE.z1 - 1e-6; z += 1) {
      const z1 = Math.min(HEDGE.z1, z + 1);
      prims.push(boxFigure(cam, { x0, x1, y0: 0, y1: HEDGE.y1, z0: z, z1 }, HEDGE.color, HEDGE.top, { z0: z > HEDGE.z0, z1: z1 < HEDGE.z1 }));
    }
  }
}
