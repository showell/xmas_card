// Flat, outlined shapes on screen, for figures built of rounded parts.

// A convex outline round some circles { x, y, r }, filled and outlined.
export function blob(ctx, circles, fill, line, lw) {
  const pts = [];
  for (const { x, y, r } of circles) for (let k = 0; k < 20; k++) pts.push({ x: x + r * Math.cos((k * Math.PI) / 10), y: y + r * Math.sin((k * Math.PI) / 10) });
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo = [], hi = [];
  for (const q of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  const h = lo.slice(0, -1).concat(hi.slice(0, -1));
  ctx.beginPath(); h.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
}
// A tapering limb through points { x, y }, `ws` its widths: round joints
// joined, its outline painted first.
export function limb(ctx, pts, ws, fill, line, lw) {
  for (const [color, grow] of [[line, lw], [fill, 0]]) {
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = "round";
    for (let i = 0; i < pts.length; i++) {
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, ws[i] / 2 + grow, 0, 7); ctx.fill();
      if (i) { ctx.lineWidth = (ws[i] + ws[i - 1]) / 2 + 2 * grow; ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke(); }
    }
  }
}
