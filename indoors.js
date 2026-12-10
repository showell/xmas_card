// Indoors: from the tree coming in through the arch to the fake nap, in
// the house's rooms (world.js, World.INSIDE). `Indoors.at(t)` works out
// where everyone is at second `t` from the move times in CARD.indoors;
// `Indoors.draw` paints it: a world shot, or a split screen (a shot with
// `panes`).
//
// Everyone stands on the floor plan. An actor is a point on the floor
// (x, z), the way he faces, and his pixel x (`X0`, which grows with how far
// he has walked, so his feet stay planted). He's drawn flat, as in scene 1,
// in the upright plane through his point along the way he faces
// (World.stageTransform); a world point he reaches for is put into that
// plane's pixels by `toPx`, and back by `toWorld`.
"use strict";

const Indoors = (() => {
  const G = GROUND, M = Motion;
  const S = World.INSIDE.treeSpot; // the stand, in the living room's corner
  const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len2 = (v) => Math.hypot(v[0], v[1]);
  const norm2 = (v) => { const n = len2(v) || 1; return [v[0] / n, v[1] / n]; };
  const lerp2 = (a, b, u) => [M.lerp(a[0], b[0], u), M.lerp(a[1], b[1], u)];
  const add2 = (a, v, k = 1) => [a[0] + v[0] * k, a[1] + v[1] * k];
  const S2 = [S[0], S[2]];

  const actor = (p, dir, walked = 0) => ({ p, dir: norm2(dir), X0: 1000 + walked * 100 });
  const toPx = (a, W) => ({ x: a.X0 + ((W[0] - a.p[0]) * a.dir[0] + (W[2] - a.p[1]) * a.dir[1]) * 100, y: G - W[1] * 100 });
  const toWorld = (a, q) => [a.p[0] + (a.dir[0] * (q.x - a.X0)) / 100, (G - q.y) / 100, a.p[1] + (a.dir[1] * (q.x - a.X0)) / 100];
  const lineOf = (a) => ({ at: (px, py) => [a.p[0] + (a.dir[0] * (px - a.X0)) / 100, (G - py) / 100, a.p[1] + (a.dir[1] * (px - a.X0)) / 100], dir: [a.dir[0], 0, a.dir[1]] });
  const newPose = (t, X0, more = {}) => ({ x: X0, facing: 1, turn: 1, hip: 52, lean: 0, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }], hands: [null, null], tilt: 0, steam: 0, mood: "calm", time: t, ...more });
  const stepFeet = (pose, stride = 24, lift = 6) => { const w = M.walkFeet(pose.x, stride, lift, 1); pose.feet = w.feet; pose.hip += w.bob; pose.armSwing = Math.sin((pose.x / stride) * Math.PI); };

  // A walk from A to B between seconds t0 and t1, facing `face` (the way he
  // goes, unless given: walking backward, he faces back). He narrows
  // through a change of facing at the start (`turnFrom`).
  function walk(t, t0, t1, A, B, { face = null, ease = M.smooth, stride = 26, lift = 7, turnFrom = null } = {}) {
    const u = ease(M.progress(t, t0, t1)), d = norm2(sub2(B, A)), L = len2(sub2(B, A));
    const f = face ? norm2(face) : d, along = d[0] * f[0] + d[1] * f[1];
    const a = actor(lerp2(A, B, u), f, along * L * u);
    const pose = newPose(t, a.X0);
    if (t > t0 && t < t1 && L > 0.02) stepFeet(pose, stride, lift);
    if (turnFrom) {
      const k = M.clamp((t - t0) / 0.25, 0, 1);
      if (k < 1) { pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k))); if (k < 0.5) a.dir = norm2(turnFrom); }
    }
    return { a, pose };
  }
  const stand = (t, p, face, more = {}) => { const a = actor(p, face); return { a, pose: newPose(t, a.X0, more) }; };
  // Hands reaching for world points (far hand, near hand).
  const handsTo = (he, A, B) => { he.pose.hands = [toPx(he.a, A), toPx(he.a, B || A)]; };
  const hipsHands = (pose) => { pose.hands = [{ local: true, x: -6, y: -pose.hip - 2 }, { local: true, x: -6, y: -pose.hip - 2 }]; };

  // The tree, standing: the axis tipped `lean` radians toward `dir`.
  const upAxis = (lean, dir) => [Math.sin(lean) * dir[0], Math.cos(lean), Math.sin(lean) * dir[1]];
  // Ornaments: where on the tree (f up the axis, an angle round it) and colour.
  const A0 = Math.atan2(0.8, -0.6); // round toward the decorating camera
  const ORN = [
    { f: 0.18, ang: A0 - 0.7, c: "#c0392b" }, { f: 0.62, ang: A0 + 0.3, c: "#f2c230" }, { f: 0.22, ang: A0 + 0.6, c: "#2e6da4" },
    { f: 0.45, ang: A0 - 0.2, c: "#8e44ad" }, { f: 0.68, ang: A0 - 0.5, c: "#3c8d4a" }, { f: 0.38, ang: A0 + 0.1, c: "#e67e22" },
    { f: 0.3, ang: A0 + 1.0, c: "#c0392b" }, { f: 0.52, ang: A0 + 0.75, c: "#2e6da4" }, { f: 0.28, ang: A0 - 1.1, c: "#f2c230" },
  ];
  const basis = (ax) => {
    let p1 = [ax[1] * 1 - ax[2] * 0, ax[2] * 0 - ax[0] * 1, 0]; // ax x (0,0,1)
    const n1 = Math.hypot(...p1); p1 = n1 < 1e-3 ? [1, 0, 0] : p1.map((v) => v / n1);
    const p2 = [ax[1] * p1[2] - ax[2] * p1[1], ax[2] * p1[0] - ax[0] * p1[2], ax[0] * p1[1] - ax[1] * p1[0]];
    return [p1, p2];
  };
  // A point on the tree's surface: `out` 1 at the branch tips.
  function onTree(tree, f, ang, out = 0.9) {
    const [p1, p2] = basis(tree.axis), r = (Tree.halfWidth(f) / 100) * 1.35 * out, h = f * Tree.length / 100;
    const c = [tree.base[0] + tree.axis[0] * h, tree.base[1] + tree.axis[1] * h, tree.base[2] + tree.axis[2] * h];
    return { c, q: [0, 1, 2].map((k) => c[k] + (p1[k] * Math.cos(ang) + p2[k] * Math.sin(ang)) * r), r };
  }
  // Where he stands to hang ornament i, `gap` metres out from its branch tip.
  function standFor(tree, i, gap) {
    const o = onTree(tree, ORN[i].f, ORN[i].ang, 1), out = norm2([o.q[0] - o.c[0], o.q[2] - o.c[2]]);
    return { p: add2([o.c[0], o.c[2]], out, o.r + gap), face: [-out[0], -out[1]] };
  }

  const BOX = [17.0, 21.5]; // the ornament box, on the floor
  const DOG_RUG = [16.1, 23.2], DOG_SCOOT = [15.3, 22.4], DOG_SIT = [16.5, 22.2];
  const CHAIR = [14.25, 24.2]; // the cat's armchair, the seat 0.45 up
  const L = norm2(sub2(DOG_RUG, S2)); // the way the tree first leans: at the dog

  // Where everything is at second t.
  function at(t) {
    const K = CARD.indoors, p = (a, b) => M.progress(t, a, b);
    const s = { t, story: t, say: [], flying: [], books: 0, box: { p: BOX, y: 0 } };
    s.cat = { kind: "cat", p: CHAIR, y: 0.45, dir: [1, 0], bias: 0.3, opts: { pose: "curled" } };
    s.dog = { kind: "dog", p: DOG_RUG, y: 0, dir: norm2(sub2(DOG_RUG, S2)), opts: { pose: "lying" } };
    // The drag in: from the arch to the corner, the bundle trailing.
    const A = [14.6, 18.6], B = [18.65, 24.45], d = norm2(sub2(B, A)), perp = [d[1], -d[0]];
    const lying = add2(B, d, -0.35); // where its base ends up
    const mid = add2(lying, d, -0.95), Q = add2(mid, perp, 0.55);
    let he, tree;
    if (t < K.dragEnd) {
      he = walk(t, K.start, K.dragEnd, A, B, { stride: 30, lift: 8 });
      he.pose.lean = 0.2; he.pose.hands = [{ local: true, x: -30, y: -40 }, { local: true, x: -24, y: -36 }]; he.pose.armSwing = 0;
      he.whistle = true;
      const b = add2(he.a.p, d, -0.35);
      tree = { base: [b[0], 0.42, b[1]], axis: [-d[0] * 0.99, -0.12, -d[1] * 0.99], net: 1, open: 1 };
    } else if (t < K.stand) {
      const open = t < K.spring ? Tree.wrapped : Scene1.spring(t - K.spring), y = (G - Scene1.lyingY(open)) / 100;
      tree = { base: [lying[0], y, lying[1]], axis: [-d[0], -0.05, -d[1]], net: t < K.spring ? 1 : 0, open: t < K.spring ? 1 : open };
      if (t < K.snip - 0.15) {
        he = walk(t, K.dragEnd, K.snip - 0.15, B, Q, { face: [-perp[0], -perp[1]], turnFrom: d });
      } else if (t < K.spring) {
        he = stand(t, Q, [-perp[0], -perp[1]]);
        const u = M.smooth(p(K.snip - 0.15, K.snip));
        he.pose.hip = M.lerp(52, 38, u); he.pose.lean = 0.4 * u;
        const m = [mid[0], 0.25, mid[1]]; handsTo(he, m, [m[0] + 0.05, 0.3, m[2]]);
        if (t > K.snip) s.say.push({ text: "snip!", w: [mid[0], 0.9, mid[1]] });
      } else {
        // It springs open, indoors this time: he hops clear, smug.
        const hop = p(K.spring, K.spring + 0.4);
        he = stand(t, add2(Q, perp, 0.45 * M.easeOut(hop)), [-perp[0], -perp[1]]);
        he.pose.hip = 52 + Math.sin(hop * Math.PI) * 10; he.pose.lean = M.lerp(-0.3, 0, hop);
        he.pose.feet = he.pose.feet.map((f) => ({ dx: f.dx, lift: Math.sin(hop * Math.PI) * 6 }));
        if (t > K.thumb) {
          const w = M.smooth(p(K.thumb, K.thumb + 0.25));
          he.pose.smile = true; he.pose.hands[1] = { local: true, x: M.lerp(-6, -34, w), y: M.lerp(-30, -he.pose.hip - 46, w) }; he.pose.thumb = w > 0.6;
        }
      }
      s.cat.opts.twitch = p(K.spring + 0.1, K.spring + 0.2) * (1 - p(K.spring + 0.6, K.spring + 0.8));
      const up = M.smooth(p(K.spring + 0.2, K.spring + 0.6));
      s.dog.opts = { pose: "lying", up, wag: up };
    } else {
      ({ he, tree } = standing(t, K, s, { lying, d, perp, Q }));
    }
    s.he = he; s.tree = tree;
    return s;
  }

  // From standing the tree up to the box after decorating.
  function standing(t, K, s, { lying, d, perp, Q }) {
    const p = (a, b) => M.progress(t, a, b);
    // How the tree leans: at the dog, pushed back, at him again; the book
    // puts it right, then it leans the other way; the second book holds.
    let lean = 0;
    if (t >= K.lean1) lean = 0.36 * M.smooth(p(K.lean1, K.push));
    if (t >= K.push) lean = 0.36 * (1 - M.smooth(p(K.push, K.letGo2)));
    if (t >= K.lean2) lean = 0.36 * M.easeIn(p(K.lean2, K.glare));
    if (t >= K.wedge) lean = 0.36 * (1 - M.smooth(p(K.wedge + 0.1, K.wedge + 0.4)));
    if (t >= K.lean3) lean = -0.26 * M.easeIn(p(K.lean3, K.facepalm));
    if (t >= K.book2) lean = -0.26 * (1 - M.smooth(p(K.book2 + 0.3, K.book2 + 0.55)));
    s.books = t >= K.book2 + 0.4 ? 2 : t >= K.wedge + 0.25 ? 1 : 0;
    const theta = (Math.PI / 2) * M.smooth(p(K.raise, K.upright));
    const k = M.smooth(p(K.raise, K.upright));
    const baseXZ = lerp2(lying, S2, k), by = M.lerp(0.58, 0.3, k);
    let axis = theta < Math.PI / 2 - 1e-3 ? [-d[0] * Math.cos(theta), Math.sin(theta), -d[1] * Math.cos(theta)] : upAxis(lean, L);
    const tree = { base: [baseXZ[0], by, baseXZ[1]], axis, net: 0, open: 1, orns: [] };
    if (t >= K.upright) tree.axis = upAxis(lean, L);
    // The dog scoots off his rug when it leans at him.
    const scoot = M.smooth(p(K.lean1 + 0.3, K.lean1 + 1.0));
    s.dog.p = lerp2(DOG_RUG, DOG_SCOOT, scoot);
    s.dog.opts = { pose: "lying", up: 1, worried: t > K.lean1 && t < K.decorate ? 1 : 0 };
    let he;
    const T0 = add2(lying, d, -2.2), F0 = add2(S2, d, -1.0);
    if (t < K.raise) {
      he = walk(t, K.stand, K.raise, add2(Q, perp, 0.45), T0, { face: d, turnFrom: [-perp[0], -perp[1]] });
    } else if (t < K.upright) {
      // Hand over hand: he walks in under it as it rises, hands on it above him.
      const h = M.clamp((1.3 - by) / Math.max(Math.tan(theta), 1e-3), 0.55, 2.2);
      const a = actor(add2(baseXZ, d, -h), d, 2.2 - h);
      he = { a, pose: newPose(t, a.X0, { mood: "strain", lean: 0.15 }) };
      stepFeet(he.pose, 20, 5);
      const sAt = Math.min(1.9, h / Math.max(Math.cos(theta), 0.05));
      const hp = (s) => [tree.base[0] + tree.axis[0] * s, tree.base[1] + tree.axis[1] * s, tree.base[2] + tree.axis[2] * s];
      handsTo(he, hp(sAt + 0.1), hp(sAt));
      tree.depthBehind = true;
    } else if (t < K.letGo) {
      // Kneeling to tighten the stand's screws.
      he = stand(t, add2(S2, d, -0.55), d, { hip: 30, lean: 0.5, mood: "strain" });
      he.pose.feet = [{ dx: -20, lift: 0 }, { dx: 12, lift: 0 }];
      const tr = Math.sin(t * 40) * 0.02;
      handsTo(he, [S[0] + tr, 0.32, S[2]], [S[0], 0.28 + tr, S[2]]);
      tree.depthBehind = true;
    } else if (t < K.lean1) {
      he = walk(t, K.letGo, K.lean1, add2(S2, d, -0.55), F0, { face: d });
      he.pose.hip = M.lerp(30, 52, M.smooth(p(K.letGo, K.letGo + 0.3))); he.pose.smile = true;
    } else if (t < K.push) {
      he = stand(t, F0, d, { mood: "puzzled" });
      const u = M.smooth(p(K.lean1 + 0.2, K.lean1 + 0.4));
      he.pose.hands = [{ local: true, x: 10, y: -50 - 70 * u }, { local: true, x: 16, y: -50 - 70 * u }];
    } else if (t < K.letGo2) {
      he = walk(t, K.push, K.push + 0.25, F0, add2(S2, d, -0.7), { face: d });
      he.pose.mood = "strain"; he.pose.lean = 0.3;
      const tp = [S[0] + tree.axis[0] * 0.9, 0.3 + tree.axis[1] * 0.9, S[2] + tree.axis[2] * 0.9];
      handsTo(he, tp, [tp[0], tp[1] - 0.15, tp[2]]);
    } else if (t < K.lean2) {
      he = walk(t, K.letGo2, K.lean2, add2(S2, d, -0.7), F0, { face: d });
    } else if (t < K.books) {
      he = stand(t, F0, d, { mood: t < K.glare ? "puzzled" : "cross", steam: t < K.glare ? 0 : 0.8 });
      if (t > K.glare) hipsHands(he.pose);
      else he.pose.headTilt = -0.2;
    } else {
      he = booksAndAfter(t, K, s, tree, { d, F0 });
    }
    return { he, tree };
  }

  function booksAndAfter(t, K, s, tree, { d, F0 }) {
    const p = (a, b) => M.progress(t, a, b);
    const SHELF = [19.15, 18.25], KNEEL = add2(S2, L, 0.75), BACK = add2(S2, L, 1.4);
    const holdBooks = (he, n) => { he.items = (he.items || []).concat([{ kind: "books", n }]); };
    let he;
    if (t < K.shelf) {
      he = walk(t, K.books, K.shelf - 0.2, F0, SHELF, { turnFrom: d });
      if (t > K.shelf - 0.2) { he = stand(t, SHELF, [1, 0]); he.pose.turn = Math.max(0.45, p(K.shelf - 0.2, K.shelf)); }
    } else if (t < K.back) {
      he = stand(t, SHELF, [1, 0]);
      const u = Math.sin(Math.PI * p(K.shelf, K.back));
      he.pose.hands = [null, toPx(he.a, [M.lerp(19.3, 19.62, u), 1.0, 18.25])];
      if (t > K.shelf + 0.3) holdBooks(he, 2);
    } else if (t < K.wedge) {
      he = walk(t, K.back, K.wedge, SHELF, KNEEL, { turnFrom: [1, 0] });
      he.pose.hands = [{ local: true, x: 20, y: -70 }, { local: true, x: 24, y: -66 }]; he.pose.armSwing = 0; holdBooks(he, 2);
      // Facing the stand for the last steps.
      if (t > K.wedge - 0.2) he.a.dir = norm2([-L[0], -L[1]]);
    } else if (t < K.admire) {
      he = stand(t, KNEEL, [-L[0], -L[1]], { hip: 30, lean: 0.55 });
      he.pose.feet = [{ dx: -20, lift: 0 }, { dx: 12, lift: 0 }];
      const foot = [S[0] + L[0] * 0.22, 0.06, S[2] + L[1] * 0.22];
      handsTo(he, foot, [foot[0], 0.1, foot[2]]);
      holdBooks(he, t < K.wedge + 0.25 ? 2 : 1);
    } else if (t < K.lean3) {
      he = walk(t, K.admire, K.admire + 0.5, KNEEL, BACK, { face: [-L[0], -L[1]] });
      he.pose.hip = M.lerp(30, 52, M.smooth(p(K.admire, K.admire + 0.3))); he.pose.smile = true;
      if (t > K.admire + 0.4) hipsHands(he.pose);
      holdBooks(he, 1);
    } else if (t < K.facepalm) {
      he = stand(t, BACK, [-L[0], -L[1]], { mood: "puzzled" });
      he.pose.headTilt = -0.25 * p(K.lean3, K.facepalm); hipsHands(he.pose); holdBooks(he, 1);
    } else if (t < K.book2) {
      he = stand(t, BACK, [-L[0], -L[1]], { mood: "glum" });
      const u = M.smooth(p(K.facepalm, K.facepalm + 0.35));
      he.pose.hands = [null, { local: true, x: M.lerp(6, 18, u), y: -he.pose.hip + M.lerp(8, -57, u) }];
      he.pose.headTilt = 0.6 * u; he.pose.palm = u > 0.5; he.pose.droop = u;
    } else if (t < K.tiptoe) {
      he = walk(t, K.book2, K.book2 + 0.25, BACK, KNEEL, { face: [-L[0], -L[1]] });
      const u = M.smooth(p(K.book2 + 0.2, K.book2 + 0.35));
      he.pose.hip = M.lerp(52, 30, u); he.pose.lean = 0.6 * u;
      const foot = [S[0] - L[0] * 0.1, 0.06, S[2] - L[1] * 0.1];
      if (t > K.book2 + 0.2) handsTo(he, foot, [foot[0], 0.1, foot[2]]);
      if (t < K.book2 + 0.4) holdBooks(he, 1);
      // It holds: hands lifting off, slowly, ready to catch it.
      if (t > K.holds) { const h = p(K.holds, K.tiptoe); he.pose.hands = [{ local: true, x: 30, y: -40 - 20 * h }, { local: true, x: 34, y: -36 - 20 * h }]; he.pose.mood = "puzzled"; }
    } else if (t < K.decorate) {
      // Away on tiptoe, facing it, arms out, not trusting it.
      he = walk(t, K.tiptoe, K.decorate, KNEEL, add2(S2, L, 2.1), { face: [-L[0], -L[1]], stride: 14, lift: 4, ease: (u) => u });
      he.pose.hip = M.lerp(30, 56, M.smooth(p(K.tiptoe, K.tiptoe + 0.3))) + (t > K.tiptoe + 0.3 ? he.pose.hip - 52 : 0);
      he.pose.hands = [{ local: true, x: 22, y: -he.pose.hip - 14 }, { local: true, x: 26, y: -he.pose.hip - 10 }]; he.pose.armSwing = 0;
      he.pose.mood = "puzzled";
    } else {
      he = decorating(t, K, s, tree);
    }
    return he;
  }

  // Decorating, the magnetic gag, arm's length, the one on his back.
  function decorating(t, K, s, tree) {
    const p = (a, b) => M.progress(t, a, b);
    const NEAR = [17.4, 21.85]; // by the box
    // The dog comes over and sits by the box, watching.
    const sit = M.smooth(p(K.decorate, K.decorate + 1.0));
    s.dog = { kind: "dog", p: lerp2(DOG_SCOOT, DOG_SIT, sit), y: 0, dir: norm2(sub2(S2, DOG_SIT)), opts: { pose: sit < 0.5 ? "lying" : "sitting", up: 1, wag: 0.4 } };
    // Each ornament: hung (on the tree from `on`), flying, stuck on him, in hand.
    const hang = {}; // i -> second it goes on the tree
    K.hang.forEach((h, k) => { hang[k] = h + 0.95; });
    hang[5] = K.leap - 0.05;
    const rehang = { 0: K.armHang[0] + 0.55, 2: K.armHang[1] + 0.55, 3: K.armHang[2] + 0.55, 6: K.armHang[3] + 0.55, 7: K.armHang[4] + 0.55, 8: K.armHang[5] + 0.55 };
    const stuck = [0, 2, 3], spots = ["chest", "belly", "head"];
    let he, holding = null, lookAt = null;
    const cycle = (i, h0, gap, dur, style) => {
      // From the box (or the last spot) to ornament i's spot, a reach, hung.
      const st = standFor(tree, i, gap), o = onTree(tree, ORN[i].f, ORN[i].ang, 0.95);
      const from = style === "arm" ? null : NEAR;
      let w;
      if (from && t < h0 + 0.3 * dur / 1.2) {
        w = stand(t, NEAR, sub2(BOX, NEAR), { hip: 40, lean: 0.6 });
        w.pose.hands = [null, toPx(w.a, [BOX[0], 0.15, BOX[1]])];
      } else if (t < h0 + 0.7 * dur / 1.2) {
        w = walk(t, h0 + (from ? 0.3 : 0) * dur / 1.2, h0 + 0.7 * dur / 1.2, from || st.p, st.p, { face: st.face });
        holding = { i, hand: true };
      } else {
        w = stand(t, st.p, st.face);
        const u = M.smooth(p(h0 + 0.7 * dur / 1.2, h0 + 0.95 * dur / 1.2));
        if (style === "arm") { w.pose.lean = -0.22; w.pose.feet = [{ dx: -16, lift: 14 * u }, { dx: 6, lift: 0 }]; }
        else if (ORN[i].f < 0.3) { w.pose.hip = M.lerp(52, 34, u); w.pose.lean = 0.35 * u; }
        else if (ORN[i].f > 0.55) { w.pose.hip = 52 + 6 * u; w.pose.feet = w.pose.feet.map((f) => ({ dx: f.dx, lift: 3 * u })); }
        else if (style === "close") { w.pose.lean = 0.6 * u; }
        w.pose.hands = [null, toPx(w.a, o.q)];
        if (t < h0 + 0.95 * dur / 1.2) holding = { i, hand: true };
      }
      lookAt = holding ? null : o.q;
      return w;
    };
    if (t < K.hang[0]) {
      he = walk(t, K.decorate, K.hang[0], add2(S2, L, 2.1), NEAR, { face: sub2(BOX, NEAR) });
    } else if (t < K.magnetic) {
      const k = Math.min(4, Math.floor((t - K.hang[0]) / 1.2));
      he = cycle(k, K.hang[k], 0.45, 1.2, "plain");
    } else if (t < K.leap) {
      he = cycle(5, K.magnetic, 0.3, 0.6 * 1.2 / 0.95, "close");
    } else if (t < K.arms) {
      // Clink, clink, clink: three leap off the tree and stick to him. He
      // looks down at them, peels them off, and gets it.
      const st = standFor(tree, 5, 0.3);
      he = stand(t, st.p, st.face, { lean: 0.6 * (1 - M.smooth(p(K.leap + 0.2, K.leap + 0.5))), mood: "puzzled" });
      if (t > K.leap + 0.35) he.pose.headTilt = 0.45;
      if (t > K.peel) {
        const k = Math.min(2, Math.floor((t - K.peel) / 0.33)), v = ((t - K.peel) % 0.33) / 0.33;
        const sp = Robot.spot(he.pose, G, spots[k]);
        he.pose.hands = [null, { x: M.lerp(sp.x, sp.x + 30, Math.max(0, v - 0.5) * 2), y: sp.y }];
      }
      if (t > K.getsIt) { he.pose.bang = t < K.getsIt + 0.5; he.pose.mood = "aha"; he.pose.headTilt = 0; }
    } else if (t < K.admire2) {
      const order = [0, 2, 3, 6, 7, 8], k = Math.min(5, Math.floor((t - K.armHang[0]) / 0.7));
      if (t < K.armHang[0]) { he = stand(t, standFor(tree, 5, 0.3).p, standFor(tree, 5, 0.3).face); }
      else {
        const i = order[k], prev = k ? standFor(tree, order[k - 1], 1.05).p : standFor(tree, 5, 0.3).p;
        const st = standFor(tree, i, 1.05);
        if (t < K.armHang[k] + 0.3) he = walk(t, K.armHang[k], K.armHang[k] + 0.3, prev, st.p, { face: st.face });
        else he = cycle(i, K.armHang[k] - 0.36, 1.05, 1.0, "arm");
        holding = t < K.armHang[k] + 0.55 ? { i, hand: true } : null;
      }
      if (holding === null) lookAt = null;
    } else if (t < K.turnAway) {
      he = walk(t, K.admire2, K.admire2 + 0.5, standFor(tree, 8, 1.05).p, add2(S2, L, 2.3), { face: [-L[0], -L[1]] });
      he.pose.smile = true; if (t > K.admire2 + 0.4) hipsHands(he.pose);
    } else if (t < K.call) {
      // He turns away for the box; one ornament leaps onto his back.
      const ADM = add2(S2, L, 2.3), BOXSPOT = [17.0, 21.95];
      if (t < K.onBack + 0.3) {
        he = stand(t, ADM, [0, -1]);
        const k = M.clamp((t - K.turnAway) / 0.3, 0, 1);
        if (k < 1) { he.pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k))); if (k < 0.5) he.a.dir = norm2([-L[0], -L[1]]); }
        he.pose.smile = true;
      } else if (t < K.call - 0.5) {
        he = walk(t, K.onBack + 0.3, K.call - 0.5, ADM, BOXSPOT);
      } else {
        he = stand(t, BOXSPOT, sub2(BOX, BOXSPOT), { hip: M.lerp(52, 40, M.smooth(p(K.call - 0.5, K.call - 0.2))), lean: 0.5 * M.smooth(p(K.call - 0.5, K.call - 0.2)) });
        he.pose.hands = [toPx(he.a, [BOX[0] - 0.1, 0.15, BOX[1]]), toPx(he.a, [BOX[0] + 0.1, 0.15, BOX[1]])];
      }
    } else he = stand(t, [17.0, 21.95], [0, -1]);
    // The ornaments, each where it is.
    he.items = [];
    for (let i = 0; i < ORN.length; i++) {
      const firstOn = hang[i], again = rehang[i], k = stuck.indexOf(i);
      const leapAt = k >= 0 ? K.leap + 0.1 * k : null, peelAt = k >= 0 ? K.peel + 0.33 * k + 0.16 : null;
      const onT = (firstOn != null && t >= firstOn && (leapAt == null || t < leapAt)) || (again != null && t >= again && (i !== 7 || t < K.onBack));
      if (onT) { tree.orns.push(i); continue; }
      if (leapAt != null && t >= leapAt && t < peelAt) {
        const f = M.clamp((t - leapAt) / 0.25, 0, 1);
        if (f < 1) s.flying.push({ i, from: onTree(tree, ORN[i].f, ORN[i].ang, 0.95).q, spot: spots[k], f });
        else he.items.push({ kind: "orn", c: ORN[i].c, spot: spots[k] });
        if (f > 0.9 && t < leapAt + 0.5) s.say.push({ text: "clink!", w: [he.a.p[0], 1.5 + 0.15 * k, he.a.p[1]] });
        continue;
      }
      if (i === 7 && t >= K.onBack) {
        const f = M.clamp((t - K.onBack) / 0.3, 0, 1);
        if (f < 1) s.flying.push({ i, from: onTree(tree, ORN[i].f, ORN[i].ang, 0.95).q, spot: "back", f });
        else he.items.push({ kind: "orn", c: ORN[i].c, spot: "back" });
        if (f > 0.9 && t < K.onBack + 0.8) s.say.push({ text: "clink", w: [he.a.p[0], 1.1, he.a.p[1]] });
        continue;
      }
      if (holding && holding.i === i) he.items.push({ kind: "orn", c: ORN[i].c, hand: 1 });
    }
    // The dog's head follows the ornament in his hand (or the last hung).
    if (holding) s.dogLook = toWorld(he.a, Robot.handAt(he.pose, G, 1));
    else if (lookAt) s.dogLook = lookAt;
    if (t >= K.peel && t < K.arms) he.items.push({ kind: "orn", c: "#c0392b", hand: 0 });
    return he;
  }

  // ---- Drawing ----

  // An ornament: a shiny ball and its cap, `r` pixels.
  function ball(ctx, x, y, r, c) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = "#c9b458"; ctx.fillRect(x - r * 0.3, y - r * 1.2, r * 0.6, r * 0.35);
  }

  function robotPrim(prims, cam, he, s) {
    const a = he.a, pose = he.pose, Tr = World.stageTransform(cam, lineOf(a), a.X0, true);
    if (!Tr) return;
    const at = [a.p[0], 0.6, a.p[1]];
    prims.push({ d: cam.depth(at), at, draw: (ctx) => {
      ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f);
      Scene1.shadow(ctx, pose.x, 30);
      Robot.draw(ctx, pose, G);
      for (const it of he.items || []) {
        if (it.kind === "orn") {
          const q = it.spot ? Robot.spot(pose, G, it.spot) : Robot.handAt(pose, G, it.hand);
          ball(ctx, q.x, q.y + (it.hand != null ? 8 : 0), 7, it.c);
        } else if (it.kind === "books") {
          const q = Robot.handAt(pose, G, 1);
          for (let k = 0; k < it.n; k++) { ctx.fillStyle = ["#2e6da4", "#3c8d4a"][k]; ctx.fillRect(q.x - 14, q.y - 4 - k * 7, 28, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(q.x - 14, q.y - 4 - k * 7, 28, 7); }
        }
      }
      if (he.whistle) Scene1.notes(ctx, s.t, pose);
      ctx.restore();
    } });
  }

  function petPrim(prims, cam, pet, s) {
    const a = actor(pet.p, pet.kind === "dog" && pet.opts.pose === "lying" ? [-pet.dir[0], -pet.dir[1]] : pet.dir);
    const Tr = World.stageTransform(cam, lineOf(a), a.X0, true);
    if (!Tr) return;
    const at = [pet.p[0], pet.y + 0.2, pet.p[1]];
    const opts = { ...pet.opts };
    if (pet.kind === "dog" && s.dogLook && opts.pose === "sitting") opts.look = toPx(a, s.dogLook);
    prims.push({ d: cam.depth(at) - (pet.bias || 0), at, draw: (ctx) => {
      ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f);
      if (pet.kind === "cat") Pets.cat(ctx, a.X0, G - pet.y * 100, s.t, { facing: 1, ...opts });
      else Pets.dog(ctx, a.X0, G - pet.y * 100, s.t, { rug: false, ...opts });
      ctx.restore();
    } });
  }

  function treePrim(prims, cam, s) {
    const T = s.tree, tip = [0, 1, 2].map((k) => T.base[k] + T.axis[k] * Tree.length / 100);
    const list = [];
    const heAt = [s.he.a.p[0], 0.6, s.he.a.p[1]];
    World.treeFigures(list, cam, T.base, tip, { door: false, net: T.net, open: T.open, depth: T.depthBehind ? cam.depth(heAt) + 0.05 : null });
    const main = list[list.length - 1];
    const balls = (T.orns || []).map((i) => onTree(T, ORN[i].f, ORN[i].ang, 0.92)).map((o, k) => ({ ...o, color: ORN[T.orns[k]].c }))
      .filter((o) => (o.q[0] - o.c[0]) * (cam.C[0] - o.q[0]) + (o.q[1] - o.c[1]) * (cam.C[1] - o.q[1]) + (o.q[2] - o.c[2]) * (cam.C[2] - o.q[2]) > 0);
    prims.push({ d: main.d, at: [T.base[0], 0.8, T.base[2]], draw: (ctx) => {
      for (const part of list) part.draw(ctx);
      for (const o of balls) { const q = cam.project(o.q); if (q) ball(ctx, q.x, q.y, Math.max(2.5, (cam.F * 0.06) / cam.view(o.q)[2]), o.color); }
    } });
    // The stand, and the books under its feet.
    const parts = [World.box("stand", S[0] - 0.22, S[0] + 0.22, S[2] - 0.22, S[2] + 0.22, 0.02 + 0.04 * Math.min(1, s.books), 0.3, "#b03a2e", { top: "#2f7a3a" })];
    if (s.books >= 1) parts.push(World.box("book", S[0] + L[0] * 0.25 - 0.14, S[0] + L[0] * 0.25 + 0.14, S[2] + L[1] * 0.25 - 0.1, S[2] + L[1] * 0.25 + 0.1, 0, 0.05, "#2e6da4"));
    if (s.books >= 2) parts.push(World.box("book", S[0] - L[0] * 0.25 - 0.14, S[0] - L[0] * 0.25 + 0.14, S[2] - L[1] * 0.25 - 0.1, S[2] - L[1] * 0.25 + 0.1, 0, 0.05, "#3c8d4a"));
    prims.push({ ...World.thing(cam, parts), at: [S[0], 0.2, S[2]] });
  }

  function boxPrim(prims, cam, s) {
    const b = s.box, x = b.p[0], z = b.p[1], y = b.y;
    const parts = [World.box("ornament box", x - 0.22, x + 0.22, z - 0.16, z + 0.16, y, y + 0.16, "#c8a26a", { top: "#e2c48e" })];
    prims.push({ ...World.thing(cam, parts), at: [x, y + 0.1, z] });
  }

  function figures(prims, cam, s) {
    robotPrim(prims, cam, s.he, s);
    treePrim(prims, cam, s);
    petPrim(prims, cam, s.cat, s);
    petPrim(prims, cam, s.dog, s);
    if (s.box) boxPrim(prims, cam, s);
    for (const f of s.flying) {
      const to = toWorld(s.he.a, Robot.spot(s.he.pose, G, f.spot)), e = M.easeIn(f.f);
      const w = [0, 1, 2].map((k) => M.lerp(f.from[k], to[k], e) + (k === 1 ? 0.25 * Math.sin(Math.PI * f.f) : 0));
      prims.push({ d: cam.depth(w) - 0.2, at: w, draw: (ctx) => { const q = cam.project(w); if (q) ball(ctx, q.x, q.y, Math.max(3, (cam.F * 0.06) / cam.view(w)[2]), ORN[f.i].c); } });
    }
  }

  function paint(ctx, s, shot, W, H) {
    const cam = World.render(ctx, s, shot, W, H, (prims, c) => figures(prims, c, s));
    ctx.textAlign = "center";
    for (const say of s.say) {
      const q = cam.project(say.w); if (!q) continue;
      ctx.font = say.big ? "bold 34px sans-serif" : "bold italic 22px sans-serif";
      ctx.fillStyle = say.big ? "#c0392b" : "#333"; ctx.fillText(say.text, q.x, q.y);
    }
    ctx.textAlign = "left";
  }

  return {
    at,
    draw(ctx, s, W, H) {
      const shot = Scene1.shotAt(s.story);
      if (Scene1.showMap) {
        const T = s.tree, tip = [0, 1, 2].map((k) => T.base[k] + T.axis[k] * Tree.length / 100);
        return World.drawMap(ctx, s, W, H, CARD.shots, shot, { robot: [s.he.a.p[0], 0, s.he.a.p[1]], base: T.base, tip });
      }
      paint(ctx, s, Scene1.eased(shot, s.story), W, H);
    },
  };
})();
