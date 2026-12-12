// The set outside the house, placed from the plan (world/plan.mjs): the
// ground (snow, the road and its pavements, his driveway and front path),
// the neighbours' houses either side and across the street, the hedges on
// his property lines, and the snowy firs behind. Each hedge is built in
// one-metre sections, so the painter sorts each section on its own: where
// the house stands between the camera and a hedge's far end, it hides it.
// (Cribbed from v3's art/props.mjs and draw.mjs: v1's world.js.)

import { Motion } from "../../v3/draw/art/motion.mjs";
import { PLAN } from "../world/plan.mjs";
import { poly, face, shade } from "./painter.mjs";

// A box's visible faces as one figure sorted at its middle; a face is left
// off where the box continues (a hedge's inner sections).
function boxFigure(cam, b, color, top, open = {}) {
  const fs = [], { x0, x1, y0, y1, z0, z1 } = b, edge = "rgba(0,0,0,0.25)", inner = open.z0 || open.z1;
  if (!open.z0) face(fs, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], color, edge);
  if (!open.z1) face(fs, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], color, edge);
  face(fs, cam, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(color), inner ? null : edge);
  face(fs, cam, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(color), inner ? null : edge);
  face(fs, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], top ?? color, null);
  fs.sort((p, q) => q.d - p.d);
  return { d: cam.depth([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}

// The neighbours: one each side of his lot, three across the street (the
// middle one is the house the establishing wide is shot from).
function neighbours() {
  const [hw, he] = PLAN.hedges, cx = PLAN.camera.position[0];
  return [
    { x0: hw.x0 - 15, x1: hw.x0 - 2.5, z0: 16, z1: 26, h: 4.2, wall: "#c9d3dc", facing: "south" },
    { x0: he.x1 + 2.5, x1: he.x1 + 15, z0: 16, z1: 26, h: 4.2, wall: "#d9c2b0", facing: "south" },
    { x0: cx - 20, x1: cx - 7, z0: -26, z1: -16, h: 4.2, wall: "#d6c2b0", facing: "north" },
    { x0: cx - 5, x1: cx + 5, z0: -26, z1: -16, h: 6.2, wall: "#c9b9a6", facing: "north" },
    { x0: cx + 7, x1: cx + 20, z0: -26, z1: -16, h: 4.2, wall: "#b8c4cf", facing: "north" },
  ];
}

function houses(prims, cam) {
  for (const h of neighbours()) {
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
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) face(prims, cam, [[x, 1.0, front + out * 0.02], [x + 1.4, 1.0, front + out * 0.02], [x + 1.4, 2.3, front + out * 0.02], [x, 2.3, front + out * 0.02]], [0, 0, out], "#9cc3e6", "#fffaf0", 1.0);
  }
}

function hedges(prims, cam) {
  for (const h of PLAN.hedges) for (let z = h.z0; z < h.z1 - 1e-6; z += 1) {
    const z1 = Math.min(h.z1, z + 1);
    prims.push(boxFigure(cam, { x0: h.x0, x1: h.x1, y0: 0, y1: h.height, z0: z, z1 }, "#4f7a55", "#e9f0ea", { z0: z > h.z0, z1: z1 < h.z1 }));
  }
}

function ground(prims, cam) {
  const G = (pts, color) => prims.push({ d: Infinity, draw: poly(cam, pts.map(([x, z]) => [x, 0, z]), color) });
  const kerb = PLAN.D.kerb, road = [kerb - 9.6, kerb - 1.6], dw = PLAN.driveway, d = PLAN.door;
  G([[-80, -60], [100, -60], [100, 80], [-80, 80]], "#f3f6f9");
  G([[-80, road[0]], [100, road[0]], [100, road[1]], [-80, road[1]]], "#9aa3ab");
  G([[-80, road[1]], [100, road[1]], [100, kerb], [-80, kerb]], "#d7dde2");
  G([[-80, road[0] - 1.6], [100, road[0] - 1.6], [100, road[0]], [-80, road[0]]], "#d7dde2");
  G([[dw.x0, dw.z0], [dw.x1, dw.z0], [dw.x1, dw.z1], [dw.x0, dw.z1]], "#c9d0d6");
  G([[d.a, kerb], [d.b, kerb], [d.b, PLAN.F], [d.a, PLAN.F]], "#d2d8dd");
}

function firs(prims, cam) {
  const h = PLAN.house;
  for (let i = 0; i < 16; i++) {
    const x = h.x0 - 24 + i * 4.6 + 2 * Motion.random(71, i), z = h.z1 + 10 + 3 * Motion.random(72, i);
    const base = [x, 0, z], tip = [x, 7, z];
    prims.push({ d: cam.depth(base), draw: (ctx) => {
      const pb = cam.project(base), pt = cam.project(tip); if (!pb || !pt) return;
      const ht = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - ht * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + ht * 0.3, pb.y); ctx.fill();
      ctx.fillStyle = "#eef3f6"; ctx.beginPath(); ctx.moveTo(pt.x - ht * 0.08, pt.y + ht * 0.25); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pt.x + ht * 0.08, pt.y + ht * 0.25); ctx.fill();
    } });
  }
}

export function setOutside(prims, cam) {
  ground(prims, cam);
  houses(prims, cam);
  hedges(prims, cam);
  firs(prims, cam);
}
