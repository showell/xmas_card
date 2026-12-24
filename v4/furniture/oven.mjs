// The oven, a range as high as the counter: a white body with a dark
// cooktop, a fascia above its door with the timer's display and its button,
// and its door, hinged along its bottom edge, opening out and down
// (`angle`: 0 shut, radians open, pi/2 flat), its handle along its top.
// The body's blocks stand still; the door moves (house/oven_works.mjs has
// the oven in the world, its timer and its door's state). Metres; it faces
// `heading`, its door on that side.
//
//   SIZE                         its width, height and depth (the body's, the door's front flush with
//                                the counter's), its door's
//   blocks(p) -> [block]         the body and the cooktop; p { at [x, z], heading }
//   paintDoor(ctx, cam, p, angle, within?, onIt?)   its mouth (what is in it, within(ctx), clipped to
//                                it) and its door (what lies on it, onIt(ctx), over it)
//   paint(ctx, cam, p, taken, frame?)   the body, its fascia, and the timer's display (the frame's
//                                `oven`, house/oven_works.mjs: its display flashes while it buzzes)
//   door(p, angle) -> block      the door, open `angle`
//   onDoor(p, angle, share, off) -> [x, y, z]   a point `share` up its door from the hinge, `off` out from
//                                its inner face (negative: before it)
//   handleAt(p, angle, side) -> [x, y, z]   a point of its handle, `side` metres right of its middle
//                                (as the oven faces)
//   mouth(p) -> [[x, y, z]]      the oven's open front, behind its door: its four corners
//   inside(p, side, y, back) -> [x, y, z]   a point inside it, `side` right of its middle, `y` up, `back`
//                                behind its front (props/turkey.mjs: the turkey roasting in it)
//   buttonAt(p) -> [x, y, z]     the timer's button, on the fascia
//   displayAt(p) -> [x, y, z]    the timer's display

import { block, upright, paintBlocks } from "../draw/block.mjs";
import { screenPoly, fillPoly } from "../draw/polygons.mjs";
import { SIZE as COUNTER } from "./counter.mjs";
import { SCALE as UP } from "../actors/wife/size.mjs";

// (As high as the counter, built for her: its door, its hinge and its fascia as they were for v1's
// figure, at her scale, as the counter is.)
export const SIZE = { across: 0.76, tall: COUNTER.tall, deep: 0.6, door: { across: 0.7, tall: 0.44 * UP, thick: 0.04, hinge: 0.07 * UP }, fascia: 0.585 * UP };
const COLOURS = { body: "#f2f2ee", cooktop: "#2b2b2b" };
const DOOR = "#e8e8e2", GLASS = "#3b3a38", HANDLE = "#8e959c";

const axes = (heading) => ({ f: [Math.sin(heading), 0, Math.cos(heading)], r: [Math.cos(heading), 0, -Math.sin(heading)] });
// A point of its front face: `side` right of its middle, `y` up, `out` in front of it.
function front({ at, heading }, side, y, out = 0) {
  const { f, r } = axes(heading), ahead = SIZE.deep / 2 + out;
  return [at[0] + r[0] * side + f[0] * ahead, y, at[1] + r[2] * side + f[2] * ahead];
}

export const blocks = ({ at, heading }) => [
  block("body", upright(at, 0, heading, [SIZE.across, SIZE.tall - 0.02, SIZE.deep])),
  block("cooktop", upright(at, SIZE.tall - 0.02, heading, [SIZE.across, 0.02, SIZE.deep])),
];

export function door(p, angle) {
  const { f, r } = axes(p.heading), D = SIZE.door, hinge = front(p, 0, D.hinge);
  const up = [f[0] * Math.sin(angle), Math.cos(angle), f[2] * Math.sin(angle)], out = [f[0] * Math.cos(angle), -Math.sin(angle), f[2] * Math.cos(angle)];
  const c = [0, 1, 2].map((n) => hinge[n] + up[n] * (D.tall / 2) + out[n] * (D.thick / 2));
  return block("oven door", { c, u: [r, up, out], h: [D.across / 2, D.tall / 2, D.thick / 2] });
}

// A point on its door, open `angle`: `share` of the way up it from the hinge, `off` metres out from its
// inner face (negative: in front of the inner face, as a hand pressing it down).
export function onDoor(p, angle, share, off) {
  const { f } = axes(p.heading), D = SIZE.door, hinge = front(p, 0, D.hinge);
  const up = [f[0] * Math.sin(angle), Math.cos(angle), f[2] * Math.sin(angle)], out = [f[0] * Math.cos(angle), -Math.sin(angle), f[2] * Math.cos(angle)];
  return [0, 1, 2].map((n) => hinge[n] + up[n] * D.tall * share + out[n] * off);
}

export function handleAt(p, angle, side) {
  const { f } = axes(p.heading), D = SIZE.door, hinge = front(p, side, D.hinge);
  const up = [f[0] * Math.sin(angle), Math.cos(angle), f[2] * Math.sin(angle)], out = [f[0] * Math.cos(angle), -Math.sin(angle), f[2] * Math.cos(angle)];
  // (A bar along its top edge, standing well off it on its posts: opened, the door's outer face turns
  // down, and a forearm rising from a hand round the bar clears the door's edge.)
  return [0, 1, 2].map((n) => hinge[n] + up[n] * D.tall + out[n] * (D.thick + 0.06));
}

export const inside = (p, side, y, back) => front(p, side, y, -back);
export const mouth = (p) => { const D = SIZE.door, a = D.across / 2 - 0.03; return [front(p, -a, D.hinge + 0.03), front(p, a, D.hinge + 0.03), front(p, a, D.hinge + D.tall - 0.03), front(p, -a, D.hinge + D.tall - 0.03)]; };
// (The oven faces south: its right is the west, the side its cook stands at.)
export const buttonAt = (p) => front(p, 0.24, SIZE.fascia, 0.005);
export const displayAt = (p) => front(p, -0.12, SIZE.fascia, 0.005);

export function paint(ctx, cam, p, taken, frame) {
  const state = frame?.oven;
  paintBlocks(ctx, cam, blocks(p), (n) => COLOURS[n]);
  // The fascia: the display (its digits red while it buzzes, a flash a quarter second on and off) and the button.
  const d = displayAt(p), b = buttonAt(p), { r } = axes(p.heading);
  const rect = (c, w, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + r[0] * w * i, c[1] + h * j, c[2] + r[2] * w * i]);
  const ds = screenPoly(cam, rect(d, 0.09, 0.03));
  if (ds) fillPoly(ctx, ds, "#1d1d1d");
  if (state?.buzzing && Math.floor(state.buzzedFor * 4) % 2 === 0) { const ds2 = screenPoly(cam, rect(d, 0.07, 0.018)); if (ds2) fillPoly(ctx, ds2, "#ff3b2f"); }
  const bs = screenPoly(cam, rect(b, 0.025, 0.02));
  if (bs) fillPoly(ctx, bs, "#7d858c");
}

// The door, open `angle`: the oven's dark mouth behind it once it opens, what is in it (`within`,
// clipped to the mouth), then the door's outer
// face (its glass, its handle) if turned to the camera, else its inner face.
const clipped = (ctx, q, paint) => { ctx.save(); ctx.beginPath(); q.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y))); ctx.closePath(); ctx.clip(); paint(ctx); ctx.restore(); };

export function paintDoor(ctx, cam, p, angle, within, onIt) {
  // (What is in it, `within(ctx)`, clipped to its mouth: the turkey, draw/kitchen.mjs.)
  if (angle > 0.01) {
    const m = screenPoly(cam, mouth(p));
    if (m) { fillPoly(ctx, m, "#151110"); if (within) clipped(ctx, m, within); }
  }
  const b = door(p, angle), shown = [];
  for (const face of b.faces) {
    const n = face.normal, c = face.pts.reduce((a, q) => a.map((v, i) => v + q[i] / 4), [0, 0, 0]);
    if ((cam.C[0] - c[0]) * n[0] + (cam.C[1] - c[1]) * n[1] + (cam.C[2] - c[2]) * n[2] <= 0) continue;
    const sp = screenPoly(cam, face.pts);
    if (sp) { fillPoly(ctx, sp, DOOR, "rgba(0,0,0,0.3)"); shown.push(sp); }
  }
  // (What lies on it, `onIt(ctx)`, over it, as far as the door shows: the turkey slid out onto it.)
  if (onIt && shown.length) { ctx.save(); ctx.beginPath(); for (const q of shown) { q.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y))); ctx.closePath(); } ctx.clip(); onIt(ctx); ctx.restore(); }
  // Its window and its handle, on its outer face.
  const { f } = axes(p.heading), out = [f[0] * Math.cos(angle), -Math.sin(angle), f[2] * Math.cos(angle)];
  const outer = b.faces.find((fc) => Math.abs(fc.normal[0] - out[0]) + Math.abs(fc.normal[1] - out[1]) + Math.abs(fc.normal[2] - out[2]) < 1e-6);
  const oc = outer.pts.reduce((a, q) => a.map((v, i) => v + q[i] / 4), [0, 0, 0]);
  if ((cam.C[0] - oc[0]) * out[0] + (cam.C[1] - oc[1]) * out[1] + (cam.C[2] - oc[2]) * out[2] > 0) {
    const g = screenPoly(cam, outer.pts.map((q) => q.map((v, i) => oc[i] + (v - oc[i]) * 0.62)));
    if (g) fillPoly(ctx, g, GLASS);
    const a = cam.project(handleAt(p, angle, -0.3)), z = cam.project(handleAt(p, angle, 0.3));
    if (a && z) { ctx.strokeStyle = HANDLE; ctx.lineWidth = Math.max(2, (cam.F * 0.022) / cam.view(handleAt(p, angle, 0))[2]); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(z.x, z.y); ctx.stroke(); }
  }
}
