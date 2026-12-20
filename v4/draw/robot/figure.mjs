// A robot, drawn from every angle: his rig (rig.mjs) projected through the
// camera and painted far to near, flat and outlined in v1's colours. His
// torso and head are rounded boxes; on whichever faces are turned to us,
// his features: his eyes (they stand a little proud of his face, so side
// on the near one still shows), his mouth, his chest panel and light (her
// apron and its heart; her glasses and smile), the back panel and the
// back of the head; his antenna. His far limbs are the darker paint.
//
//   robotFigure(cam, o, pose, look, load?) -> { d, draw(ctx) }
//   cam a projected camera (crew/projection.mjs); o his actor's numbers
//   { x, z, heading }; pose as rig.mjs takes it; look: { k (his scale),
//   paint, trim, dark (colours), wife (true for her features) }; d his depth
//   in metres from the camera, taken 0.7 m above his place. `load(parts)`,
//   if given, pushes what he holds (the tree) among his own parts, so his
//   limbs and it are painted far to near together: an arm round it is
//   drawn over it.

import { blob, limb } from "../shapes.mjs";
import { towardCamera } from "../faces_camera.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { rig } from "./rig.mjs";

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

export function robotFigure(cam, o, pose, look, load) {
  const S = pose.physique ?? SIZE, k = look.k, m = k / 100, R = rig(o, pose, k), T = R.torso, H = R.head;
  const scr = (p) => cam.project(p), depth = (p) => cam.view(p)[2];
  // A length in his units, seen at world point p, in pixels.
  const px = (p, units) => (units * m * cam.F) / depth(p);
  // Points on the torso ([forward from its middle, up from its base, side])
  // and on the head ([forward, up from the neck, side]), in his units, as
  // world points.
  const torsoAt = (f, u, s) => R.upper(T.base.f + T.fore.f * f + T.up.f * u, T.base.u + T.fore.u * f + T.up.u * u, s);
  const headAt = R.headAt;
  // Which way a face of the torso or head points, in the world, and is it turned to us?
  const normal = (fn, f, u, s) => { const v = sub(fn(f, u, s), fn(0, 0, 0)), n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const shows = (fn, n, p, least = 0.05) => towardCamera(p, n, cam.C) > least;
  const ring = (fn, f, u, s, r, n = 16) => Array.from({ length: n }, (_, i) => fn(f, u + r * Math.cos((2 * Math.PI * i) / n), s + r * Math.sin((2 * Math.PI * i) / n)));
  // His middle, 60 units up; his outline's width there, in pixels.
  const middle = R.at(0, 60, 0);
  const lw = Math.max(0.6, px(middle, 1.2));
  // A world polygon, filled and/or outlined; skipped if any corner is behind
  // the camera.
  const poly = (ctx, pts, fill, line) => {
    const q = pts.map(scr); if (q.some((x) => !x)) return;
    ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(); }
  };
  // A filled disc at world point p, radius r in his units.
  const dot = (ctx, p, r, fill) => { const q = scr(p); if (!q) return; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(q.x, q.y, px(p, r), 0, 7); ctx.fill(); };
  // A rounded box: the convex outline round spheres at its eight corners.
  const roundedBox = (ctx, fn, halfF, height, halfS, r) => {
    const circles = [];
    for (const f of [-halfF + r, halfF - r]) for (const u of [r, height - r]) for (const s of [-halfS + r, halfS - r]) {
      const p = fn(f, u, s), q = scr(p); if (q) circles.push({ x: q.x, y: q.y, r: px(p, r) });
    }
    blob(ctx, circles, look.paint, look.trim, lw);
  };
  const parts = [];
  // His head's corners rounded this much, his units; his eyes look this far out to either side of his face, radians.
  const HIS_HEAD_ROUND = 10, EYE_OUT = 0.5;
  const torsoMid = torsoAt(0, T.height / 2, 0);
  // Limbs: far side darker.
  const far = (side) => towardCamera(torsoMid, normal(torsoAt, 0, 0, side), cam.C) < 0;
  for (const L of R.legs) {
    const pts = [L.hip, L.knee, L.foot].map(scr); if (pts.some((q) => !q)) continue;
    // The thigh and the shin (with its foot) apart, as the arm's two bones are.
    const side = L.side < 0 ? "left" : "right", colour = far(L.side) ? look.dark : look.paint;
    parts.push({ name: `${side} thigh`, d: depth(mid(L.hip, L.knee)), draw: (ctx) => limb(ctx, pts.slice(0, 2), [L.hip, L.knee].map((p) => px(p, 10)), colour, look.trim, lw) });
    parts.push({ name: `${side} shin`, d: depth(mid(L.knee, L.foot)), draw: (ctx) => {
      limb(ctx, pts.slice(1), [L.knee, L.foot].map((p) => px(p, 10)), colour, look.trim, lw);
      const hs = [L.heel, L.toe].map(scr); if (hs.every(Boolean)) limb(ctx, hs, [L.heel, L.toe].map((p) => px(p, S.footHeight)), look.trim, look.trim, 0);
    } });
  }
  for (const A of R.arms) {
    const pts = [A.shoulder, A.elbow, A.hand].map(scr); if (pts.some((q) => !q)) continue;
    // The upper arm and the forearm apart: each can be in front of or behind what the other isn't.
    const side = A.side < 0 ? "left" : "right", colour = far(A.side) ? look.dark : look.paint;
    parts.push({ name: `${side} upper arm`, d: depth(mid(A.shoulder, A.elbow)), draw: (ctx) => limb(ctx, pts.slice(0, 2), [A.shoulder, A.elbow].map((p) => px(p, 8)), colour, look.trim, lw) });
    parts.push({ name: `${side} forearm`, d: depth(mid(A.elbow, A.hand)), draw: (ctx) => {
      limb(ctx, pts.slice(1), [A.elbow, A.hand].map((p) => px(p, 8)), colour, look.trim, lw);
      dot(ctx, A.hand, 5, look.trim);
    } });
  }
  // The torso, its belt, and what is on its front or back.
  const halfD = S.torsoDepth / 2, halfW = S.width / 2, top = T.height;
  parts.push({ name: "torso", d: depth(torsoMid), draw: (ctx) => {
    roundedBox(ctx, torsoAt, halfD, top, halfW, 6);
    const front = normal(torsoAt, 1, 0, 0), back = normal(torsoAt, -1, 0, 0);
    if (shows(torsoAt, front, torsoAt(halfD, top / 2, 0))) {
      const f = halfD + 0.5;
      poly(ctx, [torsoAt(f, 0, -halfW + 3), torsoAt(f, 0, halfW - 3), torsoAt(f, 6, halfW - 3), torsoAt(f, 6, -halfW + 3)], look.trim);
      if (look.wife) {
        poly(ctx, [torsoAt(f, 7, -11), torsoAt(f, 7, 11), torsoAt(f, top - 14, 11), torsoAt(f, top - 14, -11)], "#fffaf0");
        dot(ctx, torsoAt(f + 0.3, top - 24, -2.6), 3, "#d63a2f"); dot(ctx, torsoAt(f + 0.3, top - 24, 2.6), 3, "#d63a2f");
        poly(ctx, [torsoAt(f + 0.3, top - 25, -5.4), torsoAt(f + 0.3, top - 25, 5.4), torsoAt(f + 0.3, top - 31, 0)], "#d63a2f");
      } else {
        poly(ctx, [torsoAt(f, top - 24, -8), torsoAt(f, top - 24, 8), torsoAt(f, top - 10, 8), torsoAt(f, top - 10, -8)], "#d9e4ee");
      }
      dot(ctx, torsoAt(f + 0.4, look.wife ? top - 34 : 18, 0), 2.5, "#5fc96a");
    }
    if (shows(torsoAt, back, torsoAt(-halfD, top / 2, 0))) {
      const f = -halfD - 0.5;
      poly(ctx, [torsoAt(f, top - 30, -9), torsoAt(f, top - 30, 9), torsoAt(f, top - 8, 9), torsoAt(f, top - 8, -9)], look.dark);
      for (let v = 0; v < 4; v++) poly(ctx, [torsoAt(f - 0.2, top - 26 + v * 5, -6), torsoAt(f - 0.2, top - 26 + v * 5, 6)], null, look.trim);
      poly(ctx, [torsoAt(f, 0, -halfW + 3), torsoAt(f, 0, halfW - 3), torsoAt(f, 6, halfW - 3), torsoAt(f, 6, -halfW + 3)], look.trim);
    }
  } });
  // The head: neck, rounded box (hers rounder), antenna, and its faces' features.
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
    if (faceOn > 0.1) {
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
  if (load) load(parts);
  return { parts, d: cam.depth([o.x, 0.7, o.z]), draw: (ctx) => {
    if (!scr(middle)) return;
    parts.sort((a, b) => b.d - a.d);
    for (const p of parts) p.draw(ctx);
  } };
}
