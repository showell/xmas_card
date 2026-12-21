// Drawing a robot through the camera, in his own units (100 to the metre,
// times his scale k): his figure's pen (figure.mjs), shared by its parts.
//
//   pen(cam, k, look, middle) -> { scr, depth, px, lw, poly, dot, ring, roundedBox }
//     scr(p) -> pane point or null; depth(p) -> metres; px(p, units) -> pixels seen at p;
//     lw: his outline's width, in pixels, at `middle` (a world point);
//     poly(ctx, pts, fill, line): a world polygon, filled and/or outlined, skipped if any
//     corner is behind the camera; dot(ctx, p, r, fill): a disc, radius r in his units;
//     ring(fn, f, u, s, r, n?): n points round [f, u, s] across a face of `fn`'s frame;
//     roundedBox(ctx, fn, halfF, height, halfS, r): the outline round spheres at its eight
//     corners, in `look`'s paint and trim

import { blob } from "../shapes.mjs";

export function pen(cam, k, look, middle) {
  const m = k / 100;
  const scr = (p) => cam.project(p), depth = (p) => cam.view(p)[2];
  const px = (p, units) => (units * m * cam.F) / depth(p);
  const lw = Math.max(0.6, px(middle, 1.2));
  const poly = (ctx, pts, fill, line) => {
    const q = pts.map(scr); if (q.some((x) => !x)) return;
    ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const dot = (ctx, p, r, fill) => { const q = scr(p); if (!q) return; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(q.x, q.y, px(p, r), 0, 7); ctx.fill(); };
  const ring = (fn, f, u, s, r, n = 16) => Array.from({ length: n }, (_, i) => fn(f, u + r * Math.cos((2 * Math.PI * i) / n), s + r * Math.sin((2 * Math.PI * i) / n)));
  const roundedBox = (ctx, fn, halfF, height, halfS, r) => {
    const circles = [];
    for (const f of [-halfF + r, halfF - r]) for (const u of [r, height - r]) for (const s of [-halfS + r, halfS - r]) {
      const p = fn(f, u, s), q = scr(p); if (q) circles.push({ x: q.x, y: q.y, r: px(p, r) });
    }
    blob(ctx, circles, look.paint, look.trim, lw);
  };
  return { scr, depth, px, lw, poly, dot, ring, roundedBox };
}
