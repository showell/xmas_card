// The turkey, roasting in the oven (scene the-oven, Steve 12-24: "fully opening the oven to ... reveal
// the turkey"): a big golden-brown bird in a dark roasting pan on the oven's rack, seen through its open
// mouth. It stays in the oven for now. Metres; drawn from points the oven gives (furniture/oven.mjs
// inside), so it sits wherever the oven stands.
//
//   MIDDLE                       { y, back }: its middle, up from the oven's floor and back of its front
//   paint(ctx, cam, inside)      inside(side, y, back) -> [x, y, z], a point inside the oven

import { screenPoly, fillPoly } from "../draw/polygons.mjs";

// The pan: half its width and depth, its height, and how high the rack holds it; how far back of the
// oven's front its middle is. The bird: half its length across, its breast's height, and its legs.
const PAN = { w: 0.22, d: 0.15, h: 0.06, rack: 0.12 }, BACK = 0.3;
const BIRD = { w: 0.16, h: 0.15, d: 0.12 };
const C = { pan: "#3a3a3d", rim: "#59595e", bird: "#b8742f", shine: "#d9984a", line: "#6e3f17", leg: "#a5652a" };

export const MIDDLE = { y: PAN.rack + PAN.h + BIRD.h / 2, back: BACK };

// An ellipse on the screen round a middle, its half axes from points that far across and up.
function blob(ctx, cam, mid, across, up, fill, line) {
  const m = cam.project(mid), a = cam.project(across), u = cam.project(up);
  if (!m || !a || !u) return;
  const rx = Math.hypot(a.x - m.x, a.y - m.y), ry = Math.hypot(u.x - m.x, u.y - m.y), rot = Math.atan2(a.y - m.y, a.x - m.x);
  ctx.beginPath(); ctx.ellipse(m.x, m.y, rx, ry, rot, 0, 2 * Math.PI);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, rx * 0.05); ctx.stroke(); }
}

export function paint(ctx, cam, inside) {
  const y0 = PAN.rack, y1 = PAN.rack + PAN.h, box = (y) => [inside(-PAN.w, y, BACK - PAN.d), inside(PAN.w, y, BACK - PAN.d), inside(PAN.w, y, BACK + PAN.d), inside(-PAN.w, y, BACK + PAN.d)];
  // The pan: its front side, then its rim.
  const front = screenPoly(cam, [inside(-PAN.w, y0, BACK - PAN.d), inside(PAN.w, y0, BACK - PAN.d), inside(PAN.w, y1, BACK - PAN.d), inside(-PAN.w, y1, BACK - PAN.d)]);
  const rim = screenPoly(cam, box(y1));
  if (rim) fillPoly(ctx, rim, C.rim);
  // The bird: its body, a shine on its breast, and its two drumsticks toward the front.
  const mid = inside(0, y1 + BIRD.h / 2, BACK);
  blob(ctx, cam, mid, inside(BIRD.w, y1 + BIRD.h / 2, BACK), inside(0, y1 + BIRD.h, BACK), C.bird, C.line);
  blob(ctx, cam, inside(-0.03, y1 + BIRD.h * 0.72, BACK - 0.03), inside(0.04, y1 + BIRD.h * 0.72, BACK - 0.03), inside(-0.03, y1 + BIRD.h * 0.9, BACK - 0.03), C.shine);
  for (const s of [-1, 1]) blob(ctx, cam, inside(s * 0.07, y1 + BIRD.h * 0.35, BACK - BIRD.d), inside(s * 0.07 + 0.04, y1 + BIRD.h * 0.35, BACK - BIRD.d), inside(s * 0.07, y1 + BIRD.h * 0.55, BACK - BIRD.d), C.leg, C.line);
  if (front) fillPoly(ctx, front, C.pan);
}
