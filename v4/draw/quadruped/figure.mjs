// A four-legged animal, drawn from every angle, whatever the animal: his
// rig (world/quadruped_rig.mjs) projected through the camera and painted far to near, flat
// and outlined. His legs and tail (the far side's darker), his body (with
// his chest patch when it is turned to us), his head (skull and muzzle as
// one, the nose and eyes on it where they face us), his ears, each behind
// or before his head as it stands. The animal (`look`) says what is his
// own:
//
//   name           his name, given back on the figure
//   colours        { fur, far, line, ear, nose, chest }
//   LEG, TAIL      widths (metres), root to tip
//   middle         how high his middle is above his feet (metres), for his
//                  depth (`o.y`, if set, lifts him off the ground)
//   outline        his outline's width (metres), at least 0.6 pixels
//   eyesShown(cam, R)   which eyes to draw: [{ e, peek }] (a peeking eye is
//                  drawn over everything, on the crown of his head)
//   eye(ctx, c, o, scr)  paints one eye, c: { x, y, r } on screen
//   noseShows      how far his nose may be turned from us and still show (a cosine)
//
//   quadrupedFigure(cam, o, t, rig, look) -> { d, name, draw(ctx) }
//   cam a projected camera (crew/projection.mjs); o the actor's numbers;
//   rig his rig (world/quadruped_rig.mjs); d his middle's distance from the camera, metres.

import { facesCamera } from "../faces_camera.mjs";
import { blob, limb } from "../shapes.mjs";

export function quadrupedFigure(cam, o, t, R, look) {
  const C = look.colours;
  const depth = (p) => cam.view(p)[2];
  const scr = (p) => cam.project(p);
  // A length of m metres seen at world point p, in pixels; a sphere
  // { c, r } as a circle on the screen, or null behind the camera.
  const px = (p, m) => { const v = cam.view(p); return (m * cam.F) / v[2]; };
  const circle = (s) => { const q = scr(s.c); return q && { x: q.x, y: q.y, r: px(s.c, s.r) }; };
  const middle = [o.x, o.y ? o.y + look.middle : look.middle, o.z];
  return { d: cam.depth(middle), name: look.name, draw: (ctx) => {
    if (!scr(middle)) return;
    const lw = Math.max(0.6, px(middle, look.outline)), parts = [], shown = look.eyesShown(cam, R);
    const eye = (c) => look.eye(ctx, c, o, scr);
    const mid = depth(R.body[1].c);
    // Legs and tail: the far side's darker.
    for (const leg of R.legs) {
      const pts = leg.pts.map(scr);
      if (pts.some((q) => !q)) continue;
      const far = depth(leg.pts[0]) > mid;
      parts.push({ d: depth(leg.pts[0]), draw: () => limb(ctx, pts, leg.pts.map((p, i) => px(p, look.LEG[i])), far ? C.far : C.fur, C.line, lw) });
    }
    const tl = R.tail.map(scr);
    if (tl.every(Boolean)) parts.push({ d: depth(R.tail[1]), draw: () => limb(ctx, tl, R.tail.map((p, i) => px(p, look.TAIL[i])), C.fur, C.line, lw) });
    // The body, with his pale chest when it's turned to us.
    parts.push({ d: mid, draw: () => {
      blob(ctx, R.body.map(circle).filter(Boolean), C.fur, C.line, lw);
      if (R.chest && facesCamera(R.chest.c, R.chest.out, cam.C)) { const c = circle(R.chest); if (c) { ctx.fillStyle = C.chest; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 0.8, c.r, 0, 0, 7); ctx.fill(); } }
    } });
    // The head: skull and muzzle as one; the nose and eyes on it where they
    // face us (from behind, the back of his head, and no nose).
    parts.push({ d: depth(R.skull.c), draw: () => {
      blob(ctx, [R.skull, ...R.muzzle].map(circle).filter(Boolean), C.fur, C.line, lw);
      if (facesCamera(R.nose.c, R.face, cam.C, look.noseShows)) {
        const n = circle(R.nose); if (n) { ctx.fillStyle = C.nose; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r * 1.2, n.r, 0, 0, 7); ctx.fill(); }
      }
      for (const { e } of shown.filter((s) => !s.peek)) { const c = circle(e); if (c) eye(c); }
    } });
    // The ears, each behind or before the skull as it stands or hangs.
    for (const ear of R.ears) {
      const pts = ear.map(scr);
      if (pts.some((q) => !q)) continue;
      const c = [0, 1, 2].map((i) => ear.reduce((s, p) => s + p[i], 0) / ear.length);
      parts.push({ d: depth(c), draw: () => {
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
        ctx.fillStyle = C.ear; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
      } });
    }
    parts.sort((a, b) => b.d - a.d);
    for (const p of parts) p.draw();
    // A peeking eye, over everything: on the crown of his head, on its side.
    for (const { e } of shown.filter((s) => s.peek)) {
      const s = circle(R.skull), q = scr(e.c); if (!s || !q) continue;
      const vx = q.x - s.x, vy = q.y - s.y, n = Math.hypot(vx, vy) || 1, ux = vx / n, uy = vy / n - 1.2, m = Math.hypot(ux, uy);
      eye({ x: s.x + (ux / m) * s.r * 0.7, y: s.y + (uy / m) * s.r * 0.7, r: px(e.c, e.r) });
    }
  } };
}
