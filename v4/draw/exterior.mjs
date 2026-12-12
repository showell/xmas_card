// The house from outside, drawn from the plan (world/plan.mjs): one storey
// under a gable roof whose ridge runs east-west; the attached garage at the
// west end under its own lower roof, with its garage door; the bedroom's
// window and the living room's (the cat on its sill, seen through the
// glass); the front doorway (whoever stands just inside, and the door at
// its angle); the front step; and his string of lights along the eaves.

import { PLAN } from "../world/plan.mjs";
import { isOutdoors } from "../world/house.mjs";
import { poly, centre, face, faces, shade, clipTo, wallTiles } from "./painter.mjs";
import { figure, catFigure } from "./figures.mjs";

const WALL = "#e8d6b0", ROOF = "#eef2f5", ROOF_EDGE = "#7a4a2a", TRIM = "#fffaf0";

// A gable roof over the box x0..x1, z0..z1 from height `eaves`, its ridge
// along x, `rise` above the eaves, overhanging by `over` (west and east
// apart: `overW`, `overE`, so a roof against a taller wall stops at it);
// and the gable triangles on its two ends. Each slope is laid in one-metre
// strips, each sorted at its eave edge, so the eave always paints over the
// top of the wall beneath it.
function gableRoof(prims, cam, { x0, x1, z0, z1, eaves, rise, over = 0.3, overW = over, overE = over, wall }) {
  const ridge = (z0 + z1) / 2, top = eaves + rise, xs = [];
  for (let x = x0 - overW; x < x1 + overE - 1e-6; x += 1) xs.push([x, Math.min(x + 1, x1 + overE)]);
  for (const [z, nz] of [[z0, -1], [z1, 1]]) for (const [xa, xb] of xs) {
    const eave = [[xa, eaves, z + nz * over], [xb, eaves, z + nz * over]], n = [0, 0.8, nz];
    if (!faces(cam, n, [(xa + xb) / 2, eaves, z + nz * over])) continue;
    const pts = [eave[0], eave[1], [xb, top, ridge], [xa, top, ridge]];
    prims.push({ d: cam.depth([(xa + xb) / 2, eaves, z + nz * over]) - 0.05, draw: (ctx) => { poly(cam, pts, ROOF, ROOF)(ctx); poly(cam, [eave[0], eave[1], [xb, eaves + 0.06, z + nz * (over - 0.02)], [xa, eaves + 0.06, z + nz * (over - 0.02)]], ROOF_EDGE)(ctx); } });
  }
  for (const [x, nx] of [[x0, -1], [x1, 1]]) {
    face(prims, cam, [[x, 0, z0], [x, 0, z1], [x, eaves, z1], [x, eaves, z0]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
    face(prims, cam, [[x, eaves, z0], [x, eaves, z1], [x, top, ridge]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
  }
  face(prims, cam, [[x0, 0, z1], [x1, 0, z1], [x1, eaves, z1], [x0, eaves, z1]], [0, 0, 1], shade(wall));
}

function windowPane(prims, cam, w, z, f) {
  const pts = [[w.x0, w.y0, z], [w.x1, w.y0, z], [w.x1, w.y1, z], [w.x0, w.y1, z]];
  face(prims, cam, pts, [0, 0, -1], "#f6d98a", TRIM, 1.0);
  const mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, t = 0.04;
  const bars = [[[mx - t, w.y0, z - 0.01], [mx + t, w.y0, z - 0.01], [mx + t, w.y1, z - 0.01], [mx - t, w.y1, z - 0.01]],
    [[w.x0, my - t, z - 0.01], [w.x1, my - t, z - 0.01], [w.x1, my + t, z - 0.01], [w.x0, my + t, z - 0.01]],
    [[w.x0 - 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0, z - 0.02], [w.x0 - 0.08, w.y0, z - 0.02]]];
  const isSill = w === PLAN.windows[1];
  prims.push({ d: cam.depth(centre(pts)) - 1.0, draw: (ctx) => {
    if (isSill) { ctx.save(); if (clipTo(ctx, cam, pts)) catFigure(cam, f.actors.cat, f.t).draw(ctx); ctx.restore(); }
    for (const b of bars) poly(cam, b, TRIM, "#d8ccb0")(ctx);
  } });
}

function garage(prims, cam) {
  const g = PLAN.garage, D = PLAN.D.garage, gd = PLAN.garageDoor, F = PLAN.F;
  wallTiles(prims, cam, { z: F, x0: g.x0, x1: g.x1, y1: D.wallHeight, normal: [0, 0, -1], fill: WALL, holes: [{ x0: gd.a, x1: gd.b, y0: 0, y1: gd.height }] });
  gableRoof(prims, cam, { x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, eaves: D.wallHeight, rise: D.roofRise, overE: 0, wall: WALL });
  // The garage door: white panels, four grooves across, a trim round it.
  const z = F - 0.02, door = [[gd.a, 0, z], [gd.b, 0, z], [gd.b, gd.height, z], [gd.a, gd.height, z]];
  prims.push({ d: cam.depth(centre(door)), draw: (ctx) => {
    poly(cam, door, "#f4f1ea", "#c8bfae")(ctx);
    for (let k = 1; k < 4; k++) { const y = (gd.height * k) / 4; poly(cam, [[gd.a, y - 0.015, z - 0.01], [gd.b, y - 0.015, z - 0.01], [gd.b, y + 0.015, z - 0.01], [gd.a, y + 0.015, z - 0.01]], "#cfc7b8")(ctx); }
    for (const q of [[[gd.a - 0.1, 0, z - 0.02], [gd.a, 0, z - 0.02], [gd.a, gd.height + 0.1, z - 0.02], [gd.a - 0.1, gd.height + 0.1, z - 0.02]],
      [[gd.b, 0, z - 0.02], [gd.b + 0.1, 0, z - 0.02], [gd.b + 0.1, gd.height + 0.1, z - 0.02], [gd.b, gd.height + 0.1, z - 0.02]],
      [[gd.a - 0.1, gd.height, z - 0.02], [gd.b + 0.1, gd.height, z - 0.02], [gd.b + 0.1, gd.height + 0.1, z - 0.02], [gd.a - 0.1, gd.height + 0.1, z - 0.02]]]) poly(cam, q, TRIM, "#c8bfae")(ctx);
  } });
}

// The doorway, all inside its opening: the dark hall, whoever stands in it,
// and the door on its hinge at its angle, swung in.
function doorway(prims, cam, f) {
  const d = PLAN.door, z = d.z, H = d.height, open = [[d.a, 0, z], [d.b, 0, z], [d.b, H, z], [d.a, H, z]];
  const a = f.door.angle, [hx, hz] = d.hinge, ex = hx + Math.cos(a) * d.width, ez = hz + Math.sin(a) * d.width;
  const panel = [[hx, 0, hz + 0.02], [ex, 0, ez + 0.02], [ex, H - 0.05, ez + 0.02], [hx, H - 0.05, hz + 0.02]];
  const hall = PLAN.hall;
  const inside = Object.entries(f.actors).filter(([n, o]) => n !== "cat" && !o.riding && !isOutdoors([o.x, o.z]) && o.x > hall.x0 && o.x < hall.x1 && o.z < z + 4)
    .map(([n, o]) => figure(cam, n, o, f.t));
  const mid = cam.depth([d.mid, 1.05, z]);
  prims.push({ d: mid + 0.05, draw: (ctx) => {
    ctx.save();
    if (clipTo(ctx, cam, open)) {
      poly(cam, [[d.a - 3, 0, z + 3], [d.b + 3, 0, z + 3], [d.b + 3, 4, z + 3], [d.a - 3, 4, z + 3]], "#1f1610")(ctx);
      poly(cam, [[d.b, 0, z], [d.b, 0, z + 1], [d.b, H, z + 1], [d.b, H, z]], "#3a2a1e")(ctx);
      poly(cam, [[d.a - 3, 0, z], [d.b + 3, 0, z], [d.b + 3, 0, z + 3], [d.a - 3, 0, z + 3]], "#4a3626")(ctx);
      const items = [...inside, { d: cam.depth(centre(panel)), draw: (c) => { poly(cam, panel, a > 0.02 ? "#33190f" : "#7a3b2a", "#24110a")(c); if (a < 0.6) wreath(c, cam, [(hx + ex) / 2, 1.5, (hz + ez) / 2 - 0.02]); } }];
      items.sort((p, q) => q.d - p.d);
      for (const it of items) it.draw(ctx);
    }
    ctx.restore();
  } });
  const fz = z - 0.03, frame = [[[d.a - 0.1, 0, fz], [d.a, 0, fz], [d.a, H + 0.1, fz], [d.a - 0.1, H + 0.1, fz]],
    [[d.b, 0, fz], [d.b + 0.1, 0, fz], [d.b + 0.1, H + 0.1, fz], [d.b, H + 0.1, fz]],
    [[d.a - 0.1, H, fz], [d.b + 0.1, H, fz], [d.b + 0.1, H + 0.12, fz], [d.a - 0.1, H + 0.12, fz]]];
  prims.push({ d: mid - 0.05, draw: (ctx) => { for (const q of frame) poly(cam, q, TRIM, "#c8bfae")(ctx); } });
  const step = [[d.a - 0.15, 0.15, z - 0.3], [d.b + 0.15, 0.15, z - 0.3], [d.b + 0.15, 0.15, z], [d.a - 0.15, 0.15, z]];
  prims.push({ d: cam.depth([d.mid, 0.1, z - 0.15]), draw: (ctx) => { poly(cam, step, "#b9b3a8", "rgba(0,0,0,0.25)")(ctx); poly(cam, [[d.a - 0.15, 0, z - 0.3], [d.b + 0.15, 0, z - 0.3], [d.b + 0.15, 0.15, z - 0.3], [d.a - 0.15, 0.15, z - 0.3]], "#a39d92")(ctx); } });
}
function wreath(ctx, cam, at) {
  const p = cam.project(at); if (!p) return;
  const r = (cam.F * 0.2) / cam.view(at)[2];
  ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
}

function lights(prims, cam) {
  const h = PLAN.house, y = PLAN.eaves - 0.1, z = PLAN.F - 0.32, bulbs = [];
  for (let x = h.x0 + 0.2, k = 0; x < h.x1; x += 0.45, k++) bulbs.push({ p: [x, y - 0.08 * Math.abs(Math.sin(x * 2.1)), z], c: ["#ff5a4a", "#ffd23a", "#4ad06a", "#4aa8ff"][k % 4] });
  prims.push({ d: cam.depth([(h.x0 + h.x1) / 2, y, z]) - 0.6, draw: (ctx) => {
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

export function exterior(prims, cam, f) {
  const h = PLAN.house, d = PLAN.door;
  const holes = [{ x0: d.a, x1: d.b, y0: 0, y1: d.height }, ...PLAN.windows];
  wallTiles(prims, cam, { z: PLAN.F, x0: h.x0, x1: h.x1, y1: PLAN.eaves, normal: [0, 0, -1], fill: WALL, holes });
  gableRoof(prims, cam, { x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1, eaves: PLAN.eaves, rise: PLAN.D.roofRise, wall: WALL });
  for (const w of PLAN.windows) windowPane(prims, cam, w, PLAN.F - 0.02, f);
  garage(prims, cam);
  doorway(prims, cam, f);
  lights(prims, cam);
}
