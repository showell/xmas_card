// Snowflakes over the whole pane, drifting down with the frame's time `t`
// (seconds); drawn on the screen, not placed in the world. Seen from
// indoors, only through the front doorway and the windows.
//
//   snow(ctx, W, H, t, alpha = 0.85, count = 90)
//   snowThrough(ctx, cam, plan, t)      the same, clipped to the openings in the front wall
//   backyardThrough(ctx, cam, plan, t)  through the back wall's windows: the back yard in
//                                       shadow (SHADE), its snow falling gently (BACK_SNOW),
//                                       seen but not distracting (Steve 12-23)

import { screenPoly } from "./polygons.mjs";

// The back yard's shadow over what lies beyond the back windows; its snow, fainter than the
// front's and thicker (a small window shows a few of the pane's flakes, too few to read as falling).
const SHADE = "rgba(40,52,72,0.45)", BACK_SNOW = { alpha: 0.5, count: 360 };

// Clipped to these openings (each four corners in the world), draw `paint`.
function through(ctx, cam, holes, paint) {
  ctx.save(); ctx.beginPath();
  let any = false;
  for (const h of holes) { const sp = screenPoly(cam, h); if (!sp) continue; any = true; sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); }
  if (any) { ctx.clip(); paint(); }
  ctx.restore();
}

export function snowThrough(ctx, cam, plan, t) {
  const F = plan.F, d = plan.door, holes = [[[d.a, 0, F], [d.b, 0, F], [d.b, d.height, F], [d.a, d.height, F]], ...plan.windows.map((w) => [[w.x0, w.y0, F], [w.x1, w.y0, F], [w.x1, w.y1, F], [w.x0, w.y1, F]])];
  through(ctx, cam, holes, () => snow(ctx, cam.W, cam.H, t));
}

export function backyardThrough(ctx, cam, plan, t) {
  const holes = (plan.backWindows ?? []).map((w) => [[w.x0, w.y0, w.z], [w.x1, w.y0, w.z], [w.x1, w.y1, w.z], [w.x0, w.y1, w.z]]);
  through(ctx, cam, holes, () => { ctx.fillStyle = SHADE; ctx.fillRect(0, 0, cam.W, cam.H); snow(ctx, cam.W, cam.H, t, BACK_SNOW.alpha, BACK_SNOW.count); });
}

export function snow(ctx, W, H, t, alpha = 0.85, count = 90) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let k = 0; k < count; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}
