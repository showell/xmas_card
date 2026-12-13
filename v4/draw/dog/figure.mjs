// The dog, drawn from every angle: his rig (rig.mjs) projected through the
// camera and painted far to near, flat and outlined, in v1's dog colours
// (v3/draw/art/pets.mjs). One model gives every view: side on, three
// quarters, and from behind (the back of his head and his ears, one eye
// peeking over its crown: one eye always shows, eyes.mjs).
//
//   dogFigure(cam, o, t) -> { d, name, draw(ctx) }, a figure for the painter

import { rig } from "./rig.mjs";
import { eyesShown } from "./eyes.mjs";
import { LEG, TAIL } from "./poses.mjs";
import { facesCamera } from "../faces_camera.mjs";
import { blob, limb } from "../shapes.mjs";

const C = { fur: "#c79a5b", far: "#a47940", line: "#7a5428", chest: "#e2c28c", ear: "#7d5528", nose: "#1c1c1c", eye: "#2a1a0c" };

export function dogFigure(cam, o, t) {
  const R = rig(o, t);
  const depth = (p) => cam.view(p)[2];
  const scr = (p) => cam.project(p);
  const px = (p, m) => { const v = cam.view(p); return (m * cam.F) / v[2]; };
  const circle = (s) => { const q = scr(s.c); return q && { x: q.x, y: q.y, r: px(s.c, s.r) }; };
  const middle = [o.x, 0.3, o.z];
  return { d: cam.depth(middle), name: "dog", draw: (ctx) => {
    if (!scr(middle)) return;
    const lw = Math.max(0.6, px(middle, 0.007)), parts = [], shown = eyesShown(cam, R);
    // An eye: its white, and the pupil toward what he looks at.
    const look = o.look ? scr(o.look) : null;
    const eye = (c) => {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
      let dx = 0, dy = 0;
      if (look) { const vx = look.x - c.x, vy = look.y - c.y, n = Math.hypot(vx, vy) || 1; dx = (vx / n) * c.r * 0.4; dy = (vy / n) * c.r * 0.4; }
      ctx.fillStyle = C.eye; ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, c.r * 0.62, 0, 7); ctx.fill();
    };
    const mid = depth(R.body[1].c);
    // Legs and tail: the far side's darker.
    for (const leg of R.legs) {
      const pts = leg.pts.map(scr);
      if (pts.some((q) => !q)) continue;
      const far = depth(leg.pts[0]) > mid;
      parts.push({ d: depth(leg.pts[0]), draw: () => limb(ctx, pts, leg.pts.map((p, i) => px(p, LEG[i])), far ? C.far : C.fur, C.line, lw) });
    }
    const tl = R.tail.map(scr);
    if (tl.every(Boolean)) parts.push({ d: depth(R.tail[1]), draw: () => limb(ctx, tl, R.tail.map((p, i) => px(p, TAIL[i])), C.fur, C.line, lw) });
    // The body and neck, with his pale chest when it's turned to us.
    parts.push({ d: mid, draw: () => {
      blob(ctx, R.body.map(circle).filter(Boolean), C.fur, C.line, lw);
      if (facesCamera(R.chest.c, R.chest.out, cam.C)) { const c = circle(R.chest); if (c) { ctx.fillStyle = C.chest; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 0.8, c.r, 0, 0, 7); ctx.fill(); } }
    } });
    // The head: skull and muzzle as one; the nose and eyes on it where they
    // face us (from behind, the back of his head, and no nose).
    parts.push({ d: depth(R.skull.c), draw: () => {
      blob(ctx, [R.skull, ...R.muzzle].map(circle).filter(Boolean), C.fur, C.line, lw);
      if (facesCamera(R.nose.c, R.face, cam.C, -0.3)) {
        const n = circle(R.nose); if (n) { ctx.fillStyle = C.nose; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r * 1.2, n.r, 0, 0, 7); ctx.fill(); }
      }
      for (const { e } of shown.filter((s) => !s.peek)) { const c = circle(e); if (c) eye(c); }
    } });
    // The ears, each behind or before the skull as it hangs.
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
