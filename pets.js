// The pets: a dark grey short-haired cat and a brown dog, drawn flat
// (indoors.js puts them in the world), in centimetres: (x, y) is the
// ground under the animal's middle, y up the screen negative, facing right
// unless `facing` is -1.
//
// Each animal is a skeleton: hips and shoulders (the body is the blob
// round them, so it squashes and stretches as they move), a head, and four
// legs found from their roots and paws (two bones in front; three behind,
// so the hind legs fold like a Z at the knee and hock), and a tail. A pose
// is a set of those numbers; poses blend (`mix`), so one turns into the
// next. Each part is outlined in a lighter rim so the dark cat reads
// against a dark room.
"use strict";

const Pets = (() => {
  const M = Motion;
  const CAT = { fur: "#4b5058", far: "#3b3f46", belly: "#5f656e", rim: "#9aa3ad", pink: "#e9a3ad", eye: "#c9d85a" };
  const DOG = { fur: "#c79a5b", far: "#a87d44", rim: "#e9cf9b", ear: "#7d5528", dark: "#5a3d1a" };
  const pt = (x, y) => ({ x, y });
  const lerpP = (a, b, u) => pt(M.lerp(a.x, b.x, u), M.lerp(a.y, b.y, u));

  // Blend two poses (numbers, points, and lists of points) by u.
  function mix(a, b, u) {
    const out = {};
    for (const k of Object.keys(a)) {
      const va = a[k], vb = b[k] === undefined ? va : b[k];
      if (typeof va === "number") out[k] = M.lerp(va, vb, u);
      else if (Array.isArray(va)) out[k] = va.map((p, i) => lerpP(p, vb[i], u));
      else if (va && typeof va === "object") out[k] = lerpP(va, vb, u);
      else out[k] = u < 0.5 ? va : vb;
    }
    return out;
  }
  // A pose from a list of [u, pose] keys, blended at u.
  function keyed(keys, u) {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], M.smooth((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return keys[keys.length - 1][1];
  }

  // A convex blob round some circles, filled and rimmed.
  function blob(ctx, circles, fill, rim) {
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
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 1.3; ctx.stroke(); }
  }
  // A limb: a thick polyline, its rim first, then the fur.
  function limb(ctx, pts, w, fill, rim) {
    const path = () => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = w + 2.6; path(); ctx.stroke(); }
    ctx.strokeStyle = fill; ctx.lineWidth = w; path(); ctx.stroke();
  }
  // A tail: a cubic curve that tapers to the tip.
  function tail(ctx, [p0, c1, c2, p3], w0, fill, rim) {
    const at = (s) => pt((1 - s) ** 3 * p0.x + 3 * s * (1 - s) ** 2 * c1.x + 3 * s * s * (1 - s) * c2.x + s ** 3 * p3.x, (1 - s) ** 3 * p0.y + 3 * s * (1 - s) ** 2 * c1.y + 3 * s * s * (1 - s) * c2.y + s ** 3 * p3.y);
    const pts = Array.from({ length: 13 }, (_, i) => at(i / 12));
    ctx.lineCap = "round";
    for (const pass of [rim, fill]) {
      if (!pass) continue;
      ctx.strokeStyle = pass;
      for (let i = 0; i < 12; i++) {
        ctx.lineWidth = M.lerp(w0, w0 * 0.45, i / 12) + (pass === rim ? 2.4 : 0);
        ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
      }
    }
  }
  // A leg: two bones from the root to the paw (elbow back), or three
  // behind (knee forward, hock back, then the foot).
  const frontLeg = (root, paw, l1, l2) => [root, M.reach(root, paw, l1, l2, 1).joint, paw];
  const hindLeg = (root, hock, paw, l1, l2) => [root, M.reach(root, hock, l1, l2, -1).joint, hock, paw];

  // ---- The cat ----
  // A pose: hips H and shoulders S (radii rH, rS), the head and its turn
  // (`nod`, radians, chin down positive), paws [far, near] front and hind,
  // the hind hocks, the tail's four points, the ears' lie (0 up, 1 flat back).
  const CAT_POSES = {
    stand: { H: pt(-13, -20), S: pt(11, -21), rH: 9.5, rS: 8.5, head: pt(21, -29), nod: 0,
      front: [pt(13, 0), pt(10, 0)], hind: [pt(-12, 0), pt(-15, 0)], hock: [pt(-17, -6), pt(-20, -6)],
      tail: [pt(-20, -22), pt(-30, -24), pt(-34, -38), pt(-28, -46)], ears: 0 },
    crouch: { H: pt(-13, -13), S: pt(9, -10), rH: 9.5, rS: 8.5, head: pt(19, -14), nod: -0.1,
      front: [pt(13, 0), pt(11, 0)], hind: [pt(-9, 0), pt(-11, 0)], hock: [pt(-17, -2), pt(-19, -2)],
      tail: [pt(-20, -14), pt(-30, -12), pt(-40, -10), pt(-48, -12)], ears: 0.2 },
    sit: { H: pt(-7, -10), S: pt(5, -25), rH: 10.5, rS: 7.5, head: pt(9, -35), nod: 0,
      front: [pt(9, 0), pt(6, 0)], hind: [pt(3, 0), pt(0, 0)], hock: [pt(-9, -1), pt(-12, -1)],
      tail: [pt(-15, -4), pt(-22, 1), pt(-2, 2), pt(12, -1)], ears: 0 },
    stretch: { H: pt(-12, -23), S: pt(14, -8), rH: 9, rS: 7.5, head: pt(24, -11), nod: -0.2,
      front: [pt(31, 0), pt(28, 0)], hind: [pt(-11, 0), pt(-14, 0)], hock: [pt(-15, -7), pt(-18, -7)],
      tail: [pt(-19, -27), pt(-25, -38), pt(-21, -50), pt(-15, -54)], ears: 0.3 },
    // A leap: pushing off (hind legs long), stretched out in the air
    // (thinner), landing (squashed, front legs first, hind tucked).
    push: { H: pt(-12, -19), S: pt(11, -27), rH: 9, rS: 8, head: pt(20, -36), nod: -0.2,
      front: [pt(20, -17), pt(17, -18)], hind: [pt(-28, 0), pt(-30, 0)], hock: [pt(-24, -6), pt(-26, -6)],
      tail: [pt(-19, -20), pt(-30, -19), pt(-40, -20), pt(-48, -24)], ears: 0.4 },
    air: { H: pt(-16, -20), S: pt(15, -22), rH: 8, rS: 7.2, head: pt(25, -26), nod: -0.1,
      front: [pt(36, -19), pt(34, -21)], hind: [pt(-35, -15), pt(-37, -13)], hock: [pt(-29, -16), pt(-31, -14)],
      tail: [pt(-23, -21), pt(-36, -20), pt(-46, -22), pt(-56, -26)], ears: 0.6 },
    land: { H: pt(-11, -16), S: pt(9, -13), rH: 10, rS: 9.5, head: pt(18, -17), nod: 0.1,
      front: [pt(16, 0), pt(13, 0)], hind: [pt(-4, -6), pt(-6, -5)], hock: [pt(-12, -10), pt(-14, -9)],
      tail: [pt(-19, -16), pt(-30, -22), pt(-38, -30), pt(-42, -38)], ears: 0.2 },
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
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(nod);
    // Ears: triangles, pink inside; laid back by `ears`; the far one twitches.
    for (const [ex, far] of [[-4, true], [2, false]]) {
      ctx.save(); ctx.translate(ex, -5.5); ctx.rotate(-0.15 - ears * 0.9 + (far ? Math.sin(t * 40) * 0.5 * twitch : 0));
      ctx.beginPath(); ctx.moveTo(-3.5, 1); ctx.lineTo(0, -8); ctx.lineTo(3.5, 1); ctx.closePath();
      ctx.fillStyle = far ? CAT.far : CAT.fur; ctx.fill(); ctx.strokeStyle = CAT.rim; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.6, 0); ctx.lineTo(0, -5); ctx.lineTo(1.6, 0); ctx.closePath(); ctx.fillStyle = CAT.pink; ctx.fill();
      ctx.restore();
    }
    // The skull, the muzzle forward and down, the cheek ruff.
    blob(ctx, [[pt(0, 0), 7.2], [pt(4.5, 2.5), 4.4], [pt(-2, 3), 5.6]], CAT.fur, CAT.rim);
    ctx.fillStyle = CAT.belly; ctx.beginPath(); ctx.ellipse(5.2, 3.6, 2.8, 2.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = CAT.pink; ctx.beginPath(); ctx.moveTo(7.6, 1.6); ctx.lineTo(9.4, 1.4); ctx.lineTo(8.6, 3.0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(220,226,232,0.7)"; ctx.lineWidth = 0.5;
    for (const dy of [-0.6, 0.8]) { ctx.beginPath(); ctx.moveTo(6.5, 3.4); ctx.lineTo(14, 2.6 + dy * 2.4); ctx.stroke(); }
    // The eye: an almond, green-gold, a slit pupil; closed, a curve; `eye`
    // between, the lid part way down (a cracked eye, watching).
    const ex = 3.2, ey = -1.2;
    if (eye > 0.08) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 1.9, 0, 0, 7); ctx.clip();
      ctx.fillStyle = CAT.eye; ctx.fillRect(ex - 3, ey - 3, 6, 6);
      ctx.fillStyle = "#111"; ctx.fillRect(ex - 0.4 + look, ey - 1.8, 0.9, 3.6);
      ctx.fillStyle = CAT.fur; ctx.fillRect(ex - 3, ey - 3, 6, 4.2 * (1 - eye));
      ctx.restore();
      ctx.strokeStyle = "#1d2024"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 1.9, 0, 0, 7); ctx.stroke();
    } else {
      ctx.strokeStyle = "#1d2024"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(ex, ey - 1.2, 2.2, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.restore();
  }

  // The cat. Options: `pose` stand, walk, crouch, sit, stretch, leap (with
  // `u` 0..1 through it), climb (a walk up a trunk, `rot` tipping it up),
  // curled (asleep); `u` the walk's phase; `eye` 0 shut to 1 open; `twitch`
  // an ear; `paw` 0..1 a front paw raised to bat; `flick` 0..1 the tail
  // tip; `smug` 0..1, curled, a settle and a sly half-smile; `look` the
  // pupil's shift.
  // `to` and `k` blend toward another pose (stand, crouch, sit, stretch).
  function cat(ctx, x, y, t, { pose = "curled", facing = -1, eye = 0, twitch = 0, paw = 0, u = 0, flick = 0, smug = 0, look = 0, rot = 0, to = null, k = 0 } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.rotate(rot);
    if (pose === "curled") { curledCat(ctx, t, eye, twitch, flick, smug, look); ctx.restore(); return; }
    let P;
    if (pose === "walk" || pose === "climb") P = gait(CAT_POSES.stand, u, pose === "climb" ? 4 : 6, 3);
    else if (pose === "leap") P = keyed([[0, CAT_POSES.crouch], [0.2, CAT_POSES.push], [0.35, CAT_POSES.air], [0.75, CAT_POSES.air], [0.9, CAT_POSES.land], [1, CAT_POSES.land]], u);
    else P = CAT_POSES[pose] || CAT_POSES.stand;
    if (to && CAT_POSES[to]) P = mix(P, CAT_POSES[to], k);
    if (pose === "crouch") P = { ...P, H: pt(P.H.x, P.H.y + Math.sin(t * 18) * 0.8) }; // the wiggle before a spring
    if (paw > 0) {
      const raised = pt(M.lerp(P.front[1].x, P.S.x + 12, paw), M.lerp(P.front[1].y, P.S.y - 8, paw));
      P = { ...P, front: [P.front[0], raised] };
    }
    if (flick) P = { ...P, tail: P.tail.map((q, i) => (i === 3 ? pt(q.x + 4 * flick, q.y - 5 * flick) : q)) };
    const fRoot = pt(P.S.x + 1, P.S.y + 3), hRoot = pt(P.H.x + 1, P.H.y + 2);
    const legs = (i, color, rim) => {
      limb(ctx, hindLeg(hRoot, P.hock[i], P.hind[i], 10, 11), 4.4, color, rim);
      limb(ctx, frontLeg(fRoot, P.front[i], 10, 11.5), 4.0, color, rim);
      // Claws out on the climb: little hooks at the front paw.
      if (pose === "climb") { ctx.strokeStyle = "#e8e8e8"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(P.front[i].x + 1, P.front[i].y); ctx.lineTo(P.front[i].x + 3, P.front[i].y + 1.5); ctx.stroke(); }
    };
    legs(0, CAT.far, CAT.rim);
    tail(ctx, P.tail, 4.2, CAT.fur, CAT.rim);
    // Body, then neck to head.
    blob(ctx, [[P.H, P.rH], [P.S, P.rS], [pt((P.H.x + P.S.x) / 2, (P.H.y + P.S.y) / 2 + 1.5), (P.rH + P.rS) / 2 - 0.6]], CAT.fur, CAT.rim);
    ctx.fillStyle = CAT.belly; ctx.beginPath(); ctx.ellipse((P.H.x + P.S.x) / 2, (P.H.y + P.S.y) / 2 + (P.rH + P.rS) / 2 - 3.5, Math.abs(P.S.x - P.H.x) / 2.6, 2.2, Math.atan2(P.S.y - P.H.y, P.S.x - P.H.x), 0, 7); ctx.fill();
    legs(1, CAT.fur, CAT.rim);
    limb(ctx, [P.S, lerpP(P.S, P.head, 0.75)], 9, CAT.fur, null);
    catHead(ctx, P.head, P.nod, P.ears, pose === "sit" || pose === "stand" || pose === "walk" ? eye || 1 : 1, twitch, t, look);
    ctx.restore();
  }

  // Curled up asleep: a round body, the head tucked at the front, the tail
  // wrapped round the front paws. `smug` settles it lower and wider, with a
  // sly smile; `flick` the tail tip; `eye` cracks one eye open.
  function curledCat(ctx, t, eye, twitch, flick, smug, look) {
    const sq = 1 + 0.1 * smug, breathe = Math.sin(t * 2.2) * 0.4;
    blob(ctx, [[pt(-6, -10 + 0.8 * smug), (11 + breathe) * sq], [pt(7, -8 + 0.6 * smug), 8.5 * sq], [pt(-14, -7), 7.5]], CAT.fur, CAT.rim);
    ctx.fillStyle = CAT.belly; ctx.beginPath(); ctx.ellipse(2, -2.5, 12, 2.2, 0, 0, 7); ctx.fill();
    // The front paws tucked, then the tail round them, its tip flicking.
    ctx.fillStyle = CAT.fur; ctx.strokeStyle = CAT.rim; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(15, -2.2, 3.6, 2.2, 0, 0, 7); ctx.fill(); ctx.stroke();
    tail(ctx, [pt(-18, -6), pt(-22, 2), pt(6, 3), pt(19 + 3 * flick, -2 - 6 * flick)], 4.4, CAT.fur, CAT.rim);
    catHead(ctx, pt(14, -11 + 1.2 * smug), 0.35 - 0.1 * eye, 0.15, eye, twitch, t, look);
    if (smug > 0.3) {
      // A sly little smile under the muzzle.
      ctx.save(); ctx.translate(14, -11 + 1.2 * smug); ctx.rotate(0.35); ctx.strokeStyle = "#1d2024"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(4.8, 5, 2, 0.2, Math.PI - 0.6); ctx.stroke(); ctx.restore();
    }
    if (eye <= 0.08) { ctx.fillStyle = "#99a"; ctx.font = "8px sans-serif"; ctx.fillText("z", 20, -24 - (t * 6) % 9); }
  }

  // ---- The dog ----
  const DOG_POSES = {
    stand: { H: pt(-20, -38), S: pt(18, -40), rH: 12, rS: 13, head: pt(32, -55), nod: 0,
      front: [pt(22, 0), pt(18, 0)], hind: [pt(-18, 0), pt(-22, 0)], hock: [pt(-26, -11), pt(-30, -11)],
      tail: [pt(-30, -44), pt(-40, -50), pt(-46, -58), pt(-48, -66)], ears: 0 },
    sit: { H: pt(-12, -15), S: pt(8, -37), rH: 13, rS: 11.5, head: pt(15, -54), nod: 0,
      front: [pt(15, 0), pt(11, 0)], hind: [pt(-3, 0), pt(-7, 0)], hock: [pt(-13, -2), pt(-17, -2)],
      tail: [pt(-24, -6), pt(-34, -3), pt(-42, -2), pt(-50, -3)], ears: 0 },
    lie: { H: pt(-18, -12), S: pt(14, -14), rH: 12, rS: 12, head: pt(29, -29), nod: 0,
      front: [pt(42, 0), pt(38, 0)], hind: [pt(2, 0), pt(-2, 0)], hock: [pt(-10, -2), pt(-14, -2)],
      tail: [pt(-28, -6), pt(-38, -2), pt(-46, -1), pt(-54, -2)], ears: 0 },
    sleep: { H: pt(-18, -11), S: pt(14, -12), rH: 12, rS: 12, head: pt(33, -12), nod: 0.25,
      front: [pt(42, 0), pt(38, 0)], hind: [pt(2, 0), pt(-2, 0)], hock: [pt(-10, -2), pt(-14, -2)],
      tail: [pt(-28, -6), pt(-38, -2), pt(-46, 1), pt(-54, -1)], ears: 0 },
  };

  function dogHead(ctx, c, nod, eyeShut, worried, hook, t) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(nod);
    // Skull and a long muzzle, a black nose, a brow when worried.
    blob(ctx, [[pt(0, 0), 9.5], [pt(10, 3.5), 5.5], [pt(14, 4.2), 4.6]], DOG.fur, DOG.rim);
    ctx.fillStyle = "#1c1c1c"; ctx.beginPath(); ctx.ellipse(18.2, 2.6, 2.6, 2.1, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = DOG.dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(17, 6.6); ctx.quadraticCurveTo(12, 8.6, 8, 6.4); ctx.stroke();
    if (eyeShut) { ctx.beginPath(); ctx.arc(3.5, -2.2, 2, 0.3, Math.PI - 0.3); ctx.stroke(); }
    else {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(3.6, -2.6, 2.4, 2.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a1a0c"; ctx.beginPath(); ctx.arc(4.4, -2.4, 1.6, 0, 7); ctx.fill();
    }
    if (worried) { ctx.strokeStyle = DOG.dark; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(1, -6 + 1.5 * worried); ctx.lineTo(7, -7.5 - 1.5 * worried); ctx.stroke(); }
    // The floppy ear, hanging from the back of the skull; it swings back when worried.
    ctx.save(); ctx.translate(-3, -6); ctx.rotate(0.25 + 0.5 * worried + Math.sin(t * 3) * 0.04);
    ctx.fillStyle = DOG.ear; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-7, 9, -3, 15); ctx.quadraticCurveTo(3, 13, 4, 1); ctx.closePath(); ctx.fill();
    if (hook) {
      ctx.strokeStyle = "#c9b458"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2, 14); ctx.lineTo(-2, 18); ctx.stroke();
      ctx.fillStyle = hook; ctx.beginPath(); ctx.arc(-2, 22, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(-3.2, 20.8, 1.1, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // The dog. Options: `pose` stand, trot (with `u` its phase), sit, lying
  // (head up by `up` 0..1, else resting on his paws), sleep; `look` a point
  // (same pixels) the head turns to; `tilt` a head tilt (radians);
  // `wag` 0..1; `worried` 0..1 knits the brow, drops the ears and the tail;
  // `hook`, a colour, an ornament hanging from his ear.
  function dog(ctx, x, ground, t, { pose = "lying", up = 0, look = null, wag = 0, worried = 0, hook = null, u = 0, tilt = 0, facing = 1 } = {}) {
    ctx.save(); ctx.translate(x, ground); ctx.scale(facing, 1);
    let P;
    if (pose === "trot") {
      P = { ...DOG_POSES.stand };
      // A trot: diagonal pairs together, a little bounce.
      const off = { front: [0, 0.5], hind: [0.5, 0] };
      for (const k of ["front", "hind"]) P[k] = DOG_POSES.stand[k].map((q, i) => { const a = 2 * Math.PI * (u + off[k][i]); return pt(q.x + 9 * Math.sin(a), q.y - 5 * Math.max(0, Math.cos(a))); });
      P.hock = DOG_POSES.stand.hock.map((q, i) => pt(q.x + P.hind[i].x - DOG_POSES.stand.hind[i].x, q.y + P.hind[i].y - DOG_POSES.stand.hind[i].y));
      const b = 1.5 * Math.abs(Math.sin(2 * Math.PI * u));
      P.H = pt(P.H.x, P.H.y - b); P.S = pt(P.S.x, P.S.y - b); P.head = pt(P.head.x, P.head.y - b);
    } else if (pose === "lying") P = mix(DOG_POSES.sleep, DOG_POSES.lie, up);
    else P = DOG_POSES[pose] || DOG_POSES.sit;
    // The tail: wagging, or tucked when worried.
    const w = wag * Math.sin(t * 18), tl = P.tail.map((q, i) => {
      const a = P.tail[0], dx = q.x - a.x, dy = q.y - a.y, ang = (w * 0.5 + worried * 0.9) * (i / 3), c = Math.cos(ang), s = Math.sin(ang);
      return pt(a.x + dx * c - dy * s, a.y + dx * s + dy * c);
    });
    const fRoot = pt(P.S.x + 2, P.S.y + 5), hRoot = pt(P.H.x + 2, P.H.y + 4);
    const legs = (i, color, rim) => {
      limb(ctx, hindLeg(hRoot, P.hock[i], P.hind[i], 16, 15), 7, color, rim);
      limb(ctx, frontLeg(fRoot, P.front[i], 16, 19), 6.5, color, rim);
    };
    legs(0, DOG.far, DOG.rim);
    tail(ctx, tl, 5, DOG.fur, DOG.rim);
    blob(ctx, [[P.H, P.rH], [P.S, P.rS], [pt((P.H.x + P.S.x) / 2, (P.H.y + P.S.y) / 2 + 2), (P.rH + P.rS) / 2 - 1]], DOG.fur, DOG.rim);
    // A pale chest.
    ctx.fillStyle = "#e2c28c"; ctx.beginPath(); ctx.ellipse(P.S.x + P.rS * 0.45, P.S.y + 2, P.rS * 0.5, P.rS * 0.7, 0, 0, 7); ctx.fill();
    legs(1, DOG.fur, DOG.rim);
    // A thick neck up to the head; the head turns toward `look`, and tilts.
    limb(ctx, [P.S, lerpP(P.S, P.head, 0.8)], 14, DOG.fur, null);
    let nod = P.nod + tilt;
    if (look && pose !== "sleep") nod += M.clamp(Math.atan2(look.y - (ground + P.head.y), (look.x - x) * facing - P.head.x), -0.9, 0.7) * 0.8;
    dogHead(ctx, P.head, nod, pose === "sleep", worried, hook, t);
    ctx.restore();
    if (pose === "sleep") { ctx.fillStyle = "#99a"; ctx.font = "10px sans-serif"; ctx.fillText("z", x + 20 * facing, ground - 30 - (t * 6) % 10); }
  }

  return { cat, dog, CAT_POSES, DOG_POSES };
})();
