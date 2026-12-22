// Snowflakes over the whole pane, drifting down with the frame's time `t`
// (seconds); drawn on the screen, not placed in the world. Seen from
// indoors, only through the front doorway and the front windows.
//
//   snow(ctx, W, H, t)
//   snowThrough(ctx, cam, plan, t)   the same, clipped to the openings in the front wall

import { screenPoly } from "./polygons.mjs";

export function snowThrough(ctx, cam, plan, t) {
  const F = plan.F, d = plan.door, holes = [[[d.a, 0, F], [d.b, 0, F], [d.b, d.height, F], [d.a, d.height, F]], ...plan.windows.map((w) => [[w.x0, w.y0, F], [w.x1, w.y0, F], [w.x1, w.y1, F], [w.x0, w.y1, F]])];
  ctx.save(); ctx.beginPath();
  let any = false;
  for (const h of holes) { const sp = screenPoly(cam, h); if (!sp) continue; any = true; sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); }
  if (any) { ctx.clip(); snow(ctx, cam.W, cam.H, t); }
  ctx.restore();
}

export function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

