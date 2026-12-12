// A copy of v1's pets.js (repo root), the art the showrunner likes, made a
// module: cribbed, never imported. Only the lines marked v3 differ.
import { Motion } from "./motion.mjs"; // v3
// The pets: a dark grey short-haired cat and a brown dog, drawn flat
// (indoors.js puts them in the world), in centimetres: (x, y) is the
// ground under the animal's middle, y up the screen negative, facing right
// unless `facing` is -1.
//
// Each animal is a skeleton: hips H and shoulders S, a head, four legs and
// a tail. A pose is a set of those numbers, and poses blend (`mix`). The
// drawing is built round the skeleton the way the animal is: a torso with
// a deep chest, a waist and a croup, turned with the spine; a neck wedge
// from the withers to the skull; front legs of upper arm, forearm and a
// short pastern, elbow back; hind legs of a thigh (a filled mass from the
// hip to the knee), the gaskin back down to the hock, and the long foot;
// every leg tapering to a small oval paw. A leg's joints are given in the
// pose (folded poses: a sit, lying down) or found by reaching from its
// root (standing and moving poses), so bones keep their length as it moves.
"use strict";

const Pets = (() => {
  const M = Motion;
  const CAT = { fur: "#4b5058", far: "#3b3f46", belly: "#5b616a", line: "#2c3036", light: "rgba(196,206,220,0.55)", pink: "#e9a3ad", eye: "#c9d85a" };
  const DOG = { fur: "#c79a5b", far: "#a47940", line: "#7a5428", light: "rgba(255,238,200,0.5)", chest: "#e2c28c", ear: "#7d5528", dark: "#5a3d1a" };
  const pt = (x, y) => ({ x, y });
  const add = (a, b) => pt(a.x + b.x, a.y + b.y);
  const lerpP = (a, b, u) => pt(M.lerp(a.x, b.x, u), M.lerp(a.y, b.y, u));
  const turn = (v, a) => pt(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));

  // Blend two poses (numbers, points, and lists of points) by u.
  function mix(a, b, u) {
    const out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const va = a[k] === undefined ? b[k] : a[k], vb = b[k] === undefined ? va : b[k];
      if (typeof va === "number") out[k] = M.lerp(va, vb, u);
      else if (Array.isArray(va)) out[k] = va.map((p, i) => lerpP(p, vb[i], u));
      else if (va && typeof va === "object") out[k] = lerpP(va, vb, u);
      else out[k] = u < 0.5 ? va : vb;
    }
    return out;
  }
  // A pose from a list of [u, pose] keys, blended at u.
  function keyed(keys, u, D) {
    if (u <= keys[0][0]) return full(keys[0][1], D);
    for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) return mix(full(keys[i - 1][1], D), full(keys[i][1], D), M.smooth((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return full(keys[keys.length - 1][1], D);
  }

  // A pose with every joint filled in: the wrist a pastern above the paw,
  // the elbow (back) and the knee (forward) reached for from the roots.
  function full(P, D) {
    if (P.elbow && P.wrist && P.knee) return P;
    const fr = add(P.S, D.fRoot), hr = add(P.H, D.hRoot);
    const wrist = P.wrist || P.front.map((q) => pt(q.x - D.pastern.x, q.y - D.pastern.y));
    const elbow = P.elbow || wrist.map((w) => M.reach(fr, w, D.arm[0], D.arm[1], 1).joint);
    const knee = P.knee || P.hock.map((h) => M.reach(hr, h, D.thigh[0], D.thigh[1], -1).joint);
    return { ...P, wrist, elbow, knee };
  }

  // A smooth closed outline through the midpoints of a polygon's sides.
  function smoothPath(ctx, pts) {
    const n = pts.length, mid = (a, b) => pt((a.x + b.x) / 2, (a.y + b.y) / 2);
    const m0 = mid(pts[n - 1], pts[0]);
    ctx.beginPath(); ctx.moveTo(m0.x, m0.y);
    for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p.x, p.y, m.x, m.y); }
    ctx.closePath();
  }
  function shape(ctx, pts, fill, line, lw) {
    smoothPath(ctx, pts); ctx.fillStyle = fill; ctx.fill();
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
  }
  // A convex blob round some circles, filled and outlined.
  function blob(ctx, circles, fill, line, lw) {
    const pts = [];
    for (const [c, r] of circles) for (let k = 0; k < 20; k++) pts.push(pt(c.x + r * Math.cos((k * Math.PI) / 10), c.y + r * Math.sin((k * Math.PI) / 10)));
    pts.sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], hi = [];
    for (const q of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    const h = lo.slice(0, -1).concat(hi.slice(0, -1));
    ctx.beginPath(); h.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
  }
  // A tapering limb: round joints joined by trapezoids, widths `ws`; the
  // outline is the same shape grown by `lw`, painted first.
  function capsules(ctx, pts, ws, grow, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < pts.length; i++) { ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, ws[i] / 2 + grow, 0, 7); ctx.fill(); }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-3;
      const nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d, ra = ws[i] / 2 + grow, rb = ws[i + 1] / 2 + grow;
      ctx.beginPath(); ctx.moveTo(a.x + nx * ra, a.y + ny * ra); ctx.lineTo(b.x + nx * rb, b.y + ny * rb);
      ctx.lineTo(b.x - nx * rb, b.y - ny * rb); ctx.lineTo(a.x - nx * ra, a.y - ny * ra); ctx.closePath(); ctx.fill();
    }
  }
  function limb(ctx, pts, ws, fill, line, lw) { if (line) capsules(ctx, pts, ws, lw, line); capsules(ctx, pts, ws, 0, fill); }
  // A paw: a small oval ahead of the leg's end, lying flat unless the leg
  // above it is steep and tipped. `mitt` (`w`, the leg's width there): one
  // rounded mitt grown out of the leg, the seam between them filled over,
  // so it doesn't read as a second oval (a hoof).
  function paw(ctx, from, at, len, ht, fill, line, lw, mitt = 0) {
    let a = Math.atan2(at.y - from.y, at.x - from.x) - Math.PI / 2;
    if (Math.abs(a) > 0.9) a = 0;
    const c = add(at, turn(pt(len * (mitt ? 0.18 : 0.28), -ht * (mitt ? 0.42 : 0.35)), a));
    ctx.beginPath(); ctx.ellipse(c.x, c.y, len / 2, ht / 2, a, 0, 7);
    ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(); }
    if (mitt) { ctx.beginPath(); ctx.arc(at.x, at.y, mitt * 0.5, 0, 7); ctx.fill(); }
  }
  // A tail: a cubic curve, tapering from w0 to a third of it.
  function tail(ctx, [p0, c1, c2, p3], w0, fill, line, lw) {
    const at = (s) => pt((1 - s) ** 3 * p0.x + 3 * s * (1 - s) ** 2 * c1.x + 3 * s * s * (1 - s) * c2.x + s ** 3 * p3.x, (1 - s) ** 3 * p0.y + 3 * s * (1 - s) ** 2 * c1.y + 3 * s * s * (1 - s) * c2.y + s ** 3 * p3.y);
    const pts = Array.from({ length: 15 }, (_, i) => at(i / 14));
    limb(ctx, pts, pts.map((_, i) => M.lerp(w0, w0 * 0.35, (i / 14) ** 1.4)), fill, line, lw);
  }

  // The torso: round the shoulders and hips, in the spine's frame (x along
  // it, y toward the belly), so a sitting animal's chest faces forward.
  // `deep` is how far the chest hangs below the shoulders, `tuck` how high
  // the waist rides.
  function torso(P, deep, tuck) {
    const a = Math.atan2(P.S.y - P.H.y, P.S.x - P.H.x), Mid = lerpP(P.H, P.S, 0.5), rS = P.rS, rH = P.rH;
    const at = (c, x, y) => add(c, turn(pt(x, y), a));
    return [
      at(P.S, rS * 0.95, -rS * 0.3), at(P.S, 0, -rS * 0.98), at(Mid, 0, -(rS + rH) * 0.42), at(P.H, 1, -rH * 0.95),
      at(P.H, -rH * 0.98, -rH * 0.1), at(P.H, -rH * 0.55, rH * 0.85), at(P.H, rH * 0.5, rH * 0.8),
      at(Mid, 3, (rS + rH) * 0.5 * tuck), at(P.S, -2, rS * deep), at(P.S, rS * 0.8, rS * 0.6),
    ];
  }
  // The neck: the withers and the chest's front to the back of the skull
  // and the throat.
  function neck(P, nape, throat) {
    const a = Math.atan2(P.S.y - P.H.y, P.S.x - P.H.x), at = (x, y) => add(P.S, turn(pt(x, y), a));
    return [at(P.rS * 0.1, -P.rS * 0.95), add(P.head, nape), add(P.head, throat), at(P.rS * 0.95, -P.rS * 0.05)];
  }
  // A rim of light along the back, from the withers to the croup.
  function backLight(ctx, body, color, w) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round";
    const m = (a, b) => pt((a.x + b.x) / 2, (a.y + b.y) / 2);
    ctx.beginPath(); const s = m(body[0], body[1]); ctx.moveTo(s.x, s.y);
    for (let i = 1; i <= 3; i++) { const e = m(body[i], body[i + 1]); ctx.quadraticCurveTo(body[i].x, body[i].y, e.x, e.y); }
    ctx.stroke();
  }

  // One animal's body and legs, given its full pose P, its dimensions D and
  // colours C; the head is drawn by the caller, after.
  function bodyAndLegs(ctx, P, D, C, tailPts) {
    const legs = (i, fill) => {
      const fr = add(P.S, D.fRoot), hr = add(P.H, D.hRoot);
      // Hind: the gaskin and foot first, then the thigh over its top.
      limb(ctx, [P.knee[i], P.hock[i], P.hind[i]], [D.w.knee, D.w.hock, D.w.foot], fill, C.line, D.lw);
      paw(ctx, P.hock[i], P.hind[i], D.paw[0], D.paw[1], fill, C.line, D.lw, D.mitt ? D.w.foot : 0);
      blob(ctx, [[hr, D.w.thigh], [P.knee[i], D.w.knee / 2 + 0.6]], fill, C.line, D.lw);
      return () => {
        limb(ctx, [fr, P.elbow[i], P.wrist[i], P.front[i]], [D.w.arm, D.w.elbow, D.w.wrist, D.w.foot], fill, C.line, D.lw);
        paw(ctx, P.wrist[i], P.front[i], D.paw[0], D.paw[1], fill, C.line, D.lw, D.mitt ? D.w.foot : 0);
      };
    };
    legs(0, C.far)();
    tail(ctx, tailPts, D.w.tail, C.fur, C.line, D.lw);
    const body = torso(P, D.deep, D.tuck), nk = neck(P, D.nape, D.throat);
    shape(ctx, nk, C.fur, C.line, D.lw);
    shape(ctx, body, C.fur, C.line, D.lw);
    shape(ctx, nk, C.fur, null); // over the torso's outline at the join
    backLight(ctx, body, C.light, D.lw * 2.2);
    return { body, near: legs(1, C.fur) };
  }

  // ---- The cat ----
  const CAT_D = { fRoot: pt(1, 3), hRoot: pt(1, 1.5), arm: [7.5, 8], pastern: pt(0.6, 2.6), thigh: [8.5, 7.5], deep: 0.95, tuck: 0.72,
    nape: pt(-5, -3), throat: pt(1, 5), lw: 0.55, paw: [4.2, 2.9], mitt: true,
    w: { arm: 4.8, elbow: 3.4, wrist: 2.2, foot: 2.1, thigh: 6.8, knee: 3.4, hock: 2.2, tail: 3.8 } };
  // A pose: hips H and shoulders S (radii rH, rS), the head and its turn
  // (`nod`, radians, chin down positive), paws [far, near] front and hind,
  // the hind hocks, the tail's four points, the ears' lie (0 up, 1 flat back);
  // folded poses give their knees (and elbows and wrists) too.
  const CAT_POSES = {
    stand: { H: pt(-13, -19), S: pt(11, -20), rH: 8.5, rS: 8, head: pt(23, -28), nod: 0,
      front: [pt(14, 0), pt(10.5, 0)], hind: [pt(-11, 0), pt(-14, 0)], hock: [pt(-16, -6), pt(-19, -6)],
      tail: [pt(-20, -21), pt(-30, -22), pt(-35, -34), pt(-29, -44)], ears: 0 },
    crouch: { H: pt(-13, -11), S: pt(9, -9), rH: 8.5, rS: 8, head: pt(20, -14), nod: -0.15,
      front: [pt(14, 0), pt(12, 0)], hind: [pt(-6, 0), pt(-8, 0)], hock: [pt(-15, -1.5), pt(-17, -1.5)],
      tail: [pt(-20, -12), pt(-30, -10), pt(-40, -8), pt(-48, -11)], ears: 0.25 },
    // The cat sit: haunches down and round, the hind feet flat on the floor
    // forward under them, the chest up, the front legs straight down and the
    // front paws together, the tail wrapped round them.
    sit: { H: pt(-7, -9), S: pt(6, -19), rH: 9.5, rS: 7, head: pt(11, -29), nod: 0.05,
      front: [pt(9.5, 0), pt(8, 0)], wrist: [pt(9, -2.6), pt(7.5, -2.6)], elbow: [pt(7.2, -10), pt(5.7, -10)], hind: [pt(3, 0), pt(1.5, 0)], hock: [pt(-10, -1.2), pt(-12, -1.2)], knee: [pt(2, -6), pt(0.5, -6)],
      tail: [pt(-15, -3), pt(-19, 1.5), pt(-4, 2.5), pt(13, 0.5)], ears: 0 },
    // Lying awake, a sphinx: haunches down, forelegs out along the floor,
    // head up and watching.
    lie: { H: pt(-12, -8.5), S: pt(9, -8), rH: 8.5, rS: 8, head: pt(19, -17), nod: 0,
      front: [pt(22, 0), pt(19, 0)], hind: [pt(-2, 0), pt(-4, 0)], hock: [pt(-15, -1.5), pt(-17, -1.5)],
      tail: [pt(-20, -7), pt(-30, -4), pt(-40, -3), pt(-47, -5)], ears: 0 },
    // Up and alert, the back slightly arched, the tail up.
    arch: { H: pt(-12, -21), S: pt(10, -21), rH: 9.2, rS: 8.6, head: pt(21, -26), nod: 0.1,
      front: [pt(13, 0), pt(10, 0)], hind: [pt(-11, 0), pt(-14, 0)], hock: [pt(-16, -6), pt(-19, -6)],
      tail: [pt(-19, -24), pt(-26, -33), pt(-25, -43), pt(-19, -49)], ears: 0.15 },
    stretch: { H: pt(-12, -22), S: pt(14, -8), rH: 8.5, rS: 7.5, head: pt(24, -11), nod: -0.2,
      front: [pt(31, 0), pt(28, 0)], hind: [pt(-11, 0), pt(-14, 0)], hock: [pt(-15, -7), pt(-18, -7)],
      tail: [pt(-19, -26), pt(-25, -37), pt(-21, -49), pt(-15, -53)], ears: 0.3 },
    // A leap: gathered, the push (hind legs driving long behind, front
    // paws tucked to the chest), stretched out in the air, landing front
    // paws first with the hind legs swinging under.
    gather: { H: pt(-12, -10), S: pt(8, -12), rH: 9, rS: 8, head: pt(18, -19), nod: -0.25,
      front: [pt(13, 0), pt(11, 0)], hind: [pt(-5, 0), pt(-7, 0)], hock: [pt(-14, -1.5), pt(-16, -1.5)],
      tail: [pt(-20, -11), pt(-30, -9), pt(-40, -9), pt(-47, -13)], ears: 0.3 },
    push: { H: pt(-10, -17), S: pt(9, -28), rH: 8.5, rS: 7.8, head: pt(17, -38), nod: -0.35,
      front: [pt(15, -20), pt(13, -19)], hind: [pt(-25, 0), pt(-27, 0)], hock: [pt(-21, -5), pt(-23, -5)],
      tail: [pt(-18, -18), pt(-28, -14), pt(-38, -13), pt(-46, -16)], ears: 0.45 },
    air: { H: pt(-15, -18), S: pt(14, -25), rH: 7.8, rS: 7.2, head: pt(25, -31), nod: -0.2,
      front: [pt(30, -25), pt(28, -22)], hind: [pt(-33, -13), pt(-35, -11)], hock: [pt(-27, -15), pt(-29, -13)],
      tail: [pt(-22, -19), pt(-34, -17), pt(-44, -18), pt(-53, -22)], ears: 0.6 },
    // Coming down: the forelegs reaching for the landing, the hind legs
    // swinging forward under the body, the tail up for balance.
    reach: { H: pt(-13, -21), S: pt(12, -16), rH: 8.2, rS: 7.6, head: pt(22, -20), nod: 0.2,
      front: [pt(29, -4), pt(26, -2)], hind: [pt(-16, -13), pt(-18, -11)], hock: [pt(-20, -18), pt(-22, -16)],
      tail: [pt(-21, -23), pt(-31, -28), pt(-39, -34), pt(-44, -41)], ears: 0.3 },
    // The run: a gallop, gathered (all four paws together under the body)
    // and extended (front reaching, hind driving back).
    gallopIn: { H: pt(-11, -16), S: pt(9, -17), rH: 8.5, rS: 8, head: pt(20, -23), nod: -0.05,
      front: [pt(1, -1), pt(3, -3)], hind: [pt(5, -3), pt(3, -1)], hock: [pt(-5, -7), pt(-7, -5)],
      tail: [pt(-20, -17), pt(-30, -18), pt(-39, -21), pt(-46, -26)], ears: 0.3 },
    gallopOut: { H: pt(-14, -18), S: pt(13, -18), rH: 8, rS: 7.6, head: pt(24, -23), nod: 0.05,
      front: [pt(27, -4), pt(25, -1)], hind: [pt(-30, -3), pt(-28, -1)], hock: [pt(-24, -8), pt(-22, -6)],
      tail: [pt(-21, -19), pt(-32, -19), pt(-42, -20), pt(-50, -23)], ears: 0.4 },
    land: { H: pt(-11, -19), S: pt(9, -12), rH: 8.8, rS: 8.5, head: pt(19, -16), nod: 0.1,
      front: [pt(16, 0), pt(13, 0)], hind: [pt(-3, -9), pt(-5, -8)], hock: [pt(-11, -12), pt(-13, -11)],
      tail: [pt(-19, -20), pt(-30, -26), pt(-37, -34), pt(-40, -42)], ears: 0.2 },
    // Climbing (the trunk is the floor here; `rot` tips it up): a bound,
    // reaching up with the front paws, then gathering the hind feet up.
    reachUp: { H: pt(-13, -13), S: pt(12, -14), rH: 8.5, rS: 8, head: pt(23, -19), nod: -0.2,
      front: [pt(27, -3), pt(30, -1)], hind: [pt(-3, -1), pt(-1, 0)], hock: [pt(-10, -4), pt(-8, -3)],
      tail: [pt(-20, -13), pt(-30, -10), pt(-38, -6), pt(-46, -6)], ears: 0.15 },
    pullUp: { H: pt(-14, -13), S: pt(9, -13), rH: 8.5, rS: 8, head: pt(20, -18), nod: -0.2,
      front: [pt(13, 0), pt(16, 0)], hind: [pt(-24, 0), pt(-22, -1)], hock: [pt(-19, -5), pt(-17, -6)],
      tail: [pt(-21, -12), pt(-31, -11), pt(-40, -8), pt(-48, -9)], ears: 0.15 },
  };
  // The walk: each paw steps in turn (hind, front, hind, front), lifted as
  // it swings forward; the shoulders and hips roll a little.
  function gait(pose, phase, stride, lift) {
    const off = { front: [0.25, 0.75], hind: [0.5, 0] }, p = { ...pose };
    for (const k of ["front", "hind"]) {
      p[k] = pose[k].map((q, i) => {
        const a = 2 * Math.PI * (phase + off[k][i]);
        return pt(q.x + stride * Math.sin(a), q.y - lift * Math.max(0, Math.cos(a)));
      });
    }
    p.hock = pose.hock.map((q, i) => pt(q.x + (p.hind[i].x - pose.hind[i].x), q.y + (p.hind[i].y - pose.hind[i].y)));
    p.H = pt(pose.H.x, pose.H.y + 0.8 * Math.sin(4 * Math.PI * phase));
    p.S = pt(pose.S.x, pose.S.y + 0.8 * Math.sin(4 * Math.PI * phase + 1));
    return p;
  }

  function catHead(ctx, c, nod, ears, eye, twitch, t, look = 0) {
    const lw = CAT_D.lw;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(nod);
    // Ears: triangles, pink inside; laid back by `ears`; the far one twitches.
    for (const [ex, far] of [[-4, true], [2, false]]) {
      ctx.save(); ctx.translate(ex, -5.5); ctx.rotate(-0.15 - ears * 0.9 + (far ? Math.sin(t * 40) * 0.5 * twitch : 0));
      ctx.beginPath(); ctx.moveTo(-3.5, 1); ctx.lineTo(0, -8); ctx.lineTo(3.5, 1); ctx.closePath();
      ctx.fillStyle = far ? CAT.far : CAT.fur; ctx.fill(); ctx.strokeStyle = CAT.line; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.6, 0); ctx.lineTo(0, -5); ctx.lineTo(1.6, 0); ctx.closePath(); ctx.fillStyle = CAT.pink; ctx.fill();
      ctx.restore();
    }
    // The skull, the muzzle forward and down, the cheek ruff; light on the crown.
    blob(ctx, [[pt(0, 0), 7.2], [pt(4.5, 2.5), 4.4], [pt(-2, 3), 5.6]], CAT.fur, CAT.line, lw);
    ctx.strokeStyle = CAT.light; ctx.lineWidth = lw * 2; ctx.beginPath(); ctx.arc(0, 0, 6.4, -2.6, -1.0); ctx.stroke();
    ctx.fillStyle = CAT.belly; ctx.beginPath(); ctx.ellipse(5.2, 3.6, 2.8, 2.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = CAT.pink; ctx.beginPath(); ctx.moveTo(7.6, 1.6); ctx.lineTo(9.4, 1.4); ctx.lineTo(8.6, 3.0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(220,226,232,0.7)"; ctx.lineWidth = 0.4;
    for (const dy of [-0.6, 0.8]) { ctx.beginPath(); ctx.moveTo(6.5, 3.4); ctx.lineTo(14, 2.6 + dy * 2.4); ctx.stroke(); }
    // The eye: an almond, green-gold, a slit pupil; closed, a curve; `eye`
    // between, the lid part way down (a slit, watching).
    const ex = 3.2, ey = -1.2;
    if (eye > 0.06) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 1.9, 0, 0, 7); ctx.clip();
      ctx.fillStyle = CAT.eye; ctx.fillRect(ex - 3, ey - 3, 6, 6);
      // Nearly shut, the slit is drawn a little wider than true, and its
      // lines thin, so a watching sliver of green-gold reads at any size.
      const open = eye < 0.5 ? 0.12 + eye * 1.4 : eye, lid = ey - 3 + 1.2 + 3.8 * (1 - open), thin = eye < 0.5 ? 0.35 : 0.7;
      ctx.fillStyle = "#111"; ctx.fillRect(ex - 0.35 + look, ey - 1.8, eye < 0.5 ? 0.6 : 0.9, 3.6);
      ctx.fillStyle = CAT.fur; ctx.fillRect(ex - 3, ey - 3, 6, lid - (ey - 3));
      ctx.restore();
      ctx.strokeStyle = "#1d2024"; ctx.lineWidth = thin + 0.2; ctx.beginPath(); ctx.moveTo(ex - 2.4, lid); ctx.quadraticCurveTo(ex, lid - 0.5, ex + 2.4, lid); ctx.stroke();
      ctx.lineWidth = thin; ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 1.9, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    } else {
      ctx.strokeStyle = "#1d2024"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(ex, ey - 1.2, 2.2, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.restore();
  }

  // The cat. Options: `pose` stand, walk, crouch, sit, stretch, leap (with
  // `u` 0..1 through it), climb (bounding up a trunk, `u` its phase, `rot`
  // tipping it up), curled (asleep); `u` the walk's phase; `eye` 0 shut to
  // 1 open; `twitch` an ear; `paw` 0..1 the near front paw raised to bat,
  // and `swipe` 0..1 it sweeping down; `flick` 0..1 the tail tip; `smug`
  // 0..1, curled, a settle and a sly half-smile; `look` the pupil's shift;
  // `nod` added to the head's turn. `to` and `k` blend toward another pose.
  function cat(ctx, x, y, t, { pose = "curled", facing = -1, eye = 0, twitch = 0, paw = 0, swipe = 0, u = 0, flick = 0, smug = 0, look = 0, rot = 0, to = null, k = 0, nod = 0 } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.rotate(rot);
    if (pose === "curled") { curledCat(ctx, t, eye, twitch, flick, smug, look); ctx.restore(); return; }
    const D = CAT_D;
    let P;
    if (pose === "walk") P = full(gait(CAT_POSES.stand, u, 6, 3), D);
    else if (pose === "climb") P = mix(full(CAT_POSES.reachUp, D), full(CAT_POSES.pullUp, D), (1 - Math.cos(2 * Math.PI * u)) / 2);
    else if (pose === "gallop") P = mix(full(CAT_POSES.gallopIn, D), full(CAT_POSES.gallopOut, D), 0.5 - 0.5 * Math.cos(2 * Math.PI * u));
    else if (pose === "leap") P = keyed([[0, CAT_POSES.gather], [0.12, CAT_POSES.gather], [0.3, CAT_POSES.push], [0.4, CAT_POSES.push], [0.55, CAT_POSES.air], [0.78, CAT_POSES.reach], [0.92, CAT_POSES.land], [1, CAT_POSES.land]], u, D);
    else P = full(CAT_POSES[pose] || CAT_POSES.stand, D);
    if (to && CAT_POSES[to]) P = mix(P, full(CAT_POSES[to], D), k);
    if (pose === "crouch" || to === "crouch") P = { ...P, H: pt(P.H.x, P.H.y + Math.sin(t * 18) * 0.8 * (to ? k : 1)) }; // the wiggle before a spring
    if (paw > 0 || swipe > 0) {
      // The near paw: up beside the head, held, then swept forward and down.
      const fr = add(P.S, D.fRoot), up = pt(P.S.x + 10, P.S.y - 12), down = pt(P.S.x + 16, P.S.y - 2);
      const raised = lerpP(lerpP(P.front[1], up, paw), down, swipe);
      const wrist = lerpP(raised, pt(raised.x - 2.5, raised.y + 1), 1);
      P = { ...P, front: [P.front[0], raised], wrist: [P.wrist[0], wrist], elbow: [P.elbow[0], M.reach(fr, wrist, D.arm[0], D.arm[1], 1).joint] };
    }
    let tl = P.tail;
    if (flick) tl = tl.map((q, i) => (i === 3 ? pt(q.x + 3 * flick, q.y - 9 * flick) : i === 2 ? pt(q.x + 1 * flick, q.y - 3 * flick) : q));
    const { near, body } = bodyAndLegs(ctx, P, D, CAT, tl);
    // A paler belly along the underside.
    ctx.fillStyle = CAT.belly; ctx.beginPath();
    const a = Math.atan2(P.S.y - P.H.y, P.S.x - P.H.x), bm = add(lerpP(P.H, P.S, 0.55), turn(pt(0, (P.rH + P.rS) * 0.38), a));
    ctx.ellipse(bm.x, bm.y, Math.hypot(P.S.x - P.H.x, P.S.y - P.H.y) / 2.8, 1.8, a, 0, 7); ctx.fill();
    near();
    if (pose === "climb") for (const q of P.front) { ctx.strokeStyle = "#e8e8e8"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(q.x + 1.6, q.y - 0.4); ctx.lineTo(q.x + 2.8, q.y + 1); ctx.stroke(); }
    // Tipped up a trunk, the head turns most of the way back upright, so
    // the ears stay up and the face looks up the trunk.
    catHead(ctx, P.head, P.nod + nod - rot * 0.7 - (rot ? 0.15 : 0), P.ears, eye || 1, twitch, t, look);
    void body;
    ctx.restore();
  }

  // Curled up asleep: a round body, the head tucked at the front, the tail
  // wrapped round the front paws. `smug` settles it lower and wider, with a
  // sly smile; `flick` lifts the tail tip; `eye` cracks one eye open. Asleep
  // or faking it, the tail's tip curls up and back down, slowly (a 5 s
  // round), a small movement that doesn't wake him.
  function curledCat(ctx, t, eye, twitch, flick, smug, look) {
    const sq = 1 + 0.1 * smug, breathe = Math.sin(t * 2.2) * 0.4, lw = CAT_D.lw;
    blob(ctx, [[pt(-6, -10 + 0.8 * smug), (11 + breathe) * sq], [pt(7, -8 + 0.6 * smug), 8.5 * sq], [pt(-14, -7), 7.5]], CAT.fur, CAT.line, lw);
    ctx.strokeStyle = CAT.light; ctx.lineWidth = lw * 2.2; ctx.beginPath(); ctx.arc(-6, -10 + 0.8 * smug, (11 + breathe) * sq - 1, -2.7, -0.9); ctx.stroke();
    ctx.fillStyle = CAT.belly; ctx.beginPath(); ctx.ellipse(2, -2.5, 12, 2.2, 0, 0, 7); ctx.fill();
    // The front paws tucked, then the tail round them, its tip lifting.
    ctx.fillStyle = CAT.fur; ctx.strokeStyle = CAT.line; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(15, -2.2, 3.6, 2.2, 0, 0, 7); ctx.fill(); ctx.stroke();
    const curl = 0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 5);
    tail(ctx, [pt(-18, -6), pt(-22 - 3 * curl, 2 + 2.5 * curl), pt(6 + 2 * flick, 3 + 1.5 * curl), pt(19 + 1 * flick + 5 * curl, -2 - 11 * flick - 5 * curl)], 4.2, CAT.fur, CAT.line, lw);
    catHead(ctx, pt(14, -11 + 1.2 * smug), 0.35 - 0.1 * eye, 0.15, eye, twitch, t, look);
    if (smug > 0.3) {
      // A sly little smile under the muzzle.
      ctx.save(); ctx.translate(14, -11 + 1.2 * smug); ctx.rotate(0.35); ctx.strokeStyle = "#1d2024"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(4.8, 5, 2, 0.2, Math.PI - 0.6); ctx.stroke(); ctx.restore();
    }
    if (eye <= 0.06 && smug < 0.3) { ctx.fillStyle = "#99a"; ctx.font = "8px sans-serif"; ctx.fillText("z", 20, -24 - (t * 6) % 9); }
  }

  // ---- The dog ----
  const DOG_D = { fRoot: pt(0, 8), hRoot: pt(2, 3), arm: [8.5, 19.5], pastern: pt(1.5, 6), thigh: [17, 15], deep: 1.05, tuck: 0.5,
    nape: pt(-6, -6), throat: pt(1, 8), lw: 0.65, paw: [6.4, 3.6],
    w: { arm: 9, elbow: 6.6, wrist: 4.2, foot: 3.8, thigh: 10.5, knee: 6.4, hock: 4.2, tail: 4.6 } };
  const DOG_POSES = {
    stand: { H: pt(-20, -40), S: pt(16, -41), rH: 11.5, rS: 13.5, head: pt(37, -61), nod: 0,
      front: [pt(20, 0), pt(16, 0)], hind: [pt(-20, 0), pt(-24, 0)], hock: [pt(-25, -10), pt(-29, -10)],
      tail: [pt(-30, -44), pt(-40, -42), pt(-45, -34), pt(-46, -25)], ears: 0 },
    // Sitting: the haunch a big round mass on the floor, the hock tucked
    // under it and the hind foot flat forward; the front legs straight down.
    sit: { H: pt(-10, -13), S: pt(13, -37), rH: 13, rS: 12, head: pt(24, -53), nod: 0.05,
      front: [pt(18, 0), pt(14.5, 0)], wrist: [pt(17, -6), pt(13.5, -6)], elbow: [pt(15.5, -19), pt(12, -19)], hind: [pt(6, 0), pt(3, 0)], hock: [pt(-8, -1.8), pt(-11, -1.8)], knee: [pt(7, -11), pt(4, -11)],
      tail: [pt(-21, -6), pt(-30, -2), pt(-39, -1), pt(-47, -3)], ears: 0 },
    // Lying: the forearms flat along the floor, the hind legs folded under.
    lie: { H: pt(-18, -12), S: pt(14, -14), rH: 12, rS: 12, head: pt(30, -31), nod: 0,
      front: [pt(40, 0), pt(37, 0)], wrist: [pt(34, -1.8), pt(31, -1.8)], elbow: [pt(14, -3.5), pt(11, -3.5)],
      hind: [pt(-2, 0), pt(-5, 0)], hock: [pt(-18, -1.8), pt(-21, -1.8)], knee: [pt(-2, -6), pt(-5, -6)],
      tail: [pt(-29, -6), pt(-38, -2), pt(-46, -1), pt(-54, -2)], ears: 0 },
    // The gallop (a bolt): gathered, all four feet together under him, and
    // stretched out flat, front legs reaching, hind legs driving back.
    gallopIn: { H: pt(-15, -38), S: pt(15, -39), rH: 11.5, rS: 13, head: pt(37, -50), nod: 0.15,
      front: [pt(2, -3), pt(6, 0)], hind: [pt(10, 0), pt(6, -3)], hock: [pt(-6, -13), pt(-10, -10)],
      tail: [pt(-25, -40), pt(-37, -42), pt(-48, -44), pt(-58, -47)], ears: 0 },
    gallopOut: { H: pt(-22, -40), S: pt(20, -40), rH: 11, rS: 12.5, head: pt(45, -48), nod: 0.25,
      front: [pt(50, -8), pt(46, -2)], hind: [pt(-52, -8), pt(-48, -2)], hock: [pt(-40, -16), pt(-36, -11)],
      tail: [pt(-32, -42), pt(-44, -44), pt(-55, -45), pt(-66, -47)], ears: 0 },
    sleep: { H: pt(-18, -11), S: pt(14, -12), rH: 12, rS: 12, head: pt(34, -12), nod: 0.25,
      front: [pt(40, 0), pt(37, 0)], wrist: [pt(34, -1.8), pt(31, -1.8)], elbow: [pt(14, -3.5), pt(11, -3.5)],
      hind: [pt(-2, 0), pt(-5, 0)], hock: [pt(-18, -1.8), pt(-21, -1.8)], knee: [pt(-2, -6), pt(-5, -6)],
      tail: [pt(-29, -6), pt(-38, -2), pt(-46, 1), pt(-54, -1)], ears: 0 },
  };

  // `eyes`, if given, is the direction (radians, in the head's frame) his
  // pupils look.
  function dogHead(ctx, c, nod, eyeShut, worried, hook, t, flying = 0, perk = 0, eyes = null) {
    const lw = DOG_D.lw;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(nod);
    // Skull and a long muzzle, a black nose, a brow when worried.
    blob(ctx, [[pt(0, 0), 9.5], [pt(10, 3.5), 5.5], [pt(14, 4.2), 4.6]], DOG.fur, DOG.line, lw);
    ctx.strokeStyle = DOG.light; ctx.lineWidth = lw * 2; ctx.beginPath(); ctx.arc(0, 0, 8.5, -2.5, -0.9); ctx.stroke();
    ctx.fillStyle = "#1c1c1c"; ctx.beginPath(); ctx.ellipse(18.2, 2.6, 2.6, 2.1, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = DOG.dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(17, 6.6); ctx.quadraticCurveTo(12, 8.6, 8, 6.4); ctx.stroke();
    if (eyeShut) { ctx.beginPath(); ctx.arc(3.5, -2.2, 2, 0.3, Math.PI - 0.3); ctx.stroke(); }
    else {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(3.6, -2.6, 2.4, 2.2, 0, 0, 7); ctx.fill();
      const px = eyes === null ? 4.4 : 3.6 + 0.9 * Math.cos(eyes), py = eyes === null ? -2.4 : -2.6 + 0.9 * Math.sin(eyes);
      ctx.fillStyle = "#2a1a0c"; ctx.beginPath(); ctx.arc(px, py, 1.6, 0, 7); ctx.fill();
    }
    if (worried) { ctx.strokeStyle = DOG.dark; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(1.5, -5 + 1.0 * worried); ctx.lineTo(5.5, -6.5 - 0.6 * worried); ctx.stroke(); } // inside the skull's outline
    // The floppy ear, hanging down the side of the head from behind the eye,
    // by its weight whichever way the head turns (so it never lies flat
    // back like a cap); worried, it swings back a little, still hanging.
    ctx.save(); ctx.translate(-3.6, -2.2); ctx.rotate(0.3 + 0.25 * worried - 0.85 * nod + 1.0 * flying - 0.45 * perk + Math.sin(t * (flying ? 30 : 3)) * (flying ? 0.12 : 0.04));
    // Pricked up (`perk`), the ear lifts at its root and hangs shorter.
    if (perk) ctx.scale(1, 1 - 0.22 * perk);
    ctx.fillStyle = DOG.ear; ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.quadraticCurveTo(-6.5, 8, -3, 14); ctx.quadraticCurveTo(3, 12.5, 2.5, 0.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = DOG.line; ctx.lineWidth = DOG_D.lw; ctx.stroke();
    // The ornament hooked on the ear's tip hangs straight down, however
    // the ear and head are turned.
    const tip = hook ? ctx.getTransform().transformPoint(new DOMPoint(-2.5, 13.5)) : null;
    ctx.restore();
    if (hook) {
      // The wire hook through the ear's tip, a short string, the cap, the ball.
      ctx.save(); const m = ctx.getTransform(), q = m.inverse().transformPoint(tip); ctx.translate(q.x, q.y); ctx.rotate(-nod);
      ctx.strokeStyle = "#c9b458"; ctx.lineWidth = 0.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0.8, -0.2, 0.9, Math.PI, 2.2 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -0.2); ctx.lineTo(0, 3.2); ctx.stroke();
      ctx.fillStyle = "#c9b458"; ctx.fillRect(-1.1, 3, 2.2, 1.3);
      // Big enough to read at a glance: it is the evidence.
      ctx.fillStyle = hook; ctx.beginPath(); ctx.arc(0, 8.6, 4.8, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(-1.6, 7.0, 1.3, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // The dog. Options: `pose` stand, trot or gallop (with `u` its phase; a
  // gallop flies the ears back), sit, lying
  // (head up by `up` 0..1, else resting on his paws), sleep; `look` a point
  // (same pixels) the head turns to, and with `gaze` the eyes too; `tilt` a head tilt (radians);
  // `wag` 0..1; `thump` 0..1, the tail beating on the floor; `worried` 0..1
  // knits the brow, drops the ears and tucks the tail; `hook`, a colour, an
  // ornament hanging from his ear; `perk` 0..1 pricks his ears up (alert);
  // `rise` 0..1 takes a sit up to standing; `stride` 0..1 scales a trot's
  // steps (0 is standing), so he can come to a stop; `shut` closes his
  // eyes (dozing off).
  function dog(ctx, x, ground, t, { pose = "lying", up = 0, look = null, gaze = false, wag = 0, worried = 0, hook = null, u = 0, tilt = 0, facing = 1, thump = 0, perk = 0, rise = 0, stride = 1, shut = false } = {}) {
    ctx.save(); ctx.translate(x, ground); ctx.scale(facing, 1);
    const D = DOG_D;
    let P;
    if (pose === "trot") {
      P = { ...DOG_POSES.stand };
      // A trot: diagonal pairs together, a little bounce.
      const off = { front: [0, 0.5], hind: [0.5, 0] };
      for (const k of ["front", "hind"]) P[k] = DOG_POSES.stand[k].map((q, i) => { const a = 2 * Math.PI * (u + off[k][i]); return pt(q.x + 9 * stride * Math.sin(a), q.y - 5 * stride * Math.max(0, Math.cos(a))); });
      P.hock = DOG_POSES.stand.hock.map((q, i) => pt(q.x + P.hind[i].x - DOG_POSES.stand.hind[i].x, q.y + P.hind[i].y - DOG_POSES.stand.hind[i].y));
      const b = 1.5 * stride * Math.abs(Math.sin(2 * Math.PI * u));
      P.H = pt(P.H.x, P.H.y - b); P.S = pt(P.S.x, P.S.y - b); P.head = pt(P.head.x, P.head.y - b);
      P = full(P, D);
    } else if (pose === "gallop") P = mix(full(DOG_POSES.gallopIn, D), full(DOG_POSES.gallopOut, D), 0.5 - 0.5 * Math.cos(2 * Math.PI * u));
    else if (pose === "lying") P = mix(full(DOG_POSES.sleep, D), full(DOG_POSES.lie, D), up);
    else if (pose === "sit" && rise > 0) P = mix(full(DOG_POSES.sit, D), full(DOG_POSES.stand, D), rise);
    else P = full(DOG_POSES[pose] || DOG_POSES.sit, D);
    // Awake and still, he breathes (the head rises and falls a little), his
    // head drifts, and now and then he blinks.
    const still = pose === "sit" || pose === "stand" || pose === "lying";
    if (still) P = { ...P, head: pt(P.head.x, P.head.y + 0.6 * Math.sin(t * 2.1)) };
    const blink = still && t % 3.7 < 0.13;
    // The tail: wagging; tucked down when worried, if it isn't on the floor.
    const free = pose === "stand" || pose === "trot" ? 1 : pose === "sit" ? rise : 0;
    // `thump`: lying, the tail lifts off the floor and drops back, a beat.
    const w = wag * Math.sin(t * 18), th = thump * 0.55 * Math.abs(Math.sin(t * 9)), tl = P.tail.map((q, i) => {
      const a = P.tail[0], dx = q.x - a.x, dy = q.y - a.y, ang = (w * 0.45 + th - worried * 0.55 * free) * (i / 3), c = Math.cos(ang), s = Math.sin(ang);
      return pt(a.x + dx * c - dy * s, a.y + dx * s + dy * c);
    });
    const { near } = bodyAndLegs(ctx, P, D, DOG, tl);
    // A pale chest.
    const a = Math.atan2(P.S.y - P.H.y, P.S.x - P.H.x), ch = add(P.S, turn(pt(P.rS * 0.55, P.rS * 0.2), a));
    ctx.fillStyle = DOG.chest; ctx.beginPath(); ctx.ellipse(ch.x, ch.y, P.rS * 0.42, P.rS * 0.62, a, 0, 7); ctx.fill();
    near();
    // The head turns toward `look`, and tilts.
    let nod = P.nod + tilt + (still ? 0.04 * Math.sin(t * 0.9) : 0), eyes = null;
    if (look && pose !== "sleep") {
      const toward = Math.atan2(look.y - (ground + P.head.y), (look.x - x) * facing - P.head.x);
      nod += M.clamp(toward, -0.9, 0.7) * 0.8;
      // `gaze`: his eyes go the rest of the way, toward what he looks at.
      if (gaze) eyes = toward - nod;
    }
    dogHead(ctx, P.head, nod, pose === "sleep" || blink || shut, worried, hook, t, pose === "gallop" ? 1 : 0, perk, eyes);
    ctx.restore();
    if (pose === "sleep") { ctx.fillStyle = "#99a"; ctx.font = "10px sans-serif"; ctx.fillText("z", x + 20 * facing, ground - 30 - (t * 6) % 10); }
  }

  return { cat, dog, CAT_POSES, DOG_POSES };
})();

export { Pets }; // v3
