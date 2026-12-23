// The bow, tied, as drawn: two loops and two tails from its knot, facing
// the lens, sized by its distance. Its own module so the tree (tree_art.mjs)
// draws it tied and the bow off the tree (bow.mjs) in his hand and flying.
//
//   ROPE, KNOT                   its colours
//   paintTied(ctx, cam, p)       the bow, its knot at p [x, y, z]

export const ROPE = "#c9a45a", KNOT = "#d8b56a";

export function paintTied(ctx, cam, p3) {
  const p = cam.project(p3); if (!p) return;
  const r = Math.max(4, (cam.F * 0.09) / cam.view(p3)[2]);
  ctx.strokeStyle = ROPE; ctx.fillStyle = KNOT; ctx.lineWidth = Math.max(1.5, r * 0.25);
  for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(p.x + sgn * r * 0.8, p.y - r * 0.2, r * 0.8, r * 0.45, sgn * 0.4, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - r * 0.5, p.y + r * 1.1); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + r * 0.6, p.y + r * 1.0); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.25, 0, 7); ctx.fill();
}
