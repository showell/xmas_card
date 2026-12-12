// Drawing one stored frame through one camera. It reads plain numbers (where
// each body is, its heading, its pose) and nothing else: no story, no
// timing. The art is v1's, through v3's copies (../../v3/draw/art); the
// house front, its doorway and the ground are cribbed from v3's draw.mjs,
// with the door drawn at its angle.

import { project } from "../../v3/crew/projection.mjs";
import { Motion } from "../../v3/draw/art/motion.mjs";
import { Pets } from "../../v3/draw/art/pets.mjs";
import { Robot } from "../../v3/draw/art/robot.mjs";
import { Tree, truck, treeFigures } from "../../v3/draw/art/props.mjs";
import { neighbourhood } from "./set.mjs";
import { HOUSE, FRONT_DOOR, SILL, isOutdoors } from "../world/house.mjs";
import { ends } from "../props/tree.mjs";

const EAVES = 5.0, ROOF_RISE = 2.4, DOOR_H = FRONT_DOOR.height;
const DOOR = { a: 12.1, b: 13.1, z: HOUSE.z0 };
const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };
const STRIDE = 26;
export const ROBOT_SCALE = 1.3;

// ---- The painter's helpers (v1's world.js).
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
const poly = (cam, pts, fill, stroke) => (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); };
const centre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
const faces = (cam, n, p) => (cam.C[0] - p[0]) * n[0] + (cam.C[1] - p[1]) * n[1] + (cam.C[2] - p[2]) * n[2] > 0;
function face(prims, cam, pts, normal, fill, stroke, bias = 0) {
  const c = centre(pts);
  if (normal && !faces(cam, normal, c)) return;
  prims.push({ d: cam.depth(c) - bias, draw: poly(cam, pts, fill, stroke) });
}
function shade(hex, k = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
}
function clipTo(ctx, cam, pts) {
  const sp = screenPoly(cam, pts); if (!sp) return false;
  ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.clip();
  return true;
}

// ---- The ground, the street and the firs.
function ground(prims, cam) {
  const G = (pts, color) => prims.push({ d: Infinity, draw: poly(cam, pts.map(([x, z]) => [x, 0, z]), color) });
  G([[-80, -60], [100, -60], [100, 80], [-80, 80]], "#f3f6f9");
  const kerb = 5.6, road = [kerb - 9.6, kerb - 1.6];
  G([[-80, road[0]], [100, road[0]], [100, road[1]], [-80, road[1]]], "#9aa3ab");
  G([[-80, road[1]], [100, road[1]], [100, kerb], [-80, kerb]], "#d7dde2");
  G([[-80, road[0] - 1.6], [100, road[0] - 1.6], [100, road[0]], [-80, road[0]]], "#d7dde2");
  G([[0.5, 5.6], [3.6, 5.6], [3.6, 16], [0.5, 16]], "#c9d0d6");
  for (const [x0, x1, z0, z1] of [[-14, -11, kerb, 16], [30, 33, kerb, 16], [2, 5, -16, road[0] - 1.6], [17, 20, -16, road[0] - 1.6]]) G([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], "#c9d0d6");
  G([[DOOR.a, kerb], [DOOR.b, kerb], [DOOR.b, HOUSE.z0], [DOOR.a, HOUSE.z0]], "#d2d8dd");
  neighbourhood(prims, cam);
  for (let i = 0; i < 16; i++) {
    const x = HOUSE.x0 - 20 + i * 4.6 + 2 * Motion.random(71, i), z = HOUSE.z1 + 10 + 3 * Motion.random(72, i);
    const base = [x, 0, z], tip = [x, 7, z];
    prims.push({ d: cam.depth(base), draw: (ctx) => {
      const pb = cam.project(base), pt = cam.project(tip); if (!pb || !pt) return;
      const h = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - h * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + h * 0.3, pb.y); ctx.fill();
      ctx.fillStyle = "#eef3f6"; ctx.beginPath(); ctx.moveTo(pt.x - h * 0.08, pt.y + h * 0.25); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pt.x + h * 0.08, pt.y + h * 0.25); ctx.fill();
    } });
  }
}

// ---- The house from outside: walls, roof, windows (the cat seen through
// the sill's), the doorway (with whoever is just inside, and the door at
// its angle), and the string of lights.
function houseFront(prims, cam, f) {
  const h = HOUSE, wall = "#e8d6b0", front = h.z0;
  for (let x = h.x0; x < h.x1 - 1e-6; x += 1) {
    const xa = x, xb = Math.min(h.x1, x + 1);
    for (let y = 0; y < EAVES - 1e-6; y += 1) {
      const yb = Math.min(EAVES, y + 1);
      if (xb > DOOR.a && xa < DOOR.b && y < DOOR_H) {
        if (xa < DOOR.a) face(prims, cam, [[xa, y, front], [DOOR.a, y, front], [DOOR.a, yb, front], [xa, yb, front]], [0, 0, -1], wall);
        if (xb > DOOR.b) face(prims, cam, [[DOOR.b, y, front], [xb, y, front], [xb, yb, front], [DOOR.b, yb, front]], [0, 0, -1], wall);
        if (yb > DOOR_H) face(prims, cam, [[Math.max(xa, DOOR.a), DOOR_H, front], [Math.min(xb, DOOR.b), DOOR_H, front], [Math.min(xb, DOOR.b), yb, front], [Math.max(xa, DOOR.a), yb, front]], [0, 0, -1], wall);
        continue;
      }
      face(prims, cam, [[xa, y, front], [xb, y, front], [xb, yb, front], [xa, yb, front]], [0, 0, -1], wall);
    }
  }
  for (const [x, nx] of [[h.x0, -1], [h.x1, 1]]) {
    face(prims, cam, [[x, 0, h.z0], [x, 0, h.z1], [x, EAVES, h.z1], [x, EAVES, h.z0]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
    face(prims, cam, [[x, EAVES, h.z0], [x, EAVES, h.z1], [x, EAVES + ROOF_RISE, (h.z0 + h.z1) / 2]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
  }
  const ridge = (h.z0 + h.z1) / 2;
  for (const [z, nz] of [[h.z0, -1], [h.z1, 1]]) face(prims, cam, [[h.x0 - 0.3, EAVES, z + nz * 0.3], [h.x1 + 0.3, EAVES, z + nz * 0.3], [h.x1 + 0.3, EAVES + ROOF_RISE, ridge], [h.x0 - 0.3, EAVES + ROOF_RISE, ridge]], [0, 0.8, nz], "#eef2f5", "#7a4a2a", -0.2);
  // Windows: a row upstairs; downstairs, the sill's window (the cat behind
  // its glass) and one west of the door.
  const wins = [];
  for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) wins.push([x, 3.2, false]);
  wins.push([SILL.x0, 1.0, true], [8.0, 1.0, false]);
  for (const [x, y, sill] of wins) {
    const z = front - 0.02, pts = [[x, y, z], [x + 1.4, y, z], [x + 1.4, y + 1.2, z], [x, y + 1.2, z]];
    face(prims, cam, pts, [0, 0, -1], "#f6d98a", "#fffaf0", 1.0);
    if (sill) prims.push({ d: cam.depth(centre(pts)) - 1.01, draw: (ctx) => { ctx.save(); if (clipTo(ctx, cam, pts)) catFigure(cam, f.actors.cat, f.t).draw(ctx); ctx.restore(); } });
  }
  doorway(prims, cam, f);
  const bulbs = [];
  for (let x = h.x0 + 0.2, k = 0; x < h.x1; x += 0.5, k++) bulbs.push({ p: [x, EAVES - 0.12 - 0.08 * Math.abs(Math.sin(x * 2.1)), front - 0.05], c: ["#ff5a4a", "#ffd23a", "#4ad06a", "#4aa8ff"][k % 4] });
  prims.push({ d: cam.depth([(h.x0 + h.x1) / 2, EAVES, front]) - 0.6, draw: (ctx) => {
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

// The doorway, all inside its opening: the dark hall, whoever stands in it
// (the wife, the dog), and the door on its hinge at its angle, swung in.
function doorway(prims, cam, f) {
  const z = DOOR.z, open = [[DOOR.a, 0, z], [DOOR.b, 0, z], [DOOR.b, DOOR_H, z], [DOOR.a, DOOR_H, z]];
  const a = f.door.angle, [hx, hz] = FRONT_DOOR.hinge, ex = hx + Math.cos(a) * FRONT_DOOR.width, ez = hz + Math.sin(a) * FRONT_DOOR.width;
  const panel = [[hx, 0, hz + 0.02], [ex, 0, ez + 0.02], [ex, DOOR_H - 0.05, ez + 0.02], [hx, DOOR_H - 0.05, hz + 0.02]];
  const inside = Object.entries(f.actors).filter(([n, o]) => n !== "cat" && !o.riding && !isOutdoors([o.x, o.z]) && o.z < 19.5 && o.x > 11.6 && o.x < 13.6)
    .map(([n, o]) => figure(cam, n, o, f.t)).sort((p, q) => q.d - p.d);
  const mid = cam.depth([(DOOR.a + DOOR.b) / 2, 1.05, z]);
  prims.push({ d: mid + 0.05, draw: (ctx) => {
    ctx.save();
    if (clipTo(ctx, cam, open)) {
      poly(cam, [[DOOR.a - 3, 0, z + 3], [DOOR.b + 3, 0, z + 3], [DOOR.b + 3, 4, z + 3], [DOOR.a - 3, 4, z + 3]], "#1f1610")(ctx);
      poly(cam, [[DOOR.b, 0, z], [DOOR.b, 0, z + 1], [DOOR.b, DOOR_H, z + 1], [DOOR.b, DOOR_H, z]], "#3a2a1e")(ctx);
      poly(cam, [[DOOR.a - 3, 0, z], [DOOR.b + 3, 0, z], [DOOR.b + 3, 0, z + 3], [DOOR.a - 3, 0, z + 3]], "#4a3626")(ctx);
      // Far to near: the panel, swung in, sorts with whoever is in the hall.
      const pd = cam.depth(centre(panel));
      const items = [...inside, { d: pd, draw: (c) => { poly(cam, panel, a > 0.02 ? "#33190f" : "#7a3b2a", "#24110a")(c); if (a < 0.6) wreath(c, cam, [(hx + ex) / 2, 1.5, (hz + ez) / 2 - 0.02]); } }];
      items.sort((p, q) => q.d - p.d);
      for (const it of items) it.draw(ctx);
    }
    ctx.restore();
  } });
  const frame = [[[DOOR.a - 0.1, 0, z - 0.03], [DOOR.a, 0, z - 0.03], [DOOR.a, DOOR_H + 0.1, z - 0.03], [DOOR.a - 0.1, DOOR_H + 0.1, z - 0.03]],
    [[DOOR.b, 0, z - 0.03], [DOOR.b + 0.1, 0, z - 0.03], [DOOR.b + 0.1, DOOR_H + 0.1, z - 0.03], [DOOR.b, DOOR_H + 0.1, z - 0.03]],
    [[DOOR.a - 0.1, DOOR_H, z - 0.03], [DOOR.b + 0.1, DOOR_H, z - 0.03], [DOOR.b + 0.1, DOOR_H + 0.12, z - 0.03], [DOOR.a - 0.1, DOOR_H + 0.12, z - 0.03]]];
  prims.push({ d: mid - 0.05, draw: (ctx) => { for (const q of frame) poly(cam, q, "#fffaf0", "#c8bfae")(ctx); } });
  const step = [[DOOR.a - 0.15, 0.15, z - 0.3], [DOOR.b + 0.15, 0.15, z - 0.3], [DOOR.b + 0.15, 0.15, z], [DOOR.a - 0.15, 0.15, z]];
  prims.push({ d: cam.depth([12.6, 0.1, z - 0.15]), draw: (ctx) => { poly(cam, step, "#b9b3a8", "rgba(0,0,0,0.25)")(ctx); poly(cam, [[DOOR.a - 0.15, 0, z - 0.3], [DOOR.b + 0.15, 0, z - 0.3], [DOOR.b + 0.15, 0.15, z - 0.3], [DOOR.a - 0.15, 0.15, z - 0.3]], "#a39d92")(ctx); } });
}
function wreath(ctx, cam, at) {
  const p = cam.project(at); if (!p) return;
  const r = (cam.F * 0.2) / cam.view(at)[2];
  ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
}

// ---- The figures: v1's flat drawings stood up square to the camera, 100
// drawing units to the metre, turned by how side-on the camera sees them.
// `k` scales the drawing: the husband is cast big (v1's figure at 1.3, about 2.1 m).
function stand(ctx, cam, foot, k = 1) {
  const p = cam.project(foot), up = cam.project([foot[0], foot[1] + 1, foot[2]]);
  if (!p || !up) return false;
  const s = (k * Math.hypot(up.x - p.x, up.y - p.y)) / 100;
  ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.rotate(Math.atan2(up.x - p.x, p.y - up.y));
  return true;
}
function catFigure(cam, o, t) {
  const side = Math.sin(o.heading) * cam.r[0] + Math.cos(o.heading) * cam.r[2];
  return { d: 0, draw: (ctx) => { ctx.save(); if (stand(ctx, cam, [o.x, o.y, o.z])) Pets.cat(ctx, 0, 0, t, { pose: "sit", eye: o.pose.eye, flick: o.pose.flick, facing: side >= 0 ? 1 : -1 }); ctx.restore(); } };
}
function figure(cam, name, o, t) {
  const dir = [Math.sin(o.heading), 0, Math.cos(o.heading)], foot = [o.x, 0, o.z];
  const side = dir[0] * cam.r[0] + dir[2] * cam.r[2], away = dir[0] * cam.f[0] + dir[2] * cam.f[2];
  const k = name === "robot" ? ROBOT_SCALE : 1;
  const facing = side >= 0 ? 1 : -1, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  return { d: cam.depth([o.x, 0.7, o.z]), name, draw: (ctx) => {
    ctx.save();
    if (!stand(ctx, cam, foot, k)) { ctx.restore(); return; }
    if (name === "dog") {
      const posture = o.posture === "move" ? (moving ? "trot" : "stand") : o.posture;
      Pets.dog(ctx, 0, 0, t, { pose: posture, u: ((along / 60) % 1 + 1) % 1, wag: o.pose.wag, facing, look: null, ...(posture === "lying" ? { up: 1 } : {}) });
    } else {
      const g = moving ? Motion.walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
      const p = o.pose, held = name === "robot" && p.hands === 1;
      const hands = held ? [{ local: true, x: p.h0x, y: p.h0y }, { local: true, x: p.h1x, y: p.h1y }]
        : name === "wife" && p.reach > 0.05 ? [null, { local: true, x: 10 + 26 * p.reach, y: -56 - 10 * p.reach }] : [null, null];
      const pose = { x: 0, facing, turn: Math.max(0.45, Math.abs(side)), hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (moving ? 0.05 : 0), feet: g.feet, hands, tilt: 0,
        mood: "calm", time: t, droop: p.droop ?? 0, armSwing: moving && !held ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) : 0, ...(name === "wife" ? WIFE : {}) };
      if (away > 0.8 && pose.hip > 45) Robot.backView(ctx, { ...pose, reach: held });
      else Robot.draw(ctx, pose, 0);
    }
    ctx.restore();
  } };
}

// Does the ground-plane segment p..q cross a rectangle centred at c, with
// its long axis along `ax` (half length hl) and half width hw?
function segmentHitsBox(p, q, c, ax, hw, hl) {
  const local = (v) => { const dx = v[0] - c[0], dz = v[1] - c[1]; return [dx * ax[1] - dz * ax[0], dx * ax[0] + dz * ax[1]]; };
  const a = local(p), b = local(q);
  let t0 = 0, t1 = 1;
  for (const [i, h] of [[0, hw], [1, hl]]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > h) return false; continue; }
    let u = (-h - a[i]) / d, v = (h - a[i]) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

// One frame through one camera, W by H.
export function drawFrame(f, camera, ctx, W, H) {
  const cam = project(camera, W, H), t = f.t;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const prims = [];
  ground(prims, cam);
  houseFront(prims, cam, f);
  // The truck as one figure, its parts (and the tree, while it lies in the
  // bed) sorted among themselves; a figure the truck stands between the
  // camera and is drawn before it, whatever their middles' distances.
  const tx = f.truck, [sx, sz] = [Math.sin(tx.heading), Math.cos(tx.heading)];
  const truckMid = [tx.x - sx * 1.0, 0.9, tx.z - sz * 1.0], truckParts = [];
  truck(truckParts, cam, [tx.x, tx.z], tx.heading);
  const { base, tip } = ends(f.tree), inBed = f.tree.inBed;
  const treeOpts = { net: 1, open: Tree.wrapped, floorAt: inBed ? (qx, qz) => (Math.hypot(qx - truckMid[0], qz - truckMid[2]) < 2.4 ? 0.57 : 0.02) : () => 0.02 };
  treeFigures(inBed ? truckParts : prims, cam, base, tip, treeOpts);
  truckParts.sort((p, q) => q.d - p.d);
  const truckD = cam.depth(truckMid);
  prims.push({ d: truckD, draw: (ctx) => { for (const p of truckParts) p.draw(ctx); } });
  const behindTruck = (o) => segmentHitsBox([cam.C[0], cam.C[2]], [o.x, o.z], [truckMid[0], truckMid[2]], [sx, sz], 0.95, 2.25);
  for (const [n, o] of Object.entries(f.actors)) {
    if (n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
    const fig = figure(cam, n, o, t);
    if (behindTruck(o)) fig.d = Math.max(fig.d, truckD + 0.5);
    prims.push(fig);
  }
  const grounds = prims.filter((p) => p.d === Infinity), rest = prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d);
  for (const p of grounds) p.draw(ctx);
  for (const p of rest) p.draw(ctx);
  snow(ctx, W, H, t);
}
