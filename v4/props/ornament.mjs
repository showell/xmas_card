// A glass ball for the tree: a ball on a little wire hook. One geometry for
// where it is and how it's drawn: its middle is `c`; held by its hook, from a
// hand or a branch, it hangs HOOK below what holds it. Metres.
//
//   RADIUS                     the ball's radius
//   HOOK                       from what holds it to the ball's top: the hook and its wire
//   hungFrom(p) -> [x, y, z]   the ball's middle, held at p
//   holdAt(c) -> [x, y, z]     where it is held, its middle at c
//   paint(ctx, cam, c, colour)   the ball, with a highlight
//   hull(c) -> box             its hull, for the painter's order (world/boxes.mjs)

import { box } from "../world/boxes.mjs";

export const RADIUS = 0.045, HOOK = 0.05;
export const hungFrom = (p) => [p[0], p[1] - HOOK - RADIUS, p[2]];
export const holdAt = (c) => [c[0], c[1] + HOOK + RADIUS, c[2]];

export function paint(ctx, cam, c, colour) {
  const q = cam.project(c);
  if (!q) return;
  const rad = (cam.F * RADIUS) / cam.view(c)[2];
  ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(q.x - rad * 0.35, q.y - rad * 0.35, rad * 0.3, 0, 7); ctx.fill();
}

export const hull = (c) => box(c, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [RADIUS, RADIUS, RADIUS]);
