// The dog, drawn from every angle: a rig in the world, his body, neck,
// head, ears, four legs and tail as rounded parts, put where his numbers
// say (position, heading, posture, odometer, `look`), projected through the
// camera, and painted far to near, flat and outlined, in v1's dog colours
// (v3/draw/art/pets.mjs). One model gives every view: side on, three
// quarters, and from behind (the back of his head and his ears, one eye
// peeking over its crown: one eye always shows).
//
// His own frame: [forward, up, side] in metres, side positive to his right.

import { NECK } from "../actors/dog/neck.mjs";

const C = { fur: "#c79a5b", far: "#a47940", line: "#7a5428", chest: "#e2c28c", ear: "#7d5528", nose: "#1c1c1c", eye: "#2a1a0c" };

// The poses. Spheres [forward, up, radius] for the body; the neck's pivot,
// where his head turns; legs [forward, up] joint by joint (root to paw), at
// `apart` to each side; the tail, base to tip.
const POSES = {
  stand: {
    hip: [-0.2, 0.42, 0.115], mid: [-0.02, 0.43, 0.12], chest: [0.15, 0.44, 0.135], withers: [0.24, 0.5, 0.08], pivot: NECK.pivot.stand,
    front: [[0.15, 0.4], [0.16, 0.24], [0.17, 0.02]], frontApart: 0.075,
    hind: [[-0.2, 0.4], [-0.13, 0.25], [-0.25, 0.12], [-0.22, 0.02]], hindApart: 0.08,
    tail: [[-0.31, 0.46], [-0.42, 0.48], [-0.5, 0.43], [-0.54, 0.35]],
  },
  // Lying, a sphinx: the body low, forelegs out along the ground, the hind
  // legs folded beside the haunches, the head up.
  lying: {
    hip: [-0.18, 0.14, 0.125], mid: [-0.01, 0.15, 0.125], chest: [0.14, 0.18, 0.13], withers: [0.2, 0.25, 0.08], pivot: NECK.pivot.lying,
    front: [[0.13, 0.12], [0.12, 0.04], [0.38, 0.03]], frontApart: 0.075,
    hind: [[-0.18, 0.15], [-0.02, 0.07], [-0.22, 0.04], [-0.1, 0.025]], hindApart: 0.14,
    tail: [[-0.3, 0.13], [-0.42, 0.06], [-0.53, 0.03], [-0.62, 0.04]],
  },
  // Sitting: haunches down, front legs straight, chest up.
  sit: {
    hip: [-0.14, 0.17, 0.13], mid: [-0.04, 0.27, 0.12], chest: [0.1, 0.38, 0.13], withers: [0.16, 0.48, 0.08], pivot: [0.19, 0.51],
    front: [[0.12, 0.36], [0.15, 0.2], [0.17, 0.02]], frontApart: 0.075,
    hind: [[-0.14, 0.15], [0.02, 0.08], [-0.18, 0.03], [-0.02, 0.025]], hindApart: 0.13,
    tail: [[-0.25, 0.06], [-0.36, 0.03], [-0.45, 0.02], [-0.52, 0.04]],
  },
};
// The head, from the neck's pivot (head turned straight ahead, level):
// the skull, the muzzle, the nose, the eyes, and the ears hanging down its
// sides (an outline, at its side).
const HEAD = {
  skull: [0.09, 0.08, 0, 0.095], muzzle: [[0.19, 0.05, 0, 0.058], [0.245, 0.04, 0, 0.045]], nose: [0.29, 0.045, 0, 0.022],
  eye: [0.155, 0.11, 0.05, 0.018],
  ear: [[0.1, 0.15, 0.07], [0.04, 0.15, 0.085], [0.02, 0.03, 0.115], [0.06, -0.03, 0.11], [0.1, 0.06, 0.1]],
};
// Leg widths (metres), root to paw; the tail's.
const LEG = [0.075, 0.055, 0.042, 0.036], TAIL = [0.045, 0.035, 0.026, 0.018];

const lerp = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => {
  if (typeof a === "number") return lerp(a, b, k);
  return a.map((v, i) => blend(v, b[i], k));
};
function poseOf(o) {
  if (o.posture === "sit") return POSES.sit;
  const down = o.pose.down ?? (o.posture === "lying" ? 1 : 0);
  const out = {};
  for (const k of Object.keys(POSES.stand)) out[k] = blend(POSES.stand[k], POSES.lying[k], down);
  return out;
}

// The trot: diagonal pairs swing together, each paw lifting as it comes
// forward; a 0.6 m stride. Offsets [forward, lift] for a leg at `phase`.
function swing(o, phase) {
  if (Math.abs(o.speed) < 0.05 || o.posture !== "move") return [0, 0];
  const a = 2 * Math.PI * (o.odometer / 0.6 + phase);
  return [0.1 * Math.sin(a), 0.05 * Math.max(0, Math.cos(a))];
}

// How his head is turned from his body, [across, up]: his gaze (his own,
// actors/dog.mjs), as it is. The drawing shows where he looks; it never
// decides it.
const headTurn = (o) => (o.gaze ? [wrap(o.gaze.heading - o.heading), o.gaze.pitch] : [0, 0]);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The rig in the world: every part's points, where the dog `o` is.
export function rig(o, t) {
  const P = poseOf(o), fw = [Math.sin(o.heading), Math.cos(o.heading)], rt = [fw[1], -fw[0]];
  const at = (f, u, s) => [o.x + fw[0] * f + rt[0] * s, u, o.z + fw[1] * f + rt[1] * s];
  const body = ["hip", "mid", "chest", "withers"].map((k) => ({ c: at(P[k][0], P[k][1], 0), r: P[k][2] }));
  const legs = [];
  for (const [which, phase] of [["front", 0], ["hind", 0.5]]) for (const side of [-1, 1]) {
    const [df, lift] = swing(o, phase + (side > 0 ? 0.5 : 0)), pts = P[which], n = pts.length;
    legs.push({ side, pts: pts.map(([f, u], i) => { const k = i / (n - 1); return at(f + df * k, u + lift * k * k, side * P[`${which}Apart`] * (1 + 0.1 * (1 - k))); }) });
  }
  const wag = (o.pose.wag ?? 0) * Math.sin(t * 14);
  const tail = P.tail.map(([f, u], i) => at(f, u, wag * 0.08 * i));
  // The head: pitched, then turned across, about the neck's pivot.
  const [yaw, pitch] = headTurn(o);
  const head = ([a, b, c]) => {
    const a1 = a * Math.cos(pitch) - b * Math.sin(pitch), b1 = a * Math.sin(pitch) + b * Math.cos(pitch);
    return at(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  // The ears hang: they turn across with the head, but only a little with its pitch.
  const ear = ([a, b, c]) => {
    const p = pitch * 0.3, a1 = a * Math.cos(p) - b * Math.sin(p), b1 = a * Math.sin(p) + b * Math.cos(p);
    return at(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  const H = HEAD, sk = H.skull;
  const skull = { c: head(sk), r: sk[3] };
  const muzzle = H.muzzle.map((m) => ({ c: head(m), r: m[3] }));
  const nose = { c: head(H.nose), r: H.nose[3] };
  // Where his face points, and each eye's outward way, in the world.
  const dirOf = (p, q) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const eyes = [-1, 1].map((side) => { const e = [H.eye[0], H.eye[1], side * H.eye[2]]; return { c: head(e), r: H.eye[3], out: dirOf(skull.c, head(e)) }; });
  const ears = [-1, 1].map((side) => H.ear.map(([a, b, c]) => ear([a, b, side * c])));
  const chest = { c: at(P.chest[0] + 0.09, P.chest[1] - 0.02, 0), r: 0.07, out: [fw[0], 0, fw[1]] };
  return { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face: dirOf(skull.c, nose.c) };
}

// Is a part's outward way turned toward the camera at `C` (by more than
// `least`, the cosine of the angle)? A nose shows in profile, so it may be
// turned a little away.
function facing(p, out, C, least = 0.05) {
  const v = [C[0] - p[0], C[1] - p[1], C[2] - p[2]], n = Math.hypot(...v) || 1;
  return (out[0] * v[0] + out[1] * v[1] + out[2] * v[2]) / n > least;
}
// Which of his eyes the camera sees: those turned toward it.
export const eyesSeen = (cam, R) => R.eyes.filter((e) => facing(e.c, e.out, cam.C)).length;
// The eyes we draw: those the camera sees; and when it sees neither (his
// head turned away from us), the nearer one, peeking over the crown of his
// head. One eye always shows.
export function eyesShown(cam, R) {
  const seen = R.eyes.filter((e) => facing(e.c, e.out, cam.C)).map((e) => ({ e, peek: false }));
  if (seen.length) return seen;
  const toward = (e) => { const v = [cam.C[0] - e.c[0], cam.C[1] - e.c[1], cam.C[2] - e.c[2]], n = Math.hypot(...v) || 1; return (e.out[0] * v[0] + e.out[1] * v[1] + e.out[2] * v[2]) / n; };
  const near = toward(R.eyes[0]) >= toward(R.eyes[1]) ? R.eyes[0] : R.eyes[1];
  return [{ e: near, peek: true }];
}

// A convex outline round some circles on screen, filled and outlined.
function blob(ctx, circles, fill, line, lw) {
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
// A tapering limb on screen: round joints joined, its outline painted first.
function limb(ctx, pts, ws, fill, line, lw) {
  for (const [color, grow] of [[line, lw], [fill, 0]]) {
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = "round";
    for (let i = 0; i < pts.length; i++) {
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, ws[i] / 2 + grow, 0, 7); ctx.fill();
      if (i) { ctx.lineWidth = (ws[i] + ws[i - 1]) / 2 + 2 * grow; ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke(); }
    }
  }
}

// The dog as one figure for the painter: { d, name, draw }.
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
      if (facing(R.chest.c, R.chest.out, cam.C)) { const c = circle(R.chest); if (c) { ctx.fillStyle = C.chest; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 0.8, c.r, 0, 0, 7); ctx.fill(); } }
    } });
    // The head: skull and muzzle as one; the nose and eyes on it where they
    // face us (from behind, the back of his head, and no nose).
    parts.push({ d: depth(R.skull.c), draw: () => {
      blob(ctx, [R.skull, ...R.muzzle].map(circle).filter(Boolean), C.fur, C.line, lw);
      if (facing(R.nose.c, R.face, cam.C, -0.3)) {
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
