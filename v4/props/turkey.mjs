// The turkey, roasting in the oven (scene the-oven, Steve 12-24: "fully opening the oven to ... reveal
// the turkey"; "The turkey should be fairly large"): a big golden-brown bird in a dark roasting pan,
// nearly as wide as the oven. In the oven it sits on the rack, seen only through its open mouth, as far
// as the door leaves a gap (draw/kitchen.mjs: her careful crack shows none of it, his first opening a
// glimpse); he slides it out onto the open door and lifts it out to the counter. Metres.
//
//   turkey: { at [x, y, z] (the pan's bottom, its middle), heading (the way its front faces) }
//   SIZE                         the pan's half width and half depth, its height; the bird's
//   inOven(oven) -> turkey       on the rack, as it roasts
//   pointOf(t, side, up, fwd) -> [x, y, z]   a point of it: `side` right of its middle, `up`, `fwd` ahead
//   lipOf(t, side) / endOf(t, side) -> [x, y, z]   where a hand takes it: its front lip, `side` metres
//                                right of the middle; its handle at that end (side -1 left, +1 right)
//   inside(t, oven) -> bool      any of it behind the oven's front, between its sides (the counter
//                                beside it is behind the same line)
//   hull(t) -> box               for the painter's order
//   paint(ctx, cam, t)

import { box } from "../world/boxes.mjs";
import { inside as ovenInside, SIZE as OVEN } from "../furniture/oven.mjs";

export const SIZE = { w: 0.28, d: 0.2, h: 0.06, bird: { w: 0.22, h: 0.2, d: 0.16 } };
// On the middle rack (within his reach, crouched, his knees clear of the open door): this high, its middle this far behind the oven's front (its lip just inside the mouth).
const RACK = 0.26, BACK = 0.22;
const C = { pan: "#3a3a3d", rim: "#59595e", bird: "#b8742f", shine: "#d9984a", line: "#6e3f17", leg: "#a5652a" };

const axes = (h) => ({ f: [Math.sin(h), 0, Math.cos(h)], r: [Math.cos(h), 0, -Math.sin(h)] });
export const inOven = (oven) => ({ at: ovenInside(oven, 0, RACK, BACK), heading: oven.heading });
export function pointOf(t, side, up, fwd) {
  const { f, r } = axes(t.heading);
  return [0, 1, 2].map((n) => t.at[n] + r[n] * side + f[n] * fwd + (n === 1 ? up : 0));
}
// (His hand's middle just out from the lip, his mitt hooked over it: his forearm clear of the oven.)
export const lipOf = (t, side) => pointOf(t, side, SIZE.h + 0.02, SIZE.d + 0.08);
export const endOf = (t, side) => pointOf(t, side * (SIZE.w + 0.04), SIZE.h + 0.04, 0);
export function inside(t, oven) {
  const back = pointOf(t, 0, 0, -SIZE.d), { f, r } = axes(oven.heading), front = ovenInside(oven, 0, 0, 0), d = [back[0] - front[0], back[2] - front[2]];
  return d[0] * f[0] + d[1] * f[2] < 0 && Math.abs(d[0] * r[0] + d[1] * r[2]) < OVEN.across / 2;
}
export const hull = (t) => { const { f, r } = axes(t.heading); return box(pointOf(t, 0, (SIZE.h + SIZE.bird.h) / 2, 0), [r, [0, 1, 0], f], [SIZE.w + 0.04, (SIZE.h + SIZE.bird.h) / 2, SIZE.d]); };

// An ellipse on the screen round a middle, its half axes from points that far across and up.
function blob(ctx, cam, mid, across, up, fill, line) {
  const m = cam.project(mid), a = cam.project(across), u = cam.project(up);
  if (!m || !a || !u) return;
  const rx = Math.hypot(a.x - m.x, a.y - m.y), ry = Math.hypot(u.x - m.x, u.y - m.y), rot = Math.atan2(a.y - m.y, a.x - m.x);
  ctx.beginPath(); ctx.ellipse(m.x, m.y, rx, ry, rot, 0, 2 * Math.PI);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, rx * 0.05); ctx.stroke(); }
}
const screen = (cam, pts) => { const q = pts.map((p) => cam.project(p)); return q.every(Boolean) ? q : null; };
const fill = (ctx, q, colour) => { ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fillStyle = colour; ctx.fill(); };

export function paint(ctx, cam, t) {
  const P = (s, u, f) => pointOf(t, s, u, f), { w, d, h } = SIZE, B = SIZE.bird;
  const rim = screen(cam, [P(-w, h, -d), P(w, h, -d), P(w, h, d), P(-w, h, d)]), front = screen(cam, [P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d)]);
  if (rim) fill(ctx, rim, C.rim);
  // The bird: its body, a shine on its breast, its two drumsticks toward the front.
  blob(ctx, cam, P(0, h + B.h / 2, 0), P(B.w, h + B.h / 2, 0), P(0, h + B.h, 0), C.bird, C.line);
  blob(ctx, cam, P(-0.03, h + B.h * 0.72, 0.03), P(0.04, h + B.h * 0.72, 0.03), P(-0.03, h + B.h * 0.9, 0.03), C.shine);
  for (const s of [-1, 1]) blob(ctx, cam, P(s * 0.09, h + B.h * 0.35, B.d), P(s * 0.09 + 0.05, h + B.h * 0.35, B.d), P(s * 0.09, h + B.h * 0.55, B.d), C.leg, C.line);
  if (front) fill(ctx, front, C.pan);
  // Its handles, at its ends.
  for (const s of [-1, 1]) { const q = screen(cam, [P(s * w, h, -0.06), P(s * (w + 0.05), h + 0.02, -0.06), P(s * (w + 0.05), h + 0.02, 0.06), P(s * w, h, 0.06)]); if (q) fill(ctx, q, C.pan); }
}
