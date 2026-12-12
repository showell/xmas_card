// A front window: its size, where it sits in the wall, and how it looks from
// outside (lit glass, its glazing bars, its sill; whatever is inside it,
// clipped to the glass).

import { poly, centre, face, clipTo } from "../draw/painter.mjs";
import { TRIM } from "./palette.mjs";

export const SIZE = { sill: 0.9, height: 1.4 };

// A window w wide whose west edge is at x0.
export function place(x0, w) {
  return { x0, x1: x0 + w, y0: SIZE.sill, y1: SIZE.sill + SIZE.height };
}

// `inside(ctx)`, if given, draws what is seen through the glass.
export function draw(prims, cam, w, z, inside) {
  const pts = [[w.x0, w.y0, z], [w.x1, w.y0, z], [w.x1, w.y1, z], [w.x0, w.y1, z]];
  face(prims, cam, pts, [0, 0, -1], "#f6d98a", TRIM, 1.0);
  const mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, t = 0.04;
  const bars = [[[mx - t, w.y0, z - 0.01], [mx + t, w.y0, z - 0.01], [mx + t, w.y1, z - 0.01], [mx - t, w.y1, z - 0.01]],
    [[w.x0, my - t, z - 0.01], [w.x1, my - t, z - 0.01], [w.x1, my + t, z - 0.01], [w.x0, my + t, z - 0.01]],
    [[w.x0 - 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0, z - 0.02], [w.x0 - 0.08, w.y0, z - 0.02]]];
  prims.push({ d: cam.depth(centre(pts)) - 1.0, draw: (ctx) => {
    if (inside) { ctx.save(); if (clipTo(ctx, cam, pts)) inside(ctx); ctx.restore(); }
    for (const b of bars) poly(cam, b, TRIM, "#d8ccb0")(ctx);
  } });
}
