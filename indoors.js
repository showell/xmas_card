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
    { f: 0.3, ang: A0 + 1.0, c: "#c0392b" }, { f: 0.25, ang: A0 + 0.35, c: "#e0559a" }, { f: 0.28, ang: A0 - 1.1, c: "#f2c230" },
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
  // Where he stands when, backing away from the tree, his heel knocks the
  // box; and where the ornament that jumps out of it comes to rest, by the
  // dog's paws, and its colour.
  const BUMP = [17.22, 21.81], STRAY_C = "#e0b020";
  // The knocked-out ornament: out of the box in an arc, then rolling to rest.
  function strayAt(t, K) {
    if (t < K.bump) return null;
    const e = t - K.bump, REST = add2(DOG_RUG, norm2(sub2(S2, DOG_RUG)), 0.52), mid = lerp2(BOX, REST, 0.3);
    if (e < 0.35) { const u = e / 0.35, q = lerp2(BOX, mid, u); return [q[0], M.lerp(0.2, 0.06, u) + 0.3 * Math.sin(Math.PI * u), q[1]]; }
    const q = lerp2(mid, REST, M.easeOut(M.clamp((e - 0.35) / 0.9, 0, 1)));
    return [q[0], 0.06, q[1]];
  }
  const DOG_RUG = [16.1, 23.2], DOG_SCOOT = [15.3, 22.4], DOG_SIT = [16.5, 22.2];
  const DOG_WATCH = [16.9, 23.7]; // where he sits while the cat is at the tree
  const CHAIR = [14.25, 24.2]; // the cat's armchair, the seat 0.45 up
  const L = norm2(sub2(DOG_RUG, S2)); // the way the tree first leans: at the dog
  // The sleeping dog's head (on his rug, facing the corner), and where he
  // stops on the way in to scratch it.
  const DOG_HEAD = (() => { const f = norm2(sub2(S2, DOG_RUG)); return [DOG_RUG[0] + f[0] * 0.34, 0.13, DOG_RUG[1] + f[1] * 0.34]; })();
  const PAST_DOG = [DOG_HEAD[0] + 0.38, DOG_HEAD[2] - 0.08];

  // Where everything is at second t.
  function at(t) {
    const K = CARD.indoors, p = (a, b) => M.progress(t, a, b);
    const s = { t, story: t, say: [], flying: [], books: 0, box: { p: BOX, y: 0 } };
    s.cat = { kind: "cat", p: CHAIR, y: 0.45, dir: [1, 0], bias: 0.3, opts: { pose: "curled" } };
    s.dog = { kind: "dog", p: DOG_RUG, y: 0, dir: norm2(sub2(S2, DOG_RUG)), opts: { pose: "sleep" } };
    // The drag in: from the arch to the corner, the bundle trailing.
    const A = [14.6, 18.6], B = [18.65, 24.45], d = norm2(sub2(B, A)), perp = [d[1], -d[0]];
    const lying = add2(B, d, -0.35); // where its base ends up
    const mid = add2(lying, d, -0.95), Q = add2(mid, perp, 0.55);
    let he, tree;
    if (t >= K.call) {
      afterCall(t, K, s);
      const w = strayAt(t, K);
      if (w) s.falls.push({ w, c: STRAY_C });
      return s;
    }
    if (t < K.dragEnd) {
      // Backing in, facing the trunk, pulling it by the trunk; a stop on the
      // way past the sleeping dog for a fond scratch on his head.
      const [s0, s1] = K.scratch, d1 = norm2(sub2(PAST_DOG, A)), d2 = norm2(sub2(B, PAST_DOG));
      const pulling = (w) => { w.pose.lean = 0.25; w.pose.hands = [{ local: true, x: 30, y: -42 }, { local: true, x: 34, y: -38 }]; w.pose.armSwing = 0; };
      let dt = d1;
      if (t < s0) { he = walk(t, K.start, s0, A, PAST_DOG, { face: [-d1[0], -d1[1]], stride: 24, lift: 6 }); pulling(he); }
      else if (t < s1) {
        // He turns to the dog, bends, and scratches his head.
        const toDog = norm2(sub2([DOG_HEAD[0], DOG_HEAD[2]], PAST_DOG)), k = M.clamp((t - s0) / 0.25, 0, 1), back = M.clamp((s1 - t) / 0.25, 0, 1);
        he = stand(t, PAST_DOG, k < 0.5 ? [-d1[0], -d1[1]] : back < 0.5 ? [-d2[0], -d2[1]] : toDog, { smile: true });
        he.pose.turn = Math.max(0.45, Math.min(Math.abs(Math.cos(Math.PI * k)), Math.abs(Math.cos(Math.PI * back))));
        const bend = M.smooth(p(s0 + 0.15, s0 + 0.45)) * (1 - M.smooth(p(s1 - 0.35, s1 - 0.1)));
        he.pose.hip = M.lerp(52, 28, bend); he.pose.lean = 0.55 * bend;
        if (bend > 0.3) he.pose.feet = [{ dx: -18, lift: 0 }, { dx: 12, lift: 0 }];
        if (k >= 0.5 && back >= 0.5) {
          const sc = 0.035 * Math.sin(t * 26) * M.smooth(p(s0 + 0.4, s0 + 0.5));
          const H = [DOG_HEAD[0] + toDog[0] * sc, M.lerp(0.6, DOG_HEAD[1] + 0.09, bend), DOG_HEAD[2] + toDog[1] * sc];
          he.pose.hands = [{ local: true, x: 8, y: -46 }, toPx(he.a, H)];
        } else pulling(he);
      } else {
        he = walk(t, s1, K.dragEnd, PAST_DOG, B, { face: [-d2[0], -d2[1]], stride: 24, lift: 6 }); pulling(he);
        // The bundle keeps trailing back along the way in (clear of the
        // dog), easing onto the line it lies on in the corner.
        dt = norm2(lerp2(d1, d, M.smooth(p(s1, K.dragEnd))));
      }
      he.whistle = true;
      const b = add2(he.a.p, dt, -0.35);
      if (t >= s0 && t < s1) { const b1 = add2(PAST_DOG, d1, -0.35); b[0] = b1[0]; b[1] = b1[1]; }
      tree = { base: [b[0], 0.42, b[1]], axis: [-dt[0] * 0.99, -0.12, -dt[1] * 0.99], net: 1, open: 1 };
      // Still uneasy after the sproing outside: curled on his rug, head up,
      // brow knit, ears back. The scratch settles him: his head sinks to
      // his paws, his eyes close, and asleep, his tail thumps on the floor.
      const calm = M.smooth(p(s0 + 0.4, s0 + 1.3));
      s.dog.opts = calm < 0.98 ? { pose: "lying", up: 0.6 * (1 - calm), worried: 1 - calm, shut: calm > 0.7 } : { pose: "sleep" };
      s.dog.opts.thump = M.smooth(p(s0 + 0.9, s0 + 1.1)) * (1 - M.smooth(p(s1 + 0.1, s1 + 0.4)));
    } else if (t < K.stand) {
      const open = t < K.spring ? Tree.wrapped : Scene1.spring(t - K.spring), y = (G - Scene1.lyingY(open)) / 100;
      tree = { base: [lying[0], y, lying[1]], axis: [-d[0], -0.05, -d[1]], net: t < K.spring ? 1 : 0, open: t < K.spring ? 1 : open };
      if (t < K.snip - 0.15) {
        he = walk(t, K.dragEnd, K.snip - 0.15, B, Q, { face: [-perp[0], -perp[1]], turnFrom: [-d[0], -d[1]] });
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
      // One ear flick, short: the close on him holds this stretch at a fifth
      // speed (CARD.holds), so on screen it is about a second.
      s.cat.opts.twitch = p(K.spring + 0.25, K.spring + 0.29) * (1 - p(K.spring + 0.5, K.spring + 0.55));
      const up = M.smooth(p(K.spring + 0.2, K.spring + 0.6));
      s.dog.opts = up > 0 ? { pose: "lying", up, wag: up, tilt: 0.25 * up } : { pose: "sleep" };
    } else {
      ({ he, tree } = standing(t, K, s, { lying, d, perp, Q }));
    }
    s.he = he; s.tree = tree;
    // The ornament box: open, the ornaments not yet taken showing in it. A
    // knock jolts it, and one jumps out and rolls to the dog's paws, where
    // it stays (`strayAt`).
    // 6, 7 and 8 come out of the box only after the fix (REHANG).
    const taken = [0, 1, 2, 3, 4].map((k) => K.hang[k] + 0.3).concat([K.magnetic + 0.19], [6, 7, 8].map((i) => K.rehangs[REHANG.indexOf(i)]));
    s.box.inside = ORN.map((o, i) => (t < taken[i] ? o.c : null)).filter((c) => c);
    if (t < K.bump) s.box.inside.push(STRAY_C);
    s.box.y = t >= K.bump ? 0.035 * Math.max(0, Math.sin(Math.PI * M.clamp((t - K.bump) / 0.18, 0, 1))) : 0;
    const w = strayAt(t, K);
    if (w) { (s.falls = s.falls || []).push({ w, c: STRAY_C }); if (t < K.wag) s.dogLook = w; }
    return s;
  }

  // From standing the tree up to the box after decorating.
  function standing(t, K, s, { lying, d, perp, Q }) {
    const p = (a, b) => M.progress(t, a, b);
    // How the tree leans: at the dog, pushed back, at him again; the book
    // puts it right, then it leans the other way; the second book holds.
    let lean = 0;
    if (t >= K.lean1) lean = 0.36 * M.smooth(p(K.lean1, K.lean1 + 0.8));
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
    const trotting = scoot > 0.02 && scoot < 0.98;
    s.dog.dir = trotting ? norm2(sub2(DOG_SCOOT, DOG_RUG)) : norm2(sub2(S2, s.dog.p));
    // His head goes back down on his paws while the tree goes up, and jerks
    // up at the clatter of the box.
    const headUp = t < K.bump + 0.1 ? 1 - 0.85 * M.smooth(p(K.raise, K.raise + 0.8)) : M.smooth(p(K.bump + 0.1, K.bump + 0.3));
    s.dog.opts = trotting ? { pose: "trot", u: t * 2.6, worried: 1 } : { pose: "lying", up: t < K.lean1 ? headUp : 1, worried: t > K.lean1 && t < K.decorate ? 1 : 0, tilt: t > K.lean2 && t < K.books ? 0.3 : 0 };
    // Wagged at, he hangs his head, ears back, until it's plain it was the tree.
    const shame = M.smooth(p(K.wag + 0.3, K.wag + 0.7)) * (1 - M.smooth(p(K.sees + 0.3, K.sees + 0.8)));
    if (shame > 0 && !trotting) { s.dog.opts.tilt = 0.45 * shame; s.dog.opts.worried = 1; s.dog.opts.up = Math.min(s.dog.opts.up == null ? 1 : s.dog.opts.up, 1 - 0.7 * shame); }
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
    } else if (t < K.bump) {
      // Always blamed. Admiring the tree, he backs away from it, smiling,
      // all the way across the room, and his heel knocks the ornament box.
      he = walk(t, K.letGo, K.bump, add2(S2, d, -0.55), BUMP, { face: d, stride: 20 });
      he.pose.hip = M.lerp(30, 52, M.smooth(p(K.letGo, K.letGo + 0.3))); he.pose.smile = true;
    } else if (t < K.sees) {
      // Clatter: one ornament jumps out of the box and rolls to the dog's
      // paws. The dog's head comes up; he turns, sees the dog with the
      // ornament, and wags a finger at him. Behind him the tree leans at the
      // dog, who scoots off his rug: guilty, plainly.
      const toDog = norm2(sub2(s.dog.p, BUMP)), k = M.clamp((t - K.bump - 0.4) / 0.3, 0, 1);
      he = stand(t, BUMP, k < 0.5 ? d : toDog, { mood: t < K.bump + 0.4 ? "puzzled" : "calm" });
      he.pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k)));
      const jolt = 1 - M.clamp((t - K.bump) / 0.25, 0, 1);
      he.pose.hip = 52 - 5 * jolt; he.pose.lean = -0.15 * jolt;
      if (t < K.bump + 0.45) s.say.push({ text: "clunk!", w: [BOX[0], 0.55, BOX[1]] });
      if (t < K.wag) { if (t > K.bump + 0.8) he.pose.headTilt = 0.12; }
      else {
        he.pose.mood = "cross"; hipsHands(he.pose);
        const u = M.smooth(p(K.wag, K.wag + 0.2));
        he.pose.hands[1] = { local: true, x: M.lerp(-6, 26, u), y: M.lerp(-he.pose.hip - 2, -he.pose.hip - 46, u) };
        he.pose.finger = u > 0.6 ? 0.45 * Math.sin((t - K.wag) * 16) : null;
        if (t > K.wag + 0.25 && t < K.sees - 0.2) s.say.push({ text: "tsk tsk!", box: true, w: [BUMP[0] + toDog[0] * 0.5, 1.2, BUMP[1] + toDog[1] * 0.5] });
      }
    } else if (t < K.push) {
      // Then he turns, sees the tree leaning, and dashes to catch it.
      const toDog = norm2(sub2(DOG_SCOOT, BUMP)), k = M.clamp((t - K.sees) / 0.25, 0, 1);
      if (t < K.sees + 0.45) {
        he = stand(t, BUMP, k < 0.5 ? toDog : d, { mood: "puzzled" });
        he.pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k)));
        const u = M.smooth(p(K.sees + 0.2, K.sees + 0.35));
        he.pose.hands = [{ local: true, x: 10, y: -50 - 70 * u }, { local: true, x: 16, y: -50 - 70 * u }];
        he.pose.bang = true;
      } else he = walk(t, K.sees + 0.45, K.push, BUMP, add2(S2, d, -0.7), { face: d, stride: 34, lift: 9 });
    } else if (t < K.letGo2) {
      he = stand(t, add2(S2, d, -0.7), d);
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

  // The magnetic gag: the order they snap onto him (the red one low by his
  // chest, in close-up; the purple by his head; the blue by his belly), how
  // long each feels the pull first (slow, quicker, quickest), and the
  // snap's flight, a few frames.
  const SNAP = [0, 3, 2], PULL = [1.5, 0.45, 0.32], SNAP_FLY = 0.06;
  // After the fix, the order they go back on (CARD.indoors.rehangs): the
  // orange one first, the test, up close; then the three that snapped and
  // the three still in the box; the last, low, crouched in under the
  // branches, beside the pink one (7) that will hook onto his back.
  const REHANG = [5, 3, 0, 7, 8, 6, 2];
  // An ornament hanging on its branch: the hook on the branch `top`, the
  // string down to the ball's centre `c`. A `pull` (from the magnetic gag)
  // leans it toward a world point on him, stretches the string a little,
  // and trembles it.
  const HANG = 0.11;
  // More branches with sprigs, between the ornaments' own, so a close view
  // of the tree reads as needles all over, not flat green bands.
  const BOUGHS = [];
  for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) BOUGHS.push([0.1 + r * 0.09, (k + (r % 2) * 0.5) * 0.7]);
  function hangAt(T, i, pull, t) {
    const o = onTree(T, ORN[i].f, ORN[i].ang, 0.92), top0 = [o.q[0], o.q[1] + HANG, o.q[2]];
    if (!pull) return { o, top: top0, c: o.q, bend: 0 };
    // The branch bends toward him with the pull (`bend`, after the snap).
    const v0 = [0, 1, 2].map((k) => pull.to[k] - top0[k]), n0 = Math.hypot(...v0) || 1, bend = pull.bend != null ? pull.bend : pull.lean;
    const top = [0, 1, 2].map((k) => top0[k] + (v0[k] / n0) * 0.06 * bend);
    if (pull.bend != null) return { o, top, c: o.q, bend, to: pull.to };
    const v = [0, 1, 2].map((k) => pull.to[k] - top[k]), n = Math.hypot(...v) || 1;
    const d = [0, 1, 2].map((k) => M.lerp(k === 1 ? -1 : 0, v[k] / n, pull.lean)), dn = Math.hypot(...d) || 1, L = HANG * (1 + 0.35 * pull.lean);
    const j = (k) => pull.shake * Math.sin(t * (61 + 17 * k) + k * 2.1);
    return { o, top, c: [0, 1, 2].map((k) => top[k] + (d[k] / dn) * L + j(k)), bend, to: pull.to };
  }

  // Decorating, the magnetic gag, arm's length, the one on his back.
  function decorating(t, K, s, tree) {
    const p = (a, b) => M.progress(t, a, b);
    const NEAR = [17.4, 21.85]; // by the box
    // The dog comes over and sits by the box, watching.
    const sit = M.smooth(p(K.decorate, K.decorate + 1.0));
    const going = sit > 0.02 && sit < 0.98;
    s.dog = { kind: "dog", p: lerp2(DOG_SCOOT, DOG_SIT, sit), y: 0, dir: going ? norm2(sub2(DOG_SIT, DOG_SCOOT)) : norm2(sub2(S2, DOG_SIT)),
      opts: going ? { pose: "trot", u: t * 2.6, wag: 0.6 } : sit < 0.5 ? { pose: "lying", up: 1 } : { pose: "sit", wag: 0.4, tilt: 0.25 * Math.sin(t * 1.7) } };
    // Each ornament: hung (on the tree from `on`), flying, stuck on him, in hand.
    const hang = {}; // i -> second it goes on the tree
    K.hang.forEach((h, k) => { hang[k] = h + 0.95; });
    // After the fix (REHANG, K.rehangs): the orange one, the test, goes on a
    // second after he starts; each of the rest 0.4 s after its start.
    const rehang = {};
    REHANG.forEach((i, k) => { rehang[i] = K.rehangs[k] + (k ? 0.4 : 1.0); });
    const stuck = [0, 2, 3], spots = ["chest", "belly", "brow"];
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
    } else if (t < K.snaps[0]) {
      // Leaning in close to hang the orange one, and held there while the
      // purple one by his head feels the pull. (It never leaves his hand:
      // it's stuck to him too, and goes into the handful.)
      he = cycle(5, K.magnetic, 0.3, 0.6 * 1.2 / 0.95, "close");
      holding = { i: 5, hand: true };
    } else if (t < K.rehang) {
      // SNAP, snap, snap: three leap off the tree and stick to him. The
      // first knocks him upright; each jolts him. He looks down at them,
      // peels them off, and gets it.
      const st = standFor(tree, 5, 0.3), j0 = t - K.snaps[0];
      // The orange one, stuck to his hand, until it goes into the handful.
      if (t < K.peel) holding = { i: 5, hand: true };
      const lean = j0 < 0.1 ? M.lerp(0.6, -0.2, j0 / 0.1) : M.lerp(-0.2, 0, M.smooth(p(K.snaps[0] + 0.1, K.snaps[0] + 0.4)));
      he = stand(t, st.p, st.face, { lean, mood: "puzzled" });
      const jolt = K.snaps.reduce((a, s0) => Math.max(a, t >= s0 ? 1 - M.clamp((t - s0) / 0.2, 0, 1) : 0), 0);
      he.pose.hip = 52 - 4 * jolt;
      he.pose.headTilt = j0 < 0.35 ? -0.35 * (1 - j0 / 0.35) : 0; // knocked back
      // A glance down at each one as it lands; after the third, he stays looking.
      K.snaps.slice(1).forEach((s0) => { if (t > s0 + 0.08 && t < s0 + 0.45) he.pose.headTilt = 0.4 * Math.sin(Math.PI * M.clamp((t - s0 - 0.08) / 0.37, 0, 1)); });
      if (t > K.snaps[2] + 0.25) he.pose.headTilt = Math.max(he.pose.headTilt, 0.45 * M.smooth(p(K.snaps[2] + 0.25, K.snaps[2] + 0.4)));
      if (t > K.peel) {
        const k = Math.min(2, Math.floor((t - K.peel) / 0.33)), v = ((t - K.peel) % 0.33) / 0.33;
        const sp = Robot.spot(he.pose, G, spots[k]);
        // The last one off, his hand goes back up to his brow, and stays.
        const out = t < K.peel + 0.99 ? Math.max(0, v - 0.5) * 2 : 1 - M.smooth(p(K.peel + 0.99, K.peel + 1.3));
        he.pose.hands = [null, { x: M.lerp(sp.x, sp.x + 30, out), y: sp.y }];
      }
      // He gets it: a tap on his chest, the penny drops, a look at us; it
      // sinks in, his head tilting slowly.
      if (t > K.getsIt && t < K.setDown) { he.pose.bang = t < K.getsIt + 0.5; he.pose.mood = "aha"; he.pose.headTilt = -0.16 * M.smooth(p(K.getsIt + 0.5, K.setDown)); s.say.push({ text: "...magnetic.", box: true, w: [he.a.p[0] - he.a.dir[0] * 0.12, 1.3, he.a.p[1] - he.a.dir[1] * 0.12] }); }
    } else if (t < K.rise) {
      // The fix, tested: the orange one off the pile at his feet, hung up
      // close, leaning right in, his hand by it a moment: it stays. A
      // thumbs-up. Then the rest, quickly, the last one low, crouched in
      // under the branches.
      const R = K.rehangs, gapOf = (k) => (k === 0 ? 0.3 : k === R.length - 1 ? 0.12 : 0.45);
      let k = 0;
      while (k < R.length - 1 && t >= R[k + 1]) k++;
      const i = REHANG[k], st = standFor(tree, i, gapOf(k)), o = onTree(tree, ORN[i].f, ORN[i].ang, 0.95);
      if (k === 0) {
        he = stand(t, st.p, st.face, { mood: "calm" });
        const pile = toWorld(he.a, Robot.localToWorld(he.pose, G, { x: 38, y: -6 }));
        if (t < R[0] + 0.5) {
          // Down for it.
          const u = Math.sin(Math.PI * p(R[0], R[0] + 0.5));
          he.pose.hip = M.lerp(52, 32, u); he.pose.lean = 0.3 * u;
          if (t > R[0] + 0.15) { he.pose.hands = [null, toPx(he.a, pile)]; holding = { i, hand: true }; }
        } else if (t < R[0] + 1.5) {
          // In close, slowly, the way the magnets got him; hung; his hand
          // stays by it; nothing leaps. Then the hand back.
          const u = M.smooth(p(R[0] + 0.5, R[0] + 0.9)), off = M.smooth(p(R[0] + 1.2, R[0] + 1.5));
          he.pose.lean = 0.6 * u * (1 - 0.6 * off); he.pose.headTilt = 0.15 * u;
          const at = toPx(he.a, o.q);
          he.pose.hands = [null, { x: M.lerp(at.x, he.a.X0 + 16, off), y: M.lerp(at.y, G - 60, off) }];
          if (t < R[0] + 1.0) holding = { i, hand: true };
          lookAt = o.q;
        } else if (t >= K.thumbs) {
          // It works: a smile and a thumbs-up, to us.
          const w = M.smooth(p(K.thumbs, K.thumbs + 0.25));
          he.pose.smile = true; he.pose.hands = [null, { local: true, x: M.lerp(-6, -34, w), y: M.lerp(-30, -he.pose.hip - 46, w) }]; he.pose.thumb = w > 0.6;
        } else he.pose.smile = t > R[0] + 1.6;
      } else {
        // Each of the rest: a step over to it, a reach, hung.
        const prev = standFor(tree, REHANG[k - 1], gapOf(k - 1)).p, low = k === R.length - 1;
        if (t < R[k] + 0.2) he = walk(t, R[k], R[k] + 0.2, prev, st.p, { face: st.face });
        else {
          he = stand(t, st.p, st.face);
          const u = M.smooth(p(R[k] + 0.2, R[k] + 0.4));
          if (low) { he.pose.hip = M.lerp(52, 32, u); he.pose.lean = 0.35 * u; he.pose.feet = [{ dx: -18, lift: 0 }, { dx: 12, lift: 0 }]; }
          else if (ORN[i].f > 0.55) { he.pose.hip = 52 + 6 * u; he.pose.feet = he.pose.feet.map((f) => ({ dx: f.dx, lift: 3 * u })); }
          he.pose.hands = [null, toPx(he.a, o.q)];
        }
        if (t < R[k] + 0.4) holding = { i, hand: true };
        lookAt = o.q;
      }
    } else if (t < K.call) {
      // Out from under the branches with his back to the tree, in a hurry:
      // still crouched, he turns round (K.rise) and squeezes along under
      // them (K.squeeze) to the pink one (7); then he straightens up (K.up),
      // and the bolt on his back rises into its hook and lifts it off the
      // branch (K.snag). He doesn't notice: off to the box, it on his back.
      const st = standFor(tree, 2, 0.12), st7 = standFor(tree, 7, 0.12), out = [-st7.face[0], -st7.face[1]], BOXSPOT = [17.0, 21.95];
      const leave = K.up + 0.45;
      if (t < K.squeeze) {
        const k = M.clamp((t - K.rise) / 0.25, 0, 1);
        he = stand(t, st.p, k < 0.5 ? st.face : [-st.face[0], -st.face[1]], { hip: 34, lean: 0.35 });
        he.pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k)));
        he.pose.lean = M.lerp(0.35, 0.3, k);
      } else if (t < K.up) {
        // Shuffling sideways, ducked under the branches, back to them.
        const u = p(K.squeeze, K.up), q = lerp2(st.p, st7.p, M.smooth(u));
        he = stand(t, q, lerp2([-st.face[0], -st.face[1]], out, u), { hip: 34, lean: 0.3 });
        const step = Math.sin(Math.PI * ((u * 3) % 1));
        he.pose.feet = [{ dx: -7, lift: (Math.floor(u * 3) % 2 ? 0 : 4 * step) }, { dx: 7, lift: (Math.floor(u * 3) % 2 ? 4 * step : 0) }];
      } else if (t < leave) {
        // Up: the bolt on his back rises into the hook.
        const u = M.smooth(p(K.up, K.up + 0.4));
        he = stand(t, st7.p, out, { hip: M.lerp(34, 52, u), lean: 0.3 * (1 - u) });
      } else if (t < K.call - 0.5) {
        he = walk(t, leave, K.call - 0.5, st7.p, BOXSPOT, { stride: 24, turnFrom: out });
        he.pose.smile = true;
      } else {
        he = stand(t, BOXSPOT, sub2(BOX, BOXSPOT), { hip: M.lerp(52, 40, M.smooth(p(K.call - 0.5, K.call - 0.2))), lean: 0.5 * M.smooth(p(K.call - 0.5, K.call - 0.2)) });
        he.pose.hands = [toPx(he.a, [BOX[0] - 0.1, 0.15, BOX[1]]), toPx(he.a, [BOX[0] + 0.1, 0.15, BOX[1]])];
      }
    } else he = stand(t, [17.0, 21.95], [0, -1]);
    // The ornaments, each where it is.
    he.items = [];
    tree.pull = {};
    // Through the gag he's between the camera and the tree, close to it.
    if (t >= K.magnetic && t < K.rehang) tree.depthBehind = true;
    for (let i = 0; i < ORN.length; i++) {
      const firstOn = hang[i], again = rehang[i], k = stuck.indexOf(i), n = SNAP.indexOf(i);
      const snapAt = n >= 0 ? K.snaps[n] : null, peelAt = k >= 0 ? K.peel + 0.33 * k + 0.16 : null;
      const onT = (firstOn != null && t >= firstOn && (snapAt == null || t < snapAt)) || (again != null && t >= again && (i !== 7 || t < K.snag));
      if (onT) {
        tree.orns.push(i);
        // The pull: a tremble, then a lean toward him on its string, held.
        // (Only before its snap: re-hung after it, it hangs plain.)
        if (snapAt != null && t >= snapAt - PULL[n] && t < snapAt) {
          const u = (t - (snapAt - PULL[n])) / PULL[n];
          // It creeps: barely at first, then faster and faster, the
          // tremble growing with it, right up to the snap.
          tree.pull[i] = { to: toWorld(he.a, Robot.spot(he.pose, G, spots[k])), lean: 0.62 * Math.pow(u, 2.4), shake: 0.0025 + 0.007 * u * u };
        }
        continue;
      }
      if (snapAt != null && t >= snapAt && t < snapAt + 0.7) {
        // The branch, bent toward him, springs back and wobbles.
        const e = t - snapAt;
        tree.pull[i] = { to: toWorld(he.a, Robot.spot(he.pose, G, spots[k])), lean: 0, shake: 0, bend: 0.62 * Math.cos(e * 22) * Math.exp(-e * 6) };
      }
      if (snapAt != null && t >= snapAt && t < peelAt) {
        const f = M.clamp((t - snapAt) / SNAP_FLY, 0, 1);
        if (f < 1) {
          const to = toWorld(he.a, Robot.spot(he.pose, G, spots[k]));
          s.flying.push({ i, from: hangAt(tree, i, { to, lean: 0.56, shake: 0 }, t).c, spot: spots[k], f, snap: true });
        } else he.items.push({ kind: "orn", c: ORN[i].c, spot: spots[k] });
        if (f >= 1 && t < snapAt + (n ? 0.45 : 0.7)) {
          // The word between him and the branch it came from.
          const to = toWorld(he.a, Robot.spot(he.pose, G, spots[k])), o = onTree(tree, ORN[i].f, ORN[i].ang, 0.92).q;
          s.say.push({ text: "CLINK!", clink: true, w: [M.lerp(to[0], o[0], 0.9), to[1] + 0.14, M.lerp(to[2], o[2], 0.9)] });
        }
        continue;
      }
      if (i === 7 && t >= K.snag) {
        // Its hook caught on the bolt on his back as he rose: it hangs
        // there from then on, swinging a little; the branch it was on is
        // dragged up with it, lets go and springs back.
        const e = t - K.snag;
        he.items.push({ kind: "orn", c: ORN[i].c, spot: "back", swing: 5 * Math.sin(e * 9) * Math.exp(-e * 2.5) });
        if (e < 0.7) tree.pull[i] = { to: toWorld(he.a, Robot.spot(he.pose, G, "bolt")), lean: 0, shake: 0, bend: 0.62 * Math.cos(e * 22) * Math.exp(-e * 6) };
        continue;
      }
      if (holding && holding.i === i) he.items.push({ kind: "orn", c: ORN[i].c, hand: 1 });
    }
    // The dog's head follows the ornament in his hand (or the last hung).
    if (holding) s.dogLook = toWorld(he.a, Robot.handAt(he.pose, G, 1));
    else if (lookAt) s.dogLook = lookAt;
    // Each one he peels off goes into his far hand, held up in front of
    // him (one ball per ornament, never one on him and one in hand).
    // Before the panel he sets them down on the floor under the branches, a
    // little pile, and they wait there until each is hung again.
    const DROP = K.setDown + 0.45;
    // The orange one he was hanging is in the handful too.
    const handful = [5].concat(stuck);
    if (t >= DROP && t < K.rise) {
      const st5 = standFor(tree, 5, 0.3), w0 = stand(t, st5.p, st5.face);
      const P = toWorld(w0.a, Robot.localToWorld(w0.pose, G, { x: 38, y: -6 })), side = [-st5.face[1], st5.face[0]];
      handful.forEach((i, k) => {
        if (t >= K.rehangs[REHANG.indexOf(i)] + 0.15) return;
        (s.falls = s.falls || []).push({ w: [P[0] + side[0] * 0.09 * (k - 1.5), 0.06, P[2] + side[1] * 0.09 * (k - 1.5)], c: ORN[i].c });
      });
    }
    if (t >= K.peel && t < K.rehang) {
      const held = [5].concat(stuck.filter((i, k) => t >= K.peel + 0.33 * k + 0.16));
      if (held.length) {
        // Turning his magnetism down: the near forearm comes up in front of
        // him, its panel up; the far hand takes the slider and draws it
        // down, the bars and the light going with it; then both come down.
        const up = t < K.dial ? 0 : M.smooth(p(K.dial, K.dial + 0.4)) * (1 - M.smooth(p(K.dial + 2.0, K.dial + 2.35)));
        // Peeled off, the handful is held out in front of him, clear of his chest.
        he.pose.hands[0] = { local: true, x: 34, y: -he.pose.hip - 26 };
        if (t >= K.setDown && t < K.setDown + 0.8) {
          // A bend, the handful down to the floor in front of him, and up.
          const u = Math.sin(Math.PI * p(K.setDown, K.setDown + 0.8));
          he.pose.hip = M.lerp(52, 30, u); he.pose.lean = 0.2 * u; he.pose.headTilt = 0.35 * u; he.pose.mood = "calm";
          he.pose.hands[0] = { local: true, x: M.lerp(34, 38, u), y: M.lerp(-he.pose.hip - 26, -6, u) };
        }
        // The near hand comes down off his brow, to where the panel starts.
        if (t >= K.setDown && t < K.dial) {
          const b = Robot.toLocal(he.pose, G, Robot.spot(he.pose, G, "brow")), v = M.smooth(p(K.setDown, K.setDown + 0.4));
          he.pose.hands[1] = { local: true, x: M.lerp(b.x, 4, v), y: M.lerp(b.y, -he.pose.hip + 6, v) };
        }
        if (t >= K.dial) {
          // Right down to off: every bar out, the light dark.
          he.pose.dial = 1 - M.smooth(p(K.dial + 0.75, K.dial + 1.45));
          he.pose.headTilt = 0.3 * up; he.pose.mood = "calm";
          const grip = M.smooth(p(K.dial + 0.3, K.dial + 0.6)) * (1 - M.smooth(p(K.dial + 1.8, K.dial + 2.1)));
          he.pose.hands[1] = { local: true, x: M.lerp(4, 30, up), y: M.lerp(-he.pose.hip + 6, -he.pose.hip - 48, up) };
          const knob = Robot.dialGrip(he.pose, G);
          he.pose.hands[0] = { local: true, x: M.lerp(16, knob.x, grip), y: M.lerp(-he.pose.hip - 22, knob.y, grip) };
          if (t > K.dial + 1.6) he.pose.smile = true;
        }
        if (t < DROP) held.forEach((i, k) => he.items.push({ kind: "orn", c: ORN[i].c, hand: 0, off: [(k - 1.5) * 8, -k * 3] }));
      }
    }
    // The impact: a white flash on the cut to him, and the frame shakes at
    // each snap.
    s.flash = t >= K.snaps[0] + SNAP_FLY ? 1 - M.clamp((t - K.snaps[0] - SNAP_FLY) / 0.1, 0, 1) : 0;
    s.shake = K.snaps.reduce((a, s0, n) => Math.max(a, t >= s0 + SNAP_FLY ? [10, 6, 5][n] * (1 - M.clamp((t - s0 - SNAP_FLY) / 0.3, 0, 1)) : 0), 0);
    return he;
  }

  // A walk along a path of floor points, between seconds t0 and t1, easing
  // in and out at its ends; he narrows through each corner.
  function pathWalk(t, t0, t1, pts, { stride = 28, lift = 7, ease = M.smooth } = {}) {
    const lens = pts.slice(1).map((q, i) => len2(sub2(q, pts[i]))), total = lens.reduce((a, b) => a + b, 0);
    const dist = total * ease(M.progress(t, t0, t1));
    let k = 0, before = 0;
    while (k < lens.length - 1 && before + lens[k] < dist) { before += lens[k]; k++; }
    const dir = norm2(sub2(pts[k + 1], pts[k])), p = add2(pts[k], dir, dist - before);
    const a = actor(p, dir, dist), pose = newPose(t, a.X0);
    if (t > t0 && t < t1) stepFeet(pose, stride, lift);
    const toCorner = Math.min(k > 0 ? dist - before : 9, k < lens.length - 1 ? before + lens[k] - dist : 9);
    if (toCorner < 0.3) pose.turn = Math.max(0.45, toCorner / 0.3);
    return { a, pose };
  }

  // From the turkey call to the fake nap: the box to the side table, the
  // walk through the house, the kitchen (mitts, steam, the turkey that won't
  // budge, CLANG, the counter) and, meanwhile, the cat on the tree.
  const TABLE = [13.95, 23.15], TABLESPOT = [14.65, 23.0];
  const TO_KITCHEN = [TABLESPOT, [14.3, 18.4], [12.6, 18.2], [12.6, 23.1], [11.0, 23.1], [8.4, 24.5]];
  const OVEN_SPOT = [8.4, 24.5], WIFE0 = [7.3, 24.4], STAGGER = [8.6, 23.3], COUNTER_SPOT = [10.0, 24.75];
  const BACK = [[10.0, 24.75], [11.0, 23.1], [12.6, 23.1], [12.6, 18.4], [13.9, 18.0], [15.0, 19.6]];
  // A camera following a walker along a path, low and from behind: on the
  // path 2.3 m back, never before its start (so it goes round the corners
  // after him and never through a wall behind it), a little to
  // one side, looking past him.
  function followCam(pts, at) {
    const segs = pts.slice(1).map((q, i) => ({ a: pts[i], b: q, L: len2(sub2(q, pts[i])) }));
    let best = { e: Infinity, d: 0 }, run = 0;
    for (const sg of segs) {
      const v = sub2(sg.b, sg.a), u = M.clamp(((at[0] - sg.a[0]) * v[0] + (at[1] - sg.a[1]) * v[1]) / (sg.L * sg.L), 0, 1);
      const e = len2(sub2(at, add2(sg.a, v, u)));
      if (e < best.e) best = { e, d: run + u * sg.L };
      run += sg.L;
    }
    const pointAt = (d) => {
      if (d < 0) return add2(segs[0].a, norm2(sub2(segs[0].b, segs[0].a)), d);
      for (const sg of segs) { if (d <= sg.L) return add2(sg.a, norm2(sub2(sg.b, sg.a)), d); d -= sg.L; }
      const sg = segs[segs.length - 1]; return add2(sg.b, norm2(sub2(sg.b, sg.a)), d);
    };
    const c = pointAt(Math.max(0, best.d - 2.3)), ahead = pointAt(best.d + 1.2), f = norm2(sub2(ahead, c)), right = [-f[1], f[0]];
    const pos = add2(c, right, 0.3);
    return { pos: [pos[0], 0.45, pos[1]], at: [ahead[0], 1.05, ahead[1]] };
  }
  const IN_OVEN = [8.3, 0.42, 25.2], ON_COUNTER = [10.0, 0.97, 25.65];
  const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };
  // The ornaments the cat knocks off, in order (CARD.indoors.knocks says
  // when each leaves its branch); the last lands on the dog's ear.
  const KNOCKED = [6, 5, 0, 2, 8, 3, 1, 4];
  // Where the dog sits among the wreckage at the end, side on to the
  // closing two-shot (near enough the armchair that the cat on it reads in
  // the same shot), and the pieces of three that skitter there: between
  // his front paws, under his chest, by his haunch.
  const WRECK = [16.6, 23.3], WRECK_FACE = [0.76, 0.65];
  const SKITTER = (() => {
    const P = add2(WRECK, WRECK_FACE, 0.17), n = [WRECK_FACE[1], -WRECK_FACE[0]];
    return { 5: add2(add2(P, WRECK_FACE, 0.04), n, 0.08), 2: add2(add2(P, WRECK_FACE, -0.14), n, 0.12), 3: add2(add2(WRECK, WRECK_FACE, -0.3), n, 0.14) };
  })();
  // Where the cat sits to knock ornament i off: on the branch beside it
  // and below it, a paw's reach to the left of it as the living room's
  // cameras see the tree (SIDE is their right), facing it, side on to
  // them, so the swipe ends on it.
  const SIDE = [0.86, -0.51];
  function knockSpot(tree, i) {
    const o = onTree(tree, ORN[i].f, ORN[i].ang, 0.92);
    return { w: [o.q[0] - SIDE[0] * 0.22, o.q[1] - 0.21, o.q[2] - SIDE[1] * 0.22], dir: SIDE, orn: o.q };
  }
  // Where the dog sits watching the cat, shrunk back from the tree (as
  // afterCall moves him), and the tip of his ear there, where the last
  // ornament lands and hangs.
  const DOG_BACK = add2(DOG_WATCH, norm2(sub2(DOG_WATCH, S2)), 0.14);
  const DOG_EAR = [DOG_BACK[0] + 0.07, 0.5, DOG_BACK[1] + 0.02];
  // The cat's spot for the last one: just behind it, facing the dog.
  function aimSpot(tree) {
    const i = KNOCKED[KNOCKED.length - 1], o = onTree(tree, ORN[i].f, ORN[i].ang, 0.92);
    const toDog = norm2(sub2(DOG_BACK, [o.q[0], o.q[2]]));
    return { w: [o.q[0] - toDog[0] * 0.2, o.q[1] - 0.21, o.q[2] - toDog[1] * 0.2], dir: toDog, orn: o.q };
  }
  function afterCall(t, K, s) {
    const p = (a, b) => M.progress(t, a, b), bump = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
    const tree = { base: [S[0], 0.3, S[2]], axis: [0, 1, 0], net: 0, open: 1, orns: [] };
    s.tree = tree; s.books = 2; s.shards = []; s.falls = []; s.bursts = [];
    // The tree sways while the cat climbs, and wobbles at the top.
    const KL = K.knocks[K.knocks.length - 1];
    const sway = (t > K.climb && t < K.climb + 3 ? 0.035 * Math.sin(t * 7) : 0) + (t > KL && t < KL + 1.6 ? 0.07 * Math.sin((t - KL) * 9) * (1 - (t - KL) / 1.6) : 0);
    tree.axis = upAxis(sway, [1, 0]);
    // He: the box to the table, off to the kitchen, and the turkey.
    let he, wife;
    const ornOnBack = { kind: "orn", c: ORN[7].c, spot: "back" };
    if (t < K.call + 0.4) {
      he = stand(t, [17.0, 21.95], [0, -1], { hip: M.lerp(40, 52, M.smooth(p(K.call, K.call + 0.4))), lean: 0.5 * (1 - M.smooth(p(K.call, K.call + 0.4))) });
      he.pose.hands = [{ local: true, x: 24, y: -40 - 30 * p(K.call, K.call + 0.4) }, { local: true, x: 28, y: -38 - 30 * p(K.call, K.call + 0.4) }];
      s.box = { p: toWorld(he.a, Robot.handAt(he.pose, G, 1)), y: 0 }; s.box = { p: [s.box.p[0], s.box.p[2]], y: Math.max(0, s.box.p[1] - 0.08) };
    } else if (t < K.setBox) {
      he = walk(t, K.call + 0.4, K.setBox, [17.0, 21.95], TABLESPOT, { turnFrom: [0, -1] });
      he.pose.hands = [{ local: true, x: 26, y: -66 }, { local: true, x: 26, y: -66 }]; he.pose.armSwing = 0;
      // The box between his hands.
      const b = toWorld(he.a, { x: he.a.X0 + 26 + 18, y: G - 60 }); s.box = { p: [b[0], b[2]], y: b[1] - 0.1 };
    } else if (t < K.goes) {
      he = stand(t, TABLESPOT, sub2(TABLE, TABLESPOT));
      const u = M.smooth(p(K.setBox, K.setBox + 0.4));
      s.box = { p: lerp2(add2(TABLESPOT, norm2(sub2(TABLE, TABLESPOT)), 0.3), TABLE, u), y: M.lerp(0.62, 0.6, u) };
      if (u < 1) he.pose.hands = [toPx(he.a, [s.box.p[0], s.box.y + 0.1, s.box.p[1]]), toPx(he.a, [s.box.p[0], s.box.y + 0.12, s.box.p[1]])];
    } else if (t < K.atOven) {
      he = pathWalk(t, K.goes, K.atOven, TO_KITCHEN);
    }
    if (t >= K.setBox) s.box = { p: TABLE, y: 0.6 };
    if (t < K.atOven) {
      if (t < K.call + 2.4) s.say.push({ text: "Dear! The turkey!", screen: true });
      wife = t < K.atOven - 1 ? stand(t, OVEN_SPOT, [0, 1], WIFE) : walk(t, K.atOven - 1, K.atOven - 0.2, OVEN_SPOT, WIFE0, { face: [1, 0] });
      Object.assign(wife.pose, WIFE);
    } else {
      ({ he, wife } = kitchen(t, K, s, p, bump));
    }
    he.items = (he.items || []).concat([ornOnBack]);
    s.he = he; s.wife = wife;
    // The cat: a slit of an eye as he goes; awake when he's gone; the
    // stretch; up the tree; batting them off; the footsteps; the dash back.
    s.cat = cat(t, K, tree);
    // The ornaments: on the tree until the cat knocks each off; then
    // falling, then in pieces on the floor (the last onto the dog's ear).
    [0, 1, 2, 3, 4, 5, 6, 8].forEach((i) => {
      const k = KNOCKED.indexOf(i), tf = k < 0 ? Infinity : K.knocks[k], o = onTree(tree, ORN[i].f, ORN[i].ang, 0.92);
      if (t < tf) { tree.orns.push(i); return; }
      const out = norm2([o.q[0] - o.c[0], o.q[2] - o.c[2]]), last = k === KNOCKED.length - 1;
      // The last, nudged off toward the dog, drops in an arc onto his ear.
      const land = last ? DOG_EAR : [o.q[0] + out[0] * 0.35, 0.03, o.q[2] + out[1] * 0.35];
      const f = M.clamp((t - tf) / 0.55, 0, 1);
      if (f < 1) s.falls.push({ w: [0, 1, 2].map((j) => M.lerp(o.q[j], land[j], j === 1 ? M.easeIn(f) : last ? Math.sin((Math.PI / 2) * f) : f)), c: ORN[i].c });
      else if (!last) {
        // Some pieces skitter across the floor to where the dog will sit.
        const to = SKITTER[i], g = to ? M.easeOut(M.clamp((t - tf - 0.55) / 0.35, 0, 1)) : 0;
        s.shards.push({ w: to ? [M.lerp(land[0], to[0], g), 0.03, M.lerp(land[2], to[1], g)] : land, c: ORN[i].c, i, big: !!to });
      }
      // Each one smashes: a white burst where it lands, and "tink!" (raised,
      // so it shows when the camera is up on the cat).
      if (f >= 1 && t < tf + 0.8 && !last) { s.say.push({ text: "tink!", w: [land[0], 0.55, land[2]] }); if (t < tf + 0.75) s.bursts.push({ w: land, u: (t - tf - 0.55) / 0.2 }); }
    });
    // The dog: sat watching, worried; he flinches at each one that falls;
    // the last lands on his ear and hangs there. Then among the wreckage.
    const flinch = K.knocks.reduce((a, tf) => Math.max(a, bump(tf + 0.55, 0.3)), 0);
    // He goes over to watch the tree while the house is quiet (in the cutaway).
    const toWatch = M.smooth(p(K.call + 0.1, K.call + 1.4)), toWreck = M.smooth(p(K.fakeNap - 1.6, K.fakeNap - 0.6));
    const wreck = WRECK, moving = (toWatch > 0.02 && toWatch < 0.98) || (toWreck > 0.02 && toWreck < 0.98);
    const from = toWatch < 0.98 ? DOG_SIT : DOG_WATCH, to = toWatch < 0.98 ? DOG_WATCH : wreck, k = toWatch < 0.98 ? toWatch : toWreck;
    const atWreck = toWreck >= 0.98;
    s.dog = { kind: "dog", p: lerp2(add2(from, norm2(sub2(from, S2)), 0.12 * flinch), to, k), y: 0, dir: moving ? norm2(sub2(to, from)) : atWreck ? WRECK_FACE : norm2(sub2(S2, from)),
      opts: { pose: moving ? "trot" : "sit", u: t * 2.6, worried: t > K.climb ? 1 : 0, tilt: atWreck ? 0.1 + 0.5 * M.smooth(p(K.fakeNap + 6.4, K.fakeNap + 7.2)) : 0, hook: t >= KL + 0.55 ? ORN[KNOCKED[KNOCKED.length - 1]].c : null } };
    // He looks up at the cat, until he's among the wreckage: then down at it.
    s.dogLook = toWreck > 0.98 ? [SKITTER[5][0], 0.03, SKITTER[5][1]] : t > K.leapUp - 0.9 ? s.cat.w : null;
    // Loyal: after the second smash he turns west, toward the kitchen,
    // and whines for him; nobody comes; he turns back and shrinks
    // back from the tree, head low.
    const W0 = K.knocks[1] + 1.0, W1 = K.knocks[2] - 1.4;
    const toArch = M.smooth(p(W0, W0 + 0.4)) * (1 - M.smooth(p(W1, W1 + 0.4))), shrink = M.smooth(p(W1 + 0.2, W1 + 0.7)) * (1 - toWreck);
    if (toArch > 0 && !moving) {
      const a = norm2(sub2(S2, DOG_WATCH)), b = norm2(sub2([11.0, 23.5], DOG_WATCH));
      s.dog.dir = norm2(lerp2(a, b, toArch)); s.dogLook = null; s.dog.opts.tilt = -0.2 * toArch; s.dog.opts.worried = 1;
      if (t > W0 + 0.5 && t < W1 - 0.1) s.say.push({ text: "whine...", w: [s.dog.p[0] - 0.3, 0.95, s.dog.p[1]] });
    }
    if (shrink > 0 && !moving) { s.dog.p = add2(s.dog.p, norm2(sub2(DOG_WATCH, S2)), 0.14 * shrink); s.dog.opts.tilt = (s.dog.opts.tilt || 0) + 0.3 * shrink; }
    // The turkey smell: the oven opens, and he lifts his nose and sniffs
    // toward the kitchen, ears up, for a couple of seconds.
    const sn = M.smooth(p(K.sniff, K.sniff + 0.35)) * (1 - M.smooth(p(K.sniff + 2.4, K.sniff + 2.8)));
    if (sn > 0) {
      s.dog.opts.tilt = -0.45 * sn + 0.09 * sn * Math.sin(t * 15); s.dog.opts.worried = 0;
      if (t > K.sniff + 0.4 && t < K.sniff + 2.4) s.say.push({ text: "sniff sniff", w: [s.dog.p[0] - 0.45, 0.95, s.dog.p[1]] });
    }
  }

  function kitchen(t, K, s, p, bump) {
    let he, wife;
    const S0 = K.split;
    // Arrived: she points him at the oven; the mitts; ready.
    if (t < K.ovenOpen) {
      he = stand(t, OVEN_SPOT, [0, 1]);
      // He turns to her for the mitts, takes them, and claps them, ready.
      if (t > S0 + 0.8 && t < S0 + 1.6) { const u = M.smooth(p(S0 + 0.8, S0 + 1.0)); he.pose.hands = [{ local: true, x: M.lerp(-6, 30, u), y: M.lerp(-50, -88, u) }, { local: true, x: M.lerp(-6, 34, u), y: M.lerp(-50, -84, u) }]; }
      he.pose.mitts = t > S0 + 1.45;
      if (t > S0 + 1.6) { he.pose.hands = [{ local: true, x: 26, y: -72 + 4 * Math.sin(t * 14) }, { local: true, x: 26, y: -72 - 4 * Math.sin(t * 14) }]; he.pose.smile = true; }
    } else if (t < K.steam + 0.3) {
      he = stand(t, OVEN_SPOT, [0, 1], { mitts: true });
      const u = M.smooth(p(K.ovenOpen, K.ovenOpen + 0.3));
      he.pose.hip = M.lerp(52, 40, u); he.pose.lean = 0.7 * u;
      he.pose.hands = [null, toPx(he.a, [8.5, M.lerp(0.75, 0.4, M.smooth(p(K.ovenOpen + 0.2, K.steam))), 25.2])];
    } else if (t < K.heave) {
      // Fogged: straight up, blind, groping about.
      const g = t > K.steam + 1 ? Math.sin((t - K.steam - 1) * 2.4) * 0.22 : 0;
      he = stand(t, [OVEN_SPOT[0] + g, OVEN_SPOT[1] - 0.15], [0, 1], { mitts: true, mood: "puzzled" });
      he.pose.hands = [{ local: true, x: 34 + 10 * Math.sin(t * 6), y: -90 + 14 * Math.sin(t * 9) }, { local: true, x: 38 - 10 * Math.sin(t * 7), y: -84 - 12 * Math.sin(t * 8) }];
      if (t > K.heave - 0.9) { const u = M.smooth(p(K.heave - 0.9, K.heave)); he.pose.hip = M.lerp(52, 42, u); he.pose.lean = 0.5 * u; he.pose.hands = [toPx(he.a, IN_OVEN), toPx(he.a, [IN_OVEN[0] + 0.1, IN_OVEN[1], IN_OVEN[2]])]; }
    } else if (t < K.clang) {
      // Heave: he pulls, it doesn't budge.
      const tug = Math.max(0, Math.sin((t - K.heave) * 5));
      // It builds: more steam, a grunt on each big tug, and at the end a
      // foot up against the oven for the last heaves.
      he = stand(t, [OVEN_SPOT[0], OVEN_SPOT[1] - 0.15 - 0.06 * tug], [0, 1], { mitts: true, mood: "strain", steam: M.lerp(0.4, 1, p(K.heave, K.clang)), hip: 42 - 3 * tug, lean: 0.35 - 0.3 * tug });
      he.pose.feet = t > K.clang - 4 ? [{ dx: -24, lift: 0 }, { dx: 24, lift: 22 }] : [{ dx: -24, lift: 0 }, { dx: 10, lift: 0 }];
      if (tug > 0.9 && t > K.heave + 2 && t < K.clang - 1.4) s.say.push({ text: "hnngh", w: [OVEN_SPOT[0], 1.7, OVEN_SPOT[1]] });
      he.pose.hands = [toPx(he.a, IN_OVEN), toPx(he.a, [IN_OVEN[0] + 0.1, IN_OVEN[1], IN_OVEN[2]])];
      if (t > K.clang - 1.4) s.say.push({ text: "Hnnngh!", w: [OVEN_SPOT[0], 1.75, OVEN_SPOT[1]] });
    } else if (t < K.wipe) {
      // CLANG: out it comes, and he staggers back with it.
      he = walk(t, K.clang, K.clang + 2, [OVEN_SPOT[0], OVEN_SPOT[1] - 0.15], STAGGER, { face: [0, 1], stride: 20, lift: 5 });
      he.pose.mitts = true; he.pose.mood = "strain"; he.pose.lean = -0.25 + 0.1 * Math.sin(t * 9);
      he.pose.hands = [{ local: true, x: 22, y: -58 }, { local: true, x: 26, y: -56 }]; he.pose.armSwing = 0;
      he.items = [{ kind: "turkey" }];
      if (t < K.clang + 0.8) s.say.push({ text: "CLANG!", w: [8.3, 1.2, 25.0], big: true });
    } else if (t < K.toCounter) {
      he = stand(t, STAGGER, [0, 1], { mitts: true, mood: t > K.wipe + 1.4 ? "calm" : "puzzled" });
      he.pose.hands = [{ local: true, x: 22, y: -58 }, { local: true, x: 26, y: -56 }]; he.items = [{ kind: "turkey" }];
      he.pose.smile = t > K.wipe + 1.7;
    } else if (t < K.proud) {
      he = walk(t, K.toCounter, K.toCounter + 1, STAGGER, COUNTER_SPOT, { face: null });
      if (t > K.toCounter + 0.9) he.a.dir = [0, 1];
      he.pose.mitts = true; he.pose.hands = [{ local: true, x: 22, y: -58 }, { local: true, x: 26, y: -56 }]; he.pose.armSwing = 0;
      if (t < K.toCounter + 1.0) he.items = [{ kind: "turkey" }];
      else { he.a.dir = [0, 1]; const u = M.smooth(p(K.toCounter + 1.0, K.proud)); he.pose.hands = [toPx(he.a, ON_COUNTER), toPx(he.a, ON_COUNTER)]; s.turkey = ON_COUNTER; if (u < 0.6) he.items = [{ kind: "turkey" }], s.turkey = null; }
      if (t > K.proud - 0.2) s.say.push({ text: "thump", w: [ON_COUNTER[0], 1.2, ON_COUNTER[2]] });
    } else if (t < K.leaves) {
      // Done: he pulls the mitts off and lays them on the counter by it.
      he = stand(t, COUNTER_SPOT, [0, 1], { mitts: t < K.proud + 0.3, smile: true }); s.turkey = ON_COUNTER;
      if (t < K.proud + 0.45) he.pose.hands = [toPx(he.a, [ON_COUNTER[0] + 0.35, 0.98, ON_COUNTER[2] - 0.1]), toPx(he.a, [ON_COUNTER[0] + 0.45, 0.98, ON_COUNTER[2] - 0.1])];
      else hipsHands(he.pose);
    } else {
      // Back to the living room, pleased with himself, whistling; the
      // camera follows low behind him (`s.follow`). Through the arch he sees
      // the wreckage and stops dead: cross, the steam starts.
      he = pathWalk(t, K.leaves, K.backIn, BACK, { stride: 24, lift: 6, ease: (u) => M.lerp(u, M.smooth(u), u) });
      const sees = M.smooth(p(K.backIn - 1.0, K.backIn - 0.6));
      he.pose.mood = sees > 0.5 ? "cross" : "calm"; he.pose.steam = 0.9 * sees; he.pose.lean = 0.08 * sees; he.pose.fromBehind = true;
      he.whistle = sees < 0.3;
      s.turkey = ON_COUNTER;
      // "clank" at each footfall, beside his head, where the low follow sees it.
      if (Math.abs(he.pose.armSwing || 0) > 0.75) s.say.push({ text: "clank", w: [he.a.p[0] - 0.3 * he.a.dir[1], 1.35, he.a.p[1] + 0.3 * he.a.dir[0]] });
      s.follow = followCam(BACK, he.a.p);
    }
    if (t >= K.proud + 0.3) s.mittsDown = [ON_COUNTER[0] + 0.4, 0.95, ON_COUNTER[2] - 0.1];
    if (t >= K.heave - 0.9 && t < K.clang) s.turkey = IN_OVEN;
    if (t >= K.ovenOpen && t < K.heave - 0.9) s.turkey = IN_OVEN;
    // His eye fogs in the steam, until she wipes it.
    he.pose.fog = M.smooth(p(K.steam + 0.3, K.steam + 0.8)) * (1 - M.smooth(p(K.wipe + 1.0, K.wipe + 1.6)));
    s.ovenDoor = M.smooth(p(K.ovenOpen + 0.2, K.steam)) * (1 - M.smooth(p(K.toCounter, K.toCounter + 0.6)));
    s.steamFrom = t > K.steam && t < K.heave + 2 ? K.steam : null;
    if (t > K.steam && t < K.steam + 1) s.say.push({ text: "hssss!", w: [8.3, 1.0, 25.0] });
    // She runs it, on her feet beside him: points him at the oven, walks
    // over and hands him the mitts, fans the steam off him with both hands,
    // pumps her fists at every heave, cheers the CLANG, steps in close to
    // wipe his eye, and claps the turkey onto the counter.
    const WIFE_BY = [7.45, 24.65], WIPE_AT = [8.25, 22.95];
    if (t < S0 + 0.3) {
      wife = stand(t, WIFE0, [1, 0], WIFE);
      // The point: her arm out, straight at the oven.
      if (t > K.atOven + 0.1) { const u = M.smooth(p(K.atOven + 0.1, K.atOven + 0.3)); wife.pose.hands = [null, { local: true, x: M.lerp(0, 50, u), y: M.lerp(-50, -100, u) }]; wife.pose.lean = -0.05; }
    } else if (t < S0 + 0.9) {
      // Over to him, the mitts held out in both hands.
      wife = walk(t, S0 + 0.3, S0 + 0.9, WIFE0, WIFE_BY, { face: [1, 0.35], stride: 22, lift: 6 });
      wife.pose.hands = [{ local: true, x: 34, y: -84 }, { local: true, x: 38, y: -80 }]; wife.pose.armSwing = 0;
      wife.items = [{ kind: "mitt", hand: 0 }, { kind: "mitt", hand: 1 }];
    } else if (t < K.wipe - 1.2) {
      wife = stand(t, WIFE_BY, norm2(sub2(he.a.p, WIFE_BY)), WIFE);
      if (t < S0 + 1.6) {
        // Into his hands.
        const H = toWorld(he.a, Robot.handAt(he.pose, G, 1));
        wife.pose.hands = [toPx(wife.a, [H[0], H[1] - 0.04, H[2]]), toPx(wife.a, H)];
        if (t < S0 + 1.45) wife.items = [{ kind: "mitt", hand: 0 }, { kind: "mitt", hand: 1 }];
      } else if (t < K.ovenOpen) {
        // "Go on": a nod at the oven, a hand on her hip.
        wife.pose.hands = [{ local: true, x: -6, y: -54 }, { local: true, x: 44, y: -96 }];
      } else if (t < K.steam) {
        wife.pose.lean = -0.1; wife.pose.hands = [{ local: true, x: 20, y: -100 }, { local: true, x: 24, y: -96 }];
      } else if (t < K.heave - 0.9) {
        // Fanning the steam off him: both arms, big sweeps, leaning in.
        const f = Math.sin(t * 9);
        wife.pose.lean = 0.15 + 0.05 * f;
        wife.pose.hands = [{ local: true, x: 30 + 14 * f, y: -96 - 30 * f }, { local: true, x: 34 - 14 * f, y: -96 + 30 * f }];
        if (t < K.steam + 2.6 && t > K.steam + 0.4) s.say.push({ text: "fwip fwip", w: [WIFE_BY[0] - 0.1, 1.75, WIFE_BY[1]] });
      } else if (t < K.clang) {
        // Coaching every heave: a fist pump up with each tug, a little hop.
        const ph = Math.sin((t - K.heave) * 5), tug = Math.max(0, ph);
        const up = (k) => ({ local: true, x: 12 + 8 * k, y: M.lerp(-78, -140, k) });
        wife.pose.hands = [up(0.45 + 0.55 * Math.max(0, ph)), up(0.45 + 0.55 * Math.max(0, -ph))];
        wife.pose.hip = 52 + 4 * tug; wife.pose.feet = wife.pose.feet.map((f) => ({ dx: f.dx, lift: 4 * tug }));
        wife.pose.mood = "strain"; wife.pose.smile = tug > 0.5;
      } else {
        // The CLANG: both arms up, a hop.
        const h = Math.max(0, Math.sin((t - K.clang) * 7)) * (1 - M.clamp((t - K.clang) / 1.4, 0, 1));
        wife.pose.hands = [{ local: true, x: 8, y: -140 }, { local: true, x: 14, y: -138 }]; wife.pose.smile = true;
        wife.pose.feet = wife.pose.feet.map((f) => ({ dx: f.dx, lift: 10 * h })); wife.pose.hip = 52 + 6 * h;
      }
    } else if (t < K.wipe) {
      // In close to him, towel ready.
      wife = walk(t, K.wipe - 1.2, K.wipe - 0.1, WIFE_BY, WIPE_AT, { face: norm2(sub2(STAGGER, WIFE_BY)), stride: 22, lift: 6 });
      wife.items = [{ kind: "towel" }];
    } else {
      wife = stand(t, WIPE_AT, norm2(sub2(STAGGER, WIPE_AT)), WIFE);
      if (t < K.wipe + 1.6) {
        // Face to face, the towel on his fogged eye, rubbing.
        const eye = toWorld(he.a, Robot.spot(he.pose, G, "head"));
        wife.pose.hands = [{ local: true, x: 16, y: -70 }, toPx(wife.a, [eye[0] + 0.025 * Math.sin(t * 16), eye[1] + 0.03 * Math.cos(t * 16), eye[2]])];
        wife.items = [{ kind: "towel" }]; wife.pose.lean = 0.12;
        if (t > K.wipe + 0.2) s.say.push({ text: "squeak squeak", w: [STAGGER[0] - 0.2, 1.45, STAGGER[1] - 0.2] });
      }
      if (t > K.proud && t < K.leaves + 0.6) { const c = Math.sin(t * 14) * 6; wife.pose.hands = [{ local: true, x: 26 + c, y: -92 }, { local: true, x: 26 - c, y: -92 }]; wife.pose.smile = true; }
    }
    Object.assign(wife.pose, WIFE);
    return { he, wife };
  }

  // Where the cat is: a world point `w` for the dog to look at, and how
  // it's drawn. Asleep on the armchair; a slit of an eye as he goes; awake
  // when he's gone, a long stretch, sat up, a crouch and a wiggle, a leap
  // to the tree, a climb, claws in; batting them off; ears up at his
  // footsteps; a leap down, a dash, a hop onto the armchair, and a smug
  // settle into the fake nap: one eye cracked, the tail tip flicking.
  function cat(t, K, tree) {
    const p = (a, b) => M.progress(t, a, b), ACAT = A0 + 0.35;
    const at = (f) => onTree(tree, f, ACAT, 0.8).q;
    const toTree = norm2(sub2(S2, CHAIR));
    const onChair = (opts) => ({ kind: "cat", p: CHAIR, y: 0.45, dir: [1, 0], bias: 0.3, opts, w: [CHAIR[0], 0.55, CHAIR[1]] });
    if (t < K.split + 1.1) return onChair({ pose: "curled", eye: t > K.atOven - 2 ? 1 : t > K.goes + 0.2 ? 0.3 : 0 });
    if (t < K.leapUp) {
      const s0 = K.leapUp - 2.5;
      if (t < s0) return onChair({ pose: "curled", eye: 1 });
      if (t < s0 + 1.6) { const u = p(s0, s0 + 1.6); return onChair({ pose: "stand", to: "stretch", k: Math.sin(Math.PI * Math.min(1, u * 1.3)), eye: 1 }); }
      if (t < K.leapUp - 0.9) return onChair({ pose: "sit", eye: 1 });
      // Turned to the tree, crouched, the wiggle.
      const c = onChair({ pose: "sit", to: "crouch", k: M.smooth(p(K.leapUp - 0.9, K.leapUp - 0.5)), eye: 1 });
      c.dir = toTree; return c;
    }
    let w, pose = "sit", dir = toTree, rot = 0, u = 0, paw = 0, swipe = 0, nod = 0;
    const kt = K.knocks, last = kt.length - 1, spots = KNOCKED.map((i) => knockSpot(tree, i));
    // The last one, aimed: he sits behind it, facing the dog below, so the
    // nudge sends it his way (aimSpot).
    spots[last] = aimSpot(tree);
    const LAND = onTree(tree, 0.1, ORN[KNOCKED[0]].ang - 0.25, 0.85).q, TOP = onTree(tree, 0.74, ACAT, 0.8).q;
    const hopTo = (a, b, u0, arc) => [M.lerp(a[0], b[0], u0), M.lerp(a[1], b[1], u0) + arc * Math.sin(Math.PI * u0), M.lerp(a[2], b[2], u0)];
    const climbEnd = K.climb + 3.0, DASH0 = [17.5, 0, 22.75], DASH1 = [15.0, 0, 23.0];
    // Off the chair, a bounding run, then the leap: gathered, the hind legs
    // drive, a high arc, and it lands low on the trunk, grabs on, and swings
    // up onto it to climb.
    const FLOOR0 = [14.95, 0, 24.35], RUN1 = [16.45, 0, 24.45], LEAP = 0.9;
    const xz = (q) => [q[0], q[2]], leapDir = norm2(sub2(xz(LAND), xz(RUN1)));
    let to = null, k = 0;
    if (t < K.leapUp + 0.45) {
      const v = p(K.leapUp, K.leapUp + 0.45);
      w = hopTo([CHAIR[0], 0.45, CHAIR[1]], FLOOR0, M.smooth(v), 0.15); pose = "leap"; u = 0.3 + 0.65 * v; dir = norm2(sub2(xz(FLOOR0), CHAIR));
    } else if (t < K.pounce) {
      const v = p(K.leapUp + 0.45, K.pounce);
      // A gallop, three strides, timed to be gathered at the pounce; up off
      // the floor when stretched out.
      u = 3 * v; w = hopTo(FLOOR0, RUN1, v, 0); w[1] = 0.06 * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)); pose = "gallop"; dir = norm2(sub2(xz(RUN1), xz(FLOOR0)));
    } else if (t < K.pounce + LEAP) {
      u = p(K.pounce, K.pounce + LEAP);
      w = hopTo(RUN1, LAND, M.smooth(M.clamp((u - 0.25) / 0.67, 0, 1)), 1.0); pose = "leap"; dir = leapDir;
    } else if (t < K.climb) {
      const g = M.smooth(p(K.pounce + LEAP, K.climb));
      w = LAND; pose = "leap"; u = 1; to = "reachUp"; k = g; rot = -1.1 * g; dir = norm2([M.lerp(leapDir[0], SIDE[0], g), M.lerp(leapDir[1], SIDE[1], g)]);
    } else if (t < climbEnd) {
      // Up the trunk to the first ornament, in bounds.
      w = hopTo(LAND, spots[0].w, M.smooth(p(K.climb, climbEnd)), 0); pose = "climb"; rot = -1.1; u = (t - K.climb) * 1.4; dir = spots[0].dir;
    } else if (t < kt[last] + 0.7) {
      // Ornament by ornament: a hop along the branches to sit beside the
      // next; the head turns to it; the paw goes up and is held; the swipe,
      // and it drops from under the paw; the head follows it down.
      let k = 0;
      while (k < last && t >= kt[k + 1] - 1.25) k++;
      const sp = spots[k], d = t - kt[k];
      dir = sp.dir;
      if (k > 0 && d < -0.8) {
        const v = p(kt[k] - 1.25, kt[k] - 0.8), prev = spots[k - 1].w;
        w = hopTo(prev, sp.w, M.smooth(v), 0.18); pose = "leap"; u = v;
        const hd = norm2(sub2([sp.w[0], sp.w[2]], [prev[0], prev[2]])); if (len2(sub2([sp.w[0], sp.w[2]], [prev[0], prev[2]])) > 0.05) dir = hd;
      } else {
        w = sp.w;
        const back = 1 - M.smooth(p(kt[k] + 0.3, kt[k] + 0.6));
        paw = M.smooth(p(kt[k] - 0.75, kt[k] - 0.6)) * back;
        swipe = M.smooth(p(kt[k] - 0.14, kt[k])) * back;
        nod = 0.4 * M.smooth(p(kt[k] - 0.85, kt[k] - 0.65)) + 0.4 * M.smooth(p(kt[k], kt[k] + 0.35)) * (1 - M.smooth(p(kt[k] + 0.6, kt[k] + 0.9)));
        // The last one, aimed: a long look straight down at the dog below,
        // the paw held over it, then the tap.
        if (k === last) nod += 0.5 * M.smooth(p(kt[k] - 1.0, kt[k] - 0.7)) * (1 - M.smooth(p(kt[k], kt[k] + 0.3)));
      }
    } else if (t < K.catDown) {
      // Up to the top, to sit there looking down on the wreckage.
      const v = p(kt[last] + 0.7, kt[last] + 1.3);
      w = hopTo(spots[last].w, TOP, M.smooth(v), 0.15); pose = v < 1 ? "leap" : "sit"; u = v; nod = v < 1 ? 0 : 0.35;
    } else if (t < K.catDown + 0.5) {
      // Down the near side of the tree, onto the clear floor in front of
      // the dog.
      u = p(K.catDown, K.catDown + 0.5);
      w = hopTo(TOP, DASH0, u, 0.3); pose = "leap"; dir = norm2(sub2(xz(DASH0), xz(TOP)));
    } else if (t < K.catDown + 1.7) {
      // The dash back: a gallop across the floor in front of him, then a
      // spring up onto the armchair.
      const b = [CHAIR[0], 0.45, CHAIR[1]];
      if (t < K.catDown + 1.35) {
        const v = p(K.catDown + 0.5, K.catDown + 1.35);
        u = 3 * v; w = hopTo(DASH0, DASH1, v, 0); w[1] = 0.06 * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)); pose = "gallop"; dir = norm2(sub2(xz(DASH1), xz(DASH0)));
      } else {
        u = p(K.catDown + 1.35, K.catDown + 1.7); w = hopTo(DASH1, b, M.smooth(u), 0.3); pose = "leap"; dir = norm2(sub2(CHAIR, xz(DASH1)));
      }
    } else {
      // The fake nap: down it settles, smug, eyes shut. The tail tip lifts,
      // slowly, deliberately, and goes down; then one eye opens to a slit,
      // watching, and shuts again; later the tail lifts once more.
      const since = t - (K.catDown + 1.7), F = K.fakeNap, rise = (a, b) => M.smooth(p(a, b));
      // Close on it again (159.8): the slit once more, watching us; then,
      // back in the two-shot, the tail lifts as the cut ends.
      const lift = rise(F + 0.3, F + 1.0) * (1 - rise(F + 1.2, F + 1.8)) + rise(F + 5.6, F + 6.3) * (1 - rise(F + 7.0, F + 7.6));
      const eye = 0.15 * (rise(F + 1.3, F + 1.45) * (1 - rise(F + 2.1, F + 2.25)) + rise(F + 4.9, F + 5.05) * (1 - rise(F + 5.8, F + 5.95)));
      return onChair({ pose: "curled", smug: M.smooth(M.clamp(since / 0.6, 0, 1)), eye, flick: lift, look: 0.6 });
    }
    const twitch = t > K.catDown - 0.6 && t < K.catDown ? 1 : 0;
    // On the tree it sorts in front of it; on the floor it sorts by depth,
    // so the dash goes behind the dog.
    const onFloor = t < K.pounce || t > K.catDown + 0.3;
    return { kind: "cat", p: [w[0], w[2]], y: w[1], dir, bias: onFloor ? 0 : 0.9, opts: { pose, eye: 1, paw, swipe, nod, twitch, u, rot, to, k }, w };
  }

  // ---- Drawing ----

  // An ornament: a shiny ball and its cap, `r` pixels, the cap turned
  // `ang` from straight up.
  function ball(ctx, x, y, r, c, ang = 0) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "#c9b458"; ctx.fillRect(-r * 0.3, -r * 1.2, r * 0.6, r * 0.35);
    ctx.restore();
  }
  // An ornament hanging from its hook (screen points: the ball's centre q,
  // the hook `top`): the string, then the ball, its cap toward the hook.
  function hung(ctx, q, top, r, c) {
    const ux = top.x - q.x, uy = top.y - q.y, n = Math.hypot(ux, uy) || 1, ang = Math.atan2(ux / n, -uy / n);
    if (n > r * 1.25) {
      ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = Math.max(0.8, r * 0.07); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q.x + (ux / n) * r * 1.2, q.y + (uy / n) * r * 1.2); ctx.lineTo(top.x, top.y); ctx.stroke();
      // The hook, a little curl over the branch.
      ctx.beginPath(); ctx.arc(top.x + r * 0.12, top.y, r * 0.12, Math.PI, 2 * Math.PI); ctx.stroke();
    }
    ball(ctx, q.x, q.y, r, c, ang);
  }

  // Seen close, the branch an ornament hangs from: a twig through the hook
  // and two off it, with needles, so the tree reads as a fir and not a
  // green wall. Sized by the ball's radius `r` in pixels.
  function sprig(ctx, top, r, seed) {
    const rnd = (k) => Motion.random(71 + seed, k);
    const twigs = [[-3.2, 0.35, 2.8, -0.25], [-1.6, 0.1, -0.2, -1.5], [0.6, -0.15, 2.2, -1.2], [-2.4, 0.3, -1.0, 1.1]];
    ctx.lineCap = "round";
    twigs.forEach(([x0, y0, x1, y1], j) => {
      const a = { x: top.x + x0 * r, y: top.y + y0 * r }, b = { x: top.x + x1 * r, y: top.y + y1 * r };
      const L = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / L, dy = (b.y - a.y) / L;
      for (let s = 0; s <= L; s += r * 0.16) {
        const px = a.x + dx * s, py = a.y + dy * s, len = r * (0.55 + 0.25 * rnd(j * 40 + s)) * (1 - 0.4 * (s / L));
        for (const side of [-1, 1]) {
          const ang = side * (0.9 + 0.3 * rnd(j * 50 + s + side)), nx = dx * Math.cos(ang) - dy * Math.sin(ang), ny = dx * Math.sin(ang) + dy * Math.cos(ang);
          ctx.strokeStyle = (s / (r * 0.16) + side) % 3 ? "#1f5a29" : "#3f8f4a"; ctx.lineWidth = Math.max(1, r * 0.07);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + nx * len, py + ny * len); ctx.stroke();
        }
      }
      ctx.strokeStyle = "#5a3b1e"; ctx.lineWidth = Math.max(1.2, r * 0.09);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
  }

  // The roast turkey on its pan, `r` pixels across the middle.
  function turkey(ctx, x, y, r) {
    ctx.fillStyle = "#8a9299"; ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 1.25, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#b8692e"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,220,160,0.5)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.18, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = "#a0571f"; ctx.lineWidth = Math.max(2, r * 0.28); ctx.lineCap = "round";
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sg * r * 0.5, y - r * 0.1); ctx.lineTo(x + sg * r * 1.05, y - r * 0.55); ctx.stroke(); ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.arc(x + sg * r * 1.1, y - r * 0.6, r * 0.16, 0, 7); ctx.fill(); }
  }
  // A broken ornament on the floor: angular pieces of thin coloured glass,
  // flattened on the floor, each with a pale edge and a glint, and the
  // metal cap lying askew with its wire loop. `seed` varies the pieces.
  function shards(ctx, x, y, r, c, seed = 0) {
    const rnd = (k) => Motion.random(91 + seed, k);
    const pieces = [[-1.0, 0.05, 0.75], [0.15, -0.1, 0.6], [0.9, 0.15, 0.5], [-0.35, 0.3, 0.35]];
    ctx.lineJoin = "round";
    pieces.forEach(([px, py, s], j) => {
      const cx = x + px * r, cy = y + py * r * 0.5, n = 3 + (j % 2), a0 = rnd(j) * 6;
      const pts = Array.from({ length: n }, (_, k) => { const a = a0 + (k / n) * Math.PI * 2 + (rnd(j * 9 + k) - 0.5) * 0.9, d = s * r * (0.6 + 0.5 * rnd(j * 7 + k)); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.45]; });
      ctx.fillStyle = c; ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = Math.max(0.8, r * 0.06);
      ctx.beginPath(); pts.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke();
      // The glint: a bright sliver along one edge.
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = Math.max(1, r * 0.09); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(M.lerp(pts[0][0], pts[1][0], 0.25), M.lerp(pts[0][1], pts[1][1], 0.25)); ctx.lineTo(M.lerp(pts[0][0], pts[1][0], 0.7), M.lerp(pts[0][1], pts[1][1], 0.7)); ctx.stroke();
    });
    // The cap, on its side, and its wire loop.
    ctx.save(); ctx.translate(x + r * 0.45, y - r * 0.12); ctx.rotate(0.5 + rnd(30));
    ctx.fillStyle = "#c9b458"; ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = Math.max(0.6, r * 0.05);
    ctx.fillRect(-r * 0.28, -r * 0.16, r * 0.56, r * 0.32); ctx.strokeRect(-r * 0.28, -r * 0.16, r * 0.56, r * 0.32);
    ctx.beginPath(); ctx.arc(r * 0.4, 0, r * 0.13, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.restore();
  }

  function robotPrim(prims, cam, he, s) {
    const a = he.a, pose = he.pose, at = [a.p[0], 0.6, a.p[1]];
    // Where a move allows it (`pose.fromBehind`: walking, hands free) and
    // the camera is behind him: drawn from behind, square on to the camera,
    // sized by his height there. Elsewhere he keeps his side view, so a gag
    // done with his hands is never lost and he never flips mid-shot.
    const toCam = norm2([cam.C[0] - a.p[0], cam.C[2] - a.p[1]]);
    if (pose.fromBehind && a.dir[0] * toCam[0] + a.dir[1] * toCam[1] < -0.3) {
      const foot = cam.project([a.p[0], 0, a.p[1]]), head = cam.project([a.p[0], 1, a.p[1]]);
      if (!foot || !head) return;
      const k = (foot.y - head.y) / 100;
      prims.push({ d: cam.depth(at), at, draw: (ctx) => {
        ctx.save(); ctx.setTransform(k, 0, 0, k, foot.x, foot.y);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, "rgba(40,25,12,0.3)"); g.addColorStop(1, "rgba(40,25,12,0)");
        ctx.save(); ctx.scale(1, 0.25); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill(); ctx.restore();
        const spots = Robot.backView(ctx, pose);
        if (he.whistle) { ctx.save(); ctx.translate(0, -G); Scene1.notes(ctx, s.t, { x: -10 }); ctx.restore(); }
        for (const it of he.items || []) if (it.kind === "orn" && it.spot === "back") ball(ctx, spots.back.x, spots.back.y, 7, it.c);
        ctx.restore();
      } });
      return;
    }
    const Tr = World.stageTransform(cam, lineOf(a), a.X0, true);
    if (!Tr) return;
    prims.push({ d: cam.depth(at), at, draw: (ctx) => {
      ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f);
      Scene1.shadow(ctx, pose.x, 30);
      Robot.draw(ctx, pose, G);
      for (const it of he.items || []) {
        if (it.kind === "orn") {
          const q = it.spot ? Robot.spot(pose, G, it.spot) : Robot.handAt(pose, G, it.hand);
          if (it.spot === "back") {
            // On his back it hangs by its hook from a bolt on his back's
            // edge, against his back, swinging a little.
            const b = Robot.spot(pose, G, "bolt"), x = q.x + (it.swing || 0);
            ctx.fillStyle = Robot.trim; ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, 7); ctx.fill();
            ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(x, q.y - 7); ctx.stroke();
            ball(ctx, x, q.y, 7, it.c);
            continue;
          }
          const o = it.off || [0, 0];
          ball(ctx, q.x + o[0], q.y + o[1] + (it.hand != null ? 8 : 0), 7, it.c);
        } else if (it.kind === "turkey") {
          const q = Robot.handAt(pose, G, 1); turkey(ctx, q.x - 4, q.y - 6, 20);
        } else if (it.kind === "mitt") {
          // A big red oven mitt, white cuff, in either hand.
          const q = Robot.handAt(pose, G, it.hand != null ? it.hand : 1);
          ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.roundRect(q.x - 6, q.y - 13, 20, 24, 8); ctx.fill();
          ctx.fillStyle = "#f4f4f4"; ctx.fillRect(q.x - 6, q.y + 7, 20, 6);
        } else if (it.kind === "towel") {
          const q = Robot.handAt(pose, G, 1); ctx.fillStyle = "#f4f4f4"; ctx.fillRect(q.x - 6, q.y - 4, 12, 18); ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x - 6, q.y + 10); ctx.lineTo(q.x + 6, q.y + 10); ctx.stroke();
        } else if (it.kind === "books") {
          const q = Robot.handAt(pose, G, 1);
          for (let k = 0; k < it.n; k++) { ctx.fillStyle = ["#2e6da4", "#3c8d4a"][k]; ctx.fillRect(q.x - 14, q.y - 4 - k * 7, 28, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(q.x - 14, q.y - 4 - k * 7, 28, 7); }
        }
      }
      if (he.whistle) Scene1.notes(ctx, s.t, pose);
      ctx.restore();
    } });
  }

  // A branch's edge of needles, in a figure's own plane (centimetres):
  // across x-28..x+20, from just under the foot line `gy` up to about 9 cm.
  function needles(ctx, x, gy) {
    // Two fir twigs, from behind her toward the tree, needles both sides.
    const rnd = (k) => Motion.random(37, k);
    ctx.lineCap = "round";
    [[-20, 2.5, 6, 0.5], [-4, 3.5, 15, 1.5]].forEach(([x0, y0, x1, y1], j) => {
      const ax = x + x0, ay = gy + y0, bx = x + x1, by = gy + y1, L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
      for (let s = 0; s <= L; s += 1.3) {
        const px = ax + dx * s, py = ay + dy * s, len = (4.5 + 2.5 * rnd(j * 40 + s)) * (1 - 0.35 * (s / L));
        for (const side of [-1, 1]) {
          const ang = side * (0.95 + 0.3 * rnd(j * 50 + s + side)) - (side < 0 ? 0.25 : 0), nx = dx * Math.cos(ang) - dy * Math.sin(ang), ny = dx * Math.sin(ang) + dy * Math.cos(ang);
          ctx.strokeStyle = (Math.round(s / 1.3) + side + j) % 3 ? "#1f5a29" : "#3f8f4a"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + nx * len, py + ny * len); ctx.stroke();
        }
      }
      ctx.strokeStyle = "#5a3b1e"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
  }

  function petPrim(prims, cam, pet, s) {
    const a = actor(pet.p, pet.dir);
    const Tr = World.stageTransform(cam, lineOf(a), a.X0, true);
    if (!Tr) return;
    const at = [pet.p[0], pet.y + 0.2, pet.p[1]];
    const opts = { ...pet.opts };
    if (pet.kind === "dog" && s.dogLook && opts.pose !== "sleep") opts.look = toPx(a, s.dogLook);
    // A soft dark shadow under it, on the floor or the armchair's seat,
    // fading as it leaps clear; none while it climbs the tree.
    const base = pet.y >= 0.4 && len2(sub2(pet.p, CHAIR)) < 0.35 ? 0.45 : 0, up = pet.y - base;
    const shade = (pet.bias || 0) > 0.5 ? 0 : 0.3 * M.clamp(1 - up / 0.8, 0, 1);
    const rx = pet.kind === "dog" ? (opts.pose === "sleep" || opts.pose === "lying" ? 46 : 36) : opts.pose === "curled" ? 22 : 24;
    prims.push({ d: cam.depth(at) - (pet.bias || 0), at, draw: (ctx) => {
      ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f);
      if (shade > 0.01) {
        const gy = G - base * 100 + 1, g = ctx.createRadialGradient(a.X0, gy, 0, a.X0, gy, rx);
        g.addColorStop(0, `rgba(40,25,12,${shade})`); g.addColorStop(0.6, `rgba(40,25,12,${shade * 0.7})`); g.addColorStop(1, "rgba(40,25,12,0)");
        ctx.save(); ctx.translate(a.X0, gy); ctx.scale(1, 0.16); ctx.translate(-a.X0, -gy);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.X0, gy, rx * (1 - 0.3 * M.clamp(up / 0.8, 0, 1)), 0, 7); ctx.fill(); ctx.restore();
      }
      if (pet.kind === "cat") Pets.cat(ctx, a.X0, G - pet.y * 100, s.t, { facing: 1, ...opts });
      else Pets.dog(ctx, a.X0, G - pet.y * 100, s.t, opts);
      // Up in the tree (not on the trunk), a row of needles in front of her
      // feet and haunch, so she sits in the branches, not pasted on them.
      if (pet.kind === "cat" && (pet.bias || 0) > 0.5 && opts.pose !== "climb") needles(ctx, a.X0, G - pet.y * 100);
      ctx.restore();
    } });
  }

  function treePrim(prims, cam, s) {
    const T = s.tree, tip = [0, 1, 2].map((k) => T.base[k] + T.axis[k] * Tree.length / 100);
    const list = [];
    const heAt = [s.he.a.p[0], 0.6, s.he.a.p[1]];
    World.treeFigures(list, cam, T.base, tip, { door: false, net: T.net, open: T.open, depth: T.depthBehind ? cam.depth(heAt) + 0.05 : null });
    const main = list[list.length - 1];
    const facing = ({ o }) => (o.q[0] - o.c[0]) * (cam.C[0] - o.q[0]) + (o.q[1] - o.c[1]) * (cam.C[1] - o.q[1]) + (o.q[2] - o.c[2]) * (cam.C[2] - o.q[2]) > 0;
    const balls = (T.orns || []).map((i) => ({ ...hangAt(T, i, T.pull && T.pull[i], s.t), color: ORN[i].c })).filter(facing);
    // The branches the ornaments hang from (there whether or not one hangs);
    // none while it's still wrapped in its netting.
    const hooks = (T.net > 0.5 ? [] : ORN).map((_, i) => ({ ...hangAt(T, i, T.pull && T.pull[i], s.t), i })).filter(facing)
      .concat((T.net > 0.5 ? [] : BOUGHS).map(([f, ang], k) => { const o = onTree(T, f, ang, 0.95); return { o, top: [o.q[0], o.q[1] + HANG, o.q[2]], c: o.q, i: 20 + k }; }).filter(facing));
    prims.push({ d: main.d, at: [T.base[0], 0.8, T.base[2]], draw: (ctx) => {
      for (const part of list) part.draw(ctx);
      for (const h of hooks) { const top = cam.project(h.top), r = (cam.F * 0.06) / cam.view(h.c)[2]; if (top && r > 12) {
        ctx.globalAlpha = Math.min(1, (r - 12) / 6);
        // Bent toward him: the sprig turns about its hook, the way he is.
        let tilt = 0;
        if (h.bend) { const qt = cam.project(h.to); if (qt) tilt = 0.45 * h.bend * Math.sign(qt.x - top.x); }
        ctx.save(); ctx.translate(top.x, top.y); ctx.rotate(tilt); ctx.translate(-top.x, -top.y);
        sprig(ctx, top, r, h.i); ctx.restore(); ctx.globalAlpha = 1;
      } }
      for (const h of balls) { const q = cam.project(h.c), top = cam.project(h.top); if (q && top) hung(ctx, q, top, Math.max(2.5, (cam.F * 0.06) / cam.view(h.c)[2]), h.color); }
    } });
    // The stand, and the books under its feet.
    const parts = [World.box("stand", S[0] - 0.22, S[0] + 0.22, S[2] - 0.22, S[2] + 0.22, 0.02 + 0.04 * Math.min(1, s.books), 0.3, "#b03a2e", { top: "#2f7a3a" })];
    if (s.books >= 1) parts.push(World.box("book", S[0] + L[0] * 0.25 - 0.14, S[0] + L[0] * 0.25 + 0.14, S[2] + L[1] * 0.25 - 0.1, S[2] + L[1] * 0.25 + 0.1, 0, 0.05, "#2e6da4"));
    if (s.books >= 2) parts.push(World.box("book", S[0] - L[0] * 0.25 - 0.14, S[0] - L[0] * 0.25 + 0.14, S[2] - L[1] * 0.25 - 0.1, S[2] - L[1] * 0.25 + 0.1, 0, 0.05, "#3c8d4a"));
    prims.push({ ...World.thing(cam, parts), at: [S[0], 0.2, S[2]] });
  }

  function boxPrim(prims, cam, s) {
    const b = s.box, x = b.p[0], z = b.p[1], y = b.y;
    // Open: the inside dark, the ornaments in it showing above the rim.
    const parts = [World.box("ornament box", x - 0.22, x + 0.22, z - 0.16, z + 0.16, y, y + 0.16, "#c8a26a", { top: "#6e5432" })];
    const th = World.thing(cam, parts), inside = b.inside || [];
    const balls = inside.map((c, k) => ({ c, w: [x - 0.15 + 0.1 * (k % 4) + 0.05 * (Math.floor(k / 4) % 2), y + 0.17, z - 0.1 + 0.1 * Math.floor(k / 4)] }))
      .sort((a, b2) => cam.depth(b2.w) - cam.depth(a.w));
    prims.push({ ...th, at: [x, y + 0.1, z], draw: (ctx) => {
      th.draw(ctx);
      for (const o of balls) { const q = cam.project(o.w); if (q) ball(ctx, q.x, q.y, Math.max(2, (cam.F * 0.045) / cam.view(o.w)[2]), o.c); }
    } });
  }

  // Kitchen things: the turkey, the oven door (hinged at the bottom), steam.
  function kitchenPrims(prims, cam, s) {
    if (s.turkey) {
      const w = s.turkey;
      prims.push({ d: cam.depth(w) - 0.15, at: [w[0], w[1], Math.min(w[2], 25.2)], draw: (ctx) => { const q = cam.project(w); if (q) turkey(ctx, q.x, q.y, (cam.F * 0.2) / cam.view(w)[2]); } });
    }
    if (s.mittsDown) {
      // The oven mitts, laid on the counter.
      const w = s.mittsDown;
      prims.push({ d: cam.depth(w) - 0.1, at: [w[0], w[1], Math.min(w[2], 25.2)], draw: (ctx) => {
        for (const dx of [-0.07, 0.07]) {
          const q = cam.project([w[0] + dx, w[1], w[2]]); if (!q) continue;
          const r = (cam.F * 0.07) / cam.view(w)[2];
          ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.55, 0.3, 0, 7); ctx.fill();
          ctx.fillStyle = "#f4f4f4"; ctx.fillRect(q.x - r, q.y + r * 0.2, r * 0.6, r * 0.3);
        }
      } });
    }
    const a = (s.ovenDoor || 0) * Math.PI / 2, top = [0.1 + 0.68 * Math.cos(a), 25.28 - 0.68 * Math.sin(a)];
    const door = [[8.0, 0.1, 25.28], [8.6, 0.1, 25.28], [8.6, top[0], top[1]], [8.0, top[0], top[1]]];
    const dc = [8.3, (0.1 + top[0]) / 2, (25.28 + top[1]) / 2];
    prims.push({ d: cam.depth(dc) - 0.05, at: [8.3, 0.4, 25.0], draw: (ctx) => {
      const sp = door.map((p) => cam.project(p)); if (sp.some((q) => !q)) return;
      ctx.fillStyle = "#3d4650"; ctx.strokeStyle = "#22282e"; ctx.lineWidth = 2; ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (a < 0.3) { const m = cam.project([8.3, 0.45, 25.27]); if (m) { ctx.fillStyle = "#e6a046"; ctx.fillRect(m.x - 10, m.y - 6, 20, 12); } }
    } });
    if (s.steamFrom != null) {
      const age0 = s.t - s.steamFrom;
      prims.push({ d: cam.depth([8.3, 1.0, 25.0]) - 1, at: [8.3, 1.0, 24.9], draw: (ctx) => {
        for (let i = 0; i < 12; i++) {
          const age = (age0 * 0.7 + i / 12) % 1, w = [8.3 + (Motion.random(51, i) - 0.5) * 0.5 + age * 0.2, 0.5 + age * 1.6, 25.0 - age * 0.6];
          const q = cam.project(w); if (!q) continue;
          ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - age) * Math.min(1, age0 * 2)})`; ctx.beginPath(); ctx.arc(q.x, q.y, (cam.F * (0.12 + age * 0.25)) / cam.view(w)[2], 0, 7); ctx.fill();
        }
      } });
    }
  }

  function figures(prims, cam, s) {
    robotPrim(prims, cam, s.he, s);
    if (s.wife) robotPrim(prims, cam, s.wife, s);
    kitchenPrims(prims, cam, s);
    for (const f of s.falls || []) prims.push({ d: cam.depth(f.w) - 0.3, at: f.w, draw: (ctx) => { const q = cam.project(f.w); if (q) ball(ctx, q.x, q.y, Math.max(3, (cam.F * 0.06) / cam.view(f.w)[2]), f.c); } });
    // A smash: white glints flying out from where it landed.
    for (const b of s.bursts || []) prims.push({ d: cam.depth(b.w) - 0.35, at: b.w, draw: (ctx) => {
      const q = cam.project(b.w); if (!q) return;
      const r = Math.max(6, (cam.F * 0.18) / cam.view(b.w)[2]) * (0.5 + b.u);
      ctx.strokeStyle = `rgba(255,255,255,${1 - b.u})`; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      for (let k = 0; k < 7; k++) { const a = -Math.PI * (k + 0.5) / 7; ctx.beginPath(); ctx.moveTo(q.x + Math.cos(a) * r * 0.4, q.y + Math.sin(a) * r * 0.4); ctx.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); ctx.stroke(); }
    } });
    for (const f of s.shards || []) prims.push({ d: cam.depth(f.w) + 0.3, at: f.w, draw: (ctx) => { const q = cam.project(f.w); if (q) shards(ctx, q.x, q.y, Math.max(3, (cam.F * (f.big ? 0.12 : 0.075)) / cam.view(f.w)[2]), f.c, f.i); } });
    treePrim(prims, cam, s);
    petPrim(prims, cam, s.cat, s);
    petPrim(prims, cam, s.dog, s);
    if (s.box) boxPrim(prims, cam, s);
    for (const f of s.flying) {
      // A snap goes straight, in a few frames, speed lines behind it.
      const to = toWorld(s.he.a, Robot.spot(s.he.pose, G, f.spot)), e = f.snap ? f.f : M.easeIn(f.f), arc = f.snap ? 0 : 0.25;
      const w = [0, 1, 2].map((k) => M.lerp(f.from[k], to[k], e) + (k === 1 ? arc * Math.sin(Math.PI * f.f) : 0));
      prims.push({ d: cam.depth(w) - 0.2, at: w, draw: (ctx) => {
        const q = cam.project(w); if (!q) return;
        const r = Math.max(3, (cam.F * 0.06) / cam.view(w)[2]);
        if (f.snap) {
          const q0 = cam.project(f.from);
          if (q0) {
            const dx = q.x - q0.x, dy = q.y - q0.y, n = Math.hypot(dx, dy) || 1;
            ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineCap = "round";
            for (const off of [-0.6, 0, 0.6]) {
              ctx.lineWidth = Math.max(1.5, r * (off ? 0.12 : 0.2));
              ctx.beginPath(); ctx.moveTo(q.x - dx - (dy / n) * r * off, q.y - dy + (dx / n) * r * off); ctx.lineTo(q.x - (dx / n) * r * 1.1 - (dy / n) * r * off, q.y - (dy / n) * r * 1.1 + (dx / n) * r * off); ctx.stroke();
            }
          }
        }
        ball(ctx, q.x, q.y, r, ORN[f.i].c);
      } });
    }
  }

  function paint(ctx, s, shot, W, H) {
    const cam = World.render(ctx, s, shot, W, H, (prims, c) => figures(prims, c, s));
    ctx.textAlign = "center";
    for (const say of s.say) {
      if (say.screen) {
        // A call from off screen: a bubble in the top corner.
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#333"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(170, 60, 150, 38, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(40, 80); ctx.lineTo(4, 100); ctx.lineTo(60, 88); ctx.fill();
        ctx.font = "bold italic 24px sans-serif"; ctx.fillStyle = "#333"; ctx.fillText(say.text, 170, 68);
        continue;
      }
      const q = cam.project(say.w); if (!q) continue;
      ctx.font = say.big ? "bold 34px sans-serif" : say.box ? "bold italic 28px sans-serif" : say.clink ? "bold 30px sans-serif" : "bold italic 22px sans-serif";
      // Every CLINK! the same: dark, on a white outline, whatever is behind.
      if (say.clink) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeText(say.text, q.x, q.y); }
      if (say.box) {
        // A caption: on a white card, so nothing behind it cuts the letters.
        const w = ctx.measureText(say.text).width + 20;
        ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.strokeStyle = "#333"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(q.x - w / 2, q.y - 28, w, 38, 10); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = say.big ? "#c0392b" : "#333"; ctx.fillText(say.text, q.x, q.y);
    }
    ctx.textAlign = "left";
  }

  // One canvas per pane size, reused frame to frame.
  const canvases = {};
  const paneCanvas = (w, h) => {
    const k = w + "x" + h;
    if (!canvases[k]) { canvases[k] = document.createElement("canvas"); canvases[k].width = w; canvases[k].height = h; }
    return canvases[k];
  };

  return {
    at,
    // For the tools: the ornaments, where they sit, and the plane's pixels.
    ORN, onTree, standFor, toWorld,
    draw(ctx, s, W, H) {
      const shot = Scene1.shotAt(s.story);
      if (Scene1.showMap) {
        const T = s.tree, tip = [0, 1, 2].map((k) => T.base[k] + T.axis[k] * Tree.length / 100);
        const flat = CARD.shots.flatMap((sh) => (sh.panes ? sh.panes.map((p) => ({ ...p, name: sh.name + ": " + p.name })) : [sh]));
        return World.drawMap(ctx, s, W, H, flat, shot.panes ? flat.find((f) => f.name.startsWith(shot.name)) : shot, { robot: [s.he.a.p[0], 0, s.he.a.p[1]], base: T.base, tip });
      }
      if (!shot.panes) {
        // A follow shot takes its camera from the walker (`s.follow`).
        let cam = Scene1.live(shot, s);
        if (shot.follow && s.follow) cam = { ...cam, pos: s.follow.pos, at: s.follow.at };
        // A shot with `fadeIn` dissolves in over the shot before it.
        const prev = CARD.shots[CARD.shots.indexOf(shot) - 1];
        if (shot.fadeIn && prev && !prev.panes && s.story < shot.start + shot.fadeIn) {
          paint(ctx, s, Scene1.eased(prev, s.story), W, H);
          const c = paneCanvas(W, H);
          paint(c.getContext("2d"), s, cam, W, H);
          ctx.globalAlpha = M.smooth(M.progress(s.story, shot.start, shot.start + shot.fadeIn)); ctx.drawImage(c, 0, 0); ctx.globalAlpha = 1;
        } else if (s.shake) {
          // An impact shakes the frame (drawn a little large so no edge
          // shows) and may flash it white.
          const k = s.shake, dx = k * Math.sin(s.story * 97), dy = k * Math.cos(s.story * 83);
          ctx.save(); ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(1.03, 1.03); ctx.translate(-W / 2, -H / 2);
          paint(ctx, s, cam, W, H); ctx.restore();
        } else paint(ctx, s, cam, W, H);
        if (s.flash) { ctx.fillStyle = `rgba(255,255,255,${0.6 * s.flash})`; ctx.fillRect(0, 0, W, H); }
        return;
      }
      // A split screen: under it (if given) the shot it comes from, then
      // each pane, its rect easing from `rect` to `rectTo` over `rectFor`
      // seconds, its camera easing toward its own camTo over `camFor`.
      if (shot.under) paint(ctx, s, shot.under, W, H);
      else { ctx.fillStyle = "#111822"; ctx.fillRect(0, 0, W, H); }
      for (const pane of shot.panes) {
        const u = Motion.smooth(Motion.progress(s.story, shot.start, shot.start + (pane.rectFor || 1)));
        const r = (pane.rectTo || pane.rect).map((v, i) => Math.round(Motion.lerp(pane.rect[i], v, pane.rectTo ? u : 1)));
        if (r[2] < 2 || r[3] < 2) continue;
        const c = paneCanvas(r[2], r[3]);
        paint(c.getContext("2d"), s, Scene1.eased({ ...pane, start: shot.start }, s.story, [pane]), r[2], r[3]);
        ctx.drawImage(c, r[0], r[1]);
        ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = 4; ctx.strokeRect(r[0], r[1], r[2], r[3]);
      }
    },
  };
})();
