// A robot's head as a part for his figure (figure.mjs): the neck, a
// rounded box (hers rounder), the antenna (it droops when he's glum), and
// on the faces turned to us, the eyes (they stand a little proud of the
// face), his mouth (her glasses and smile), the back of the head.
//
//   headPart(parts, P, S, H, headAt, look, normal, shows, cam, mouth)   pushes { name: "head", d, draw(ctx) }
//     mouth: 0 shut (his line, her smile) .. 1 wide open (speaking: an open mouth, dark, as tall as it is open)

import { limb } from "../shapes.mjs";
import { towardCamera } from "../faces_camera.mjs";

// His head's corners rounded this much, his units; his eyes look this far out to either side of his face, radians.
const HIS_HEAD_ROUND = 10, EYE_OUT = 0.5;

export function headPart(parts, P, S, H, headAt, look, normal, shows, cam, mouth = 0) {
  const { scr, depth, px, lw, poly, dot, ring, roundedBox } = P;
  const hD = S.headDepth / 2, hW = S.headW / 2, hH = S.headH, headMid = headAt(0, S.neck + hH / 2, 0);
  parts.push({ name: "head", d: depth(headMid), draw: (ctx) => {
    const n0 = headAt(0, 0, 0), n1 = headAt(0, S.neck + 2, 0), nq = [n0, n1].map(scr);
    if (nq.every(Boolean)) limb(ctx, nq, [px(n0, 8), px(n1, 8)], look.trim, look.trim, 0);
    const box = (f, u, s) => headAt(f, S.neck + u, s);
    const round = look.wife ? 11 : HIS_HEAD_ROUND;
    roundedBox(ctx, box, hD, hH, hW, round);
    // The antenna: it droops when he's glum.
    const d = H.droop, a = [box(-2, hH, 0), box(-4 - 12 * d, hH + 12 - 12 * d, 0)], aq = a.map(scr);
    if (aq.every(Boolean)) { ctx.strokeStyle = look.trim; ctx.lineWidth = px(a[0], 1.6); ctx.beginPath(); ctx.moveTo(aq[0].x, aq[0].y); ctx.lineTo(aq[1].x, aq[1].y); ctx.stroke(); dot(ctx, a[1], 3, "#f2c230"); }
    const front = normal(box, 1, 0, 0), back = normal(box, -1, 0, 0), faceOn = towardCamera(box(hD, hH / 2, 0), front, cam.C);
    // The eyes, proud of the face: each shows while its side of the head is
    // turned to us at all, or the face is. His sit out on his head's rounded
    // front corners, looking EYE_OUT to either side (Steve: "make his head a
    // little less boxy, so that we can see his eyes from more angles"): each
    // shows while it is turned to us at all, from up to EYE_OUT past side-on.
    for (const side of [-1, 1]) {
      const sideN = normal(box, 0, 0, side);
      let c, pupil, seen;
      if (look.wife) {
        c = box(hD + 2, 15, 7 * side); pupil = box(hD + 2 + S.eye * 0.6, 15, 7 * side);
        seen = faceOn > 0.15 || (faceOn > -0.25 && towardCamera(c, sideN, cam.C) > 0);
      } else {
        const o = [hD - round, hW - round], out = [Math.cos(EYE_OUT), Math.sin(EYE_OUT)], at = (r) => box(o[0] + out[0] * r, 15, side * (o[1] + out[1] * r));
        c = at(round + 2); pupil = at(round + 2 + S.eye * 0.6);
        seen = towardCamera(c, normal(box, out[0], 0, side * out[1]), cam.C) > 0;
      }
      if (!seen) continue;
      dot(ctx, c, S.eye, "#fff");
      const q = scr(c), r = px(c, S.eye); if (q) { ctx.strokeStyle = look.trim; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.stroke(); }
      dot(ctx, pupil, 3, "#1c2430");
      const s = 7 * side;
      if (look.wife) poly(ctx, ring(box, hD + 2.5, 15, s, 8), null, "#2b2b2b");
    }
    if (faceOn > 0.1 && mouth > 0.05) {
      // Speaking: an open mouth where the smile (or his line) is, as tall as it is open.
      const m = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return box(hD + 0.5, (look.wife ? 7.5 : 6) + Math.sin(a) * (0.8 + 3.2 * mouth), Math.cos(a) * 3.5); });
      poly(ctx, m, "#3a1414", "#2b2b2b");
    } else if (faceOn > 0.1) {
      if (look.wife) {
        poly(ctx, [box(hD + 2.5, 15, -1), box(hD + 2.5, 15, 1)], null, "#2b2b2b");
        const smile = Array.from({ length: 9 }, (_, i) => { const t = 0.2 + ((Math.PI - 0.4) * i) / 8; return box(hD + 0.5, 9 - 4 * Math.sin(t), 4 * Math.cos(t)); });
        const q = smile.map(scr); if (q.every(Boolean)) { ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = lw * 1.2; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); }
      } else {
        poly(ctx, [box(hD + 0.5, 6, -6), box(hD + 0.5, 6, 6)], null, look.trim);
      }
    }
    if (shows(box, back, box(-hD, hH / 2, 0))) {
      poly(ctx, [box(-hD - 0.5, 3, 0), box(-hD - 0.5, hH - 3, 0)], null, look.trim);
      for (const [u, s] of [[4, -11], [4, 11], [hH - 4, -11], [hH - 4, 11]]) dot(ctx, box(-hD - 0.5, u, s), 1.5, look.trim);
    }
  } });
}
