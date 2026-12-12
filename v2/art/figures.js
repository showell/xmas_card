// The figures: every character and prop at a story second, drawn with the
// old card's art for World.render's painter. Characters are flat figures
// through World.stageTransform at their floor point and facing (poses.js
// says how each stands); props are drawn where stage.js's boxes put them,
// so what is drawn and what the checks measure stay one geometry.
//
// Outdoors, a figure inside the house is drawn in the back layer, seen
// only through the front door's opening less its swinging panel (stage.js
// `throughDoor`) or through a front window's glass (`throughWindow`).
"use strict";

const ArtFigures = (() => {
  const G = GROUND, M = Motion;
  const COLORS = { gold: "#d4a017", silver: "#c0c0c0", white: "#f5f5f5", green: "#2e8b57", red: "#c0392b", purple: "#8e44ad",
    blue: "#2e6da4", orange: "#e67e22", teal: "#16a085", bronze: "#a0522d", cream: "#f3e5ab", pink: "#ff69b4", stray: "#ffd700" };
  const tr = (ctx, T) => ctx.transform(T.a, T.b, T.c, T.d, T.e, T.f);
  // Where the netting snipped off indoors (3.5) is drawn: by the stand, off the dog's rug.
  const HEAP_INDOORS = [19.15, 23.35];
  // His kitchen scissors from the chest hatch: small, with dark loops, so
  // they never read as the red-handled pruning shears from the truck.
  const SCISSORS = { scale: 1.2, loops: "#26323f" };
  const state = (solved, m, s) => Events.stateAt(solved, m, s);
  // A plane facing the camera at floor point p (for props lying about).
  const facingCam = (cam, p) => Poses.frame(p, [cam.r[0], cam.r[2]]);
  // A ball's radius on screen for a world radius r at w.
  const rad = (cam, w, r) => (cam.F * r) / Math.max(0.1, cam.view(w)[2]);
  const ev = (solved, id) => solved.byId.get(id);
  // The event of `actor` (or moving it) under way at story, with law `law`.
  const under = (solved, actor, story, law) => solved.events.find((e) => (e.actor === actor) && e.start <= story && story < e.end && (!law || e.law === law)) || null;

  // ---- characters ----

  function personPrim(cam, spec, movie, solved, story) {
    const a = spec.a, pose = spec.pose, line = Poses.lineOf(a), at = [a.p[0], 0.6, a.p[1]];
    // Walking away from the camera with his hands free: drawn from behind.
    const toCam = [cam.C[0] - a.p[0], cam.C[2] - a.p[1]], n = Math.hypot(...toCam) || 1;
    const free = pose.armSwing != null && !spec.items.length && !spec.tool && !spec.extras.netInHand && !spec.boxInHands && pose.hands.every((h) => !h);
    if (spec.who === "robot" && free && (a.dir[0] * toCam[0] + a.dir[1] * toCam[1]) / n < -0.5) {
      const foot = cam.project([a.p[0], 0, a.p[1]]), head = cam.project([a.p[0], 1, a.p[1]]);
      if (!foot || !head) return null;
      const k = (foot.y - head.y) / 100;
      return { d: cam.depth(at), at, draw: (ctx) => {
        ctx.save(); ctx.transform(k, 0, 0, k, foot.x, foot.y);
        ctx.fillStyle = "rgba(40,25,12,0.2)"; ctx.beginPath(); ctx.ellipse(0, 0, 30, 7, 0, 0, 7); ctx.fill();
        const spots = Robot.backView(ctx, pose);
        for (const it of spec.items) if (it.kind === "orn" && it.spot === "back") Props.ball(ctx, spots.back.x, spots.back.y, 7, COLORS[it.name]);
        ctx.restore();
      } };
    }
    const T = World.stageTransform(cam, line, a.X0, true);
    if (!T) return null;
    return { d: cam.depth(at), at, draw: (ctx) => {
      ctx.save(); tr(ctx, T);
      if (spec.lift) ctx.translate(0, -spec.lift);
      const ex = spec.extras;
      if (Math.abs(pose.tilt) > 0.8) Scene1.shadow(ctx, Robot.localToWorld(pose, G, { x: 0, y: -pose.hip - 30 }).x, 70);
      else Scene1.shadow(ctx, pose.x, 30);
      if (ex.bang) pose.bang = ex.bang;
      Robot.draw(ctx, pose, G);
      if (ex.dial != null && pose.dial == null) { ctx.save(); Robot.frame(ctx, pose, G); Robot.dialPanel(ctx, Robot.joints(pose, G).arms[1], ex.dial); ctx.restore(); }
      if (ex.glow) { const q = Robot.spot(pose, G, "chest"), g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 16); g.addColorStop(0, `rgba(255,190,60,${0.8 * ex.glow})`); g.addColorStop(1, "rgba(255,190,60,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, 16, 0, 7); ctx.fill(); }
      if (ex.hatch > 0.01) Scene1.hatch(ctx, pose, ex.hatch);
      let books = 0, firstBook = 1;
      for (const it of spec.items) {
        const hand = Robot.handAt(pose, G, it.hand != null ? it.hand : 1);
        if (it.kind === "orn") {
          if (it.spot === "back") {
            const q = Robot.spot(pose, G, "back"), b = Robot.spot(pose, G, "bolt"), x = q.x + (it.swing || 0);
            ctx.fillStyle = Robot.trim; ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, 7); ctx.fill();
            ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(x, q.y - 7); ctx.stroke();
            Props.ball(ctx, x, q.y, 7, COLORS[it.name]);
          } else if (it.spot) { const q = Robot.spot(pose, G, it.spot); Props.ball(ctx, q.x, q.y, 7, COLORS[it.name]); }
          else Props.ball(ctx, hand.x + 2 * spec.items.indexOf(it) % 6, hand.y + 8, 7, COLORS[it.name]);
        } else if (it.kind === "book") { books++; firstBook = Math.min(firstBook, it.n); }
        else if (it.kind === "turkey") Props.turkey(ctx, hand.x - 4, hand.y - 8, 20);
        else if (it.kind === "mitts") { Props.mitt(ctx, Robot.handAt(pose, G, 0)); Props.mitt(ctx, hand); }
        else if (it.kind === "plate") Props.plate(ctx, hand.x + 6, hand.y - 4, 15, !it.empty);
      }
      if (books) Props.books(ctx, Robot.handAt(pose, G, 1), books, firstBook);
      if (spec.tool) {
        const tl = spec.tool, h1 = Robot.handAt(pose, G, 1);
        if (tl.kind === "shears") Scene1.tool(ctx, { kind: "shears", a: Robot.handAt(pose, G, 0), b: h1, facing: 1, open: tl.open });
        else Scene1.tool(ctx, { kind: tl.kind, at: h1, facing: 1, open: tl.open, ...SCISSORS });
      }
      if (ex.netInHand) Scene1.netting(ctx, Robot.handAt(pose, G, 1), false, ex.netInHand);
      if (ex.flyingNet) Scene1.bag(ctx, pose, ex.flyingNet.u, ex.flyingNet.from);
      else if (ex.bag) Scene1.bag(ctx, pose, 1, null, ex.bag.slip);
      if (ex.turkeyAt) { const q = Poses.toPx(a, ex.turkeyAt); Props.turkey(ctx, q.x, q.y - 6, 20); }
      if (ex.knife) { const h = Robot.handAt(pose, G, 1); ctx.strokeStyle = "#c9d0d6"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + 16, h.y + 6); ctx.stroke(); }
      if (ex.stars) Scene1.stars(ctx, movie, pose);
      if (ex.bulb) { const q = Robot.localToWorld(pose, G, { x: 0, y: -pose.hip - 118 }); Props.bulb(ctx, q.x, q.y, 11, movie); }
      ctx.restore();
    } };
  }

  function dogPrim(cam, spec, movie) {
    const a = spec.a, T = World.stageTransform(cam, Poses.lineOf(a), a.X0, true);
    if (!T) return null;
    const at = [a.p[0], 0.3, a.p[1]], o = spec.opts, lying = o.pose === "sleep" || o.pose === "lying";
    return { d: cam.depth(at), at, draw: (ctx) => {
      ctx.save(); tr(ctx, T);
      const gy = G + 1, rx = lying ? 46 : 36, g = ctx.createRadialGradient(a.X0, gy, 0, a.X0, gy, rx);
      g.addColorStop(0, "rgba(40,25,12,0.3)"); g.addColorStop(1, "rgba(40,25,12,0)");
      ctx.save(); ctx.translate(a.X0, gy); ctx.scale(1, 0.16); ctx.translate(-a.X0, -gy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.X0, gy, rx, 0, 7); ctx.fill(); ctx.restore();
      Pets.dog(ctx, a.X0, G - (o.hop || 0), movie, o);
      ctx.restore();
    } };
  }

  function catPrim(cam, spec, movie) {
    const a = spec.a, T = World.stageTransform(cam, Poses.lineOf(a), a.X0, true);
    if (!T) return null;
    const y = spec.y, at = [a.p[0], y + 0.2, a.p[1]], o = spec.opts;
    return { d: cam.depth(at) - (spec.inTree ? 0.9 : 0), at, draw: (ctx) => {
      ctx.save(); tr(ctx, T);
      if (!spec.inTree) {
        const gy = G - y * 100 + 1, g = ctx.createRadialGradient(a.X0, gy, 0, a.X0, gy, 24);
        g.addColorStop(0, "rgba(40,25,12,0.28)"); g.addColorStop(1, "rgba(40,25,12,0)");
        ctx.save(); ctx.translate(a.X0, gy); ctx.scale(1, 0.16); ctx.translate(-a.X0, -gy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.X0, gy, 24, 0, 7); ctx.fill(); ctx.restore();
      }
      Pets.cat(ctx, a.X0, G - y * 100, movie, { facing: 1, ...o });
      if (spec.inTree && o.pose !== "climb" && o.pose !== "leap") Props.needles(ctx, a.X0, G - y * 100);
      if (spec.glitter) {
        const paw = o.pose === "curled" ? [15, -2] : o.paw || o.swipe ? [24, -14 + 10 * (o.swipe || 0)] : o.pose === "sit" ? [8, -1] : [11, -1];
        // Gold dust on the paw (the smashed gold one's), and sparkles round it.
        const gx = a.X0 + paw[0], gy = G - y * 100 + paw[1];
        ctx.fillStyle = "rgba(212,160,23,0.85)"; ctx.beginPath(); ctx.ellipse(gx, gy, 4.5, 2.6, 0, 0, 7); ctx.fill();
        Props.glitter(ctx, gx, gy, 10, movie);
      }
      ctx.restore();
    } };
  }

  // At the wheel: him sitting in the cab, seen only through its windows
  // (world.js's cab windows, parked coordinates, carried by the truck curve).
  const SEAT = [2.65, 0.55, 13.3];
  const CAB_WINDOWS = [
    { pts: [[2.35, 1.2, 12.59], [3.85, 1.2, 12.59], [3.85, 1.8, 12.59], [2.35, 1.8, 12.59]], n: [0, 0, -1] },
    { pts: [[2.35, 1.2, 14.01], [3.85, 1.2, 14.01], [3.85, 1.8, 14.01], [2.35, 1.8, 14.01]], n: [0, 0, 1] },
    { pts: [[2.19, 1.2, 12.75], [2.19, 1.2, 13.5], [2.19, 1.8, 13.5], [2.19, 1.8, 12.75]], n: [-1, 0, 0] },
    { pts: [[4.01, 1.2, 12.75], [4.01, 1.2, 13.5], [4.01, 1.8, 13.5], [4.01, 1.8, 12.75]], n: [1, 0, 0] },
  ];
  function driverPrim(cam, solved, story, movie) {
    const seat = World.inTruck(story, SEAT), nose = World.inTruck(story, [SEAT[0], SEAT[1], SEAT[2] + 1]), back = World.inTruck(story, [SEAT[0], SEAT[1], SEAT[2] - 1]);
    const a = Poses.frame([seat[0], seat[2]], [nose[0] - back[0], nose[2] - back[2]]);
    const T = World.stageTransform(cam, Poses.lineOf(a), a.X0, true);
    if (!T) return null;
    const quads = [];
    for (const w of CAB_WINDOWS) {
      const pts = w.pts.map((q) => World.inTruck(story, q)), c = pts.reduce((s, q) => s.map((v, k) => v + q[k] / 4), [0, 0, 0]);
      const nw = World.inTruck(story, [w.pts[0][0] + w.n[0], w.pts[0][1], w.pts[0][2] + w.n[2]]), n = [nw[0] - pts[0][0], 0, nw[2] - pts[0][2]];
      if (n[0] * (cam.C[0] - c[0]) + n[2] * (cam.C[2] - c[2]) <= 0) continue;
      const sp = pts.map((q) => cam.project(q));
      if (sp.every((q) => q)) quads.push(sp);
    }
    if (!quads.length) return null;
    const pose = { x: a.X0, facing: 1, turn: 1, hip: 14, lean: -0.1, feet: [{ dx: 40, lift: 0 }, { dx: 44, lift: 0 }], hands: [{ local: true, x: 34, y: -60 }, { local: true, x: 36, y: -58 }], tilt: 0, steam: 0, mood: "calm", time: movie };
    return { d: cam.depth(seat) - 1.5, at: seat, draw: (ctx) => {
      ctx.save();
      const glass = () => { ctx.beginPath(); for (const sp of quads) { sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); } };
      glass(); ctx.clip();
      ctx.save(); tr(ctx, T); ctx.translate(0, -seat[1] * 100); Robot.draw(ctx, pose, G); ctx.restore();
      glass(); ctx.fillStyle = "rgba(191,224,245,0.35)"; ctx.fill();
      ctx.restore();
    } };
  }

  // ---- props ----

  // The tree's drawing: its netting as it goes on (2.18, 2.28), the knot
  // at its tip while it's netted on the lawn, and its depth just behind him
  // while he carries or drags it.
  function treePrims(solved, story, cam, robot, out) {
    const t = Stage.treeAt(solved, story);
    let net = t.net;
    const bagging = solved.events.find((e) => e.start <= story && story < e.end && (e.moves || []).some((m) => m.machine === "netting" && m.to === "half on, from the base"));
    if (bagging) { const pa = Poses.partAt(bagging, (story - bagging.start) / (bagging.end - bagging.start)); net = pa.count > 1 && pa.index === 0 ? 0 : 0.66 * pa.local; }
    const carried = t.state === "carried bagged" || (robot && !robot.hidden && ["carry", "drag"].includes((Events.at(solved, "robot", story).body || { event: {} }).event.law));
    const depth = carried && robot && !robot.hidden ? cam.depth([robot.a.p[0], 0.6, robot.a.p[1]]) + 0.05 : null;
    const netted = net > 0.95 && !t.standing && t.state !== "in the truck";
    return { t, net, depth, knot: netted ? t.tip : null, bagging };
  }

  function knotPrim(cam, w) {
    return { d: cam.depth(w) - 0.2, at: w, draw: (ctx) => {
      const q = cam.project(w); if (!q) return;
      const r = Math.max(3, rad(cam, w, 0.06));
      ctx.fillStyle = "#24602d"; ctx.strokeStyle = "#173f1d"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 1.15, r * 0.85, 0.3, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#efe6cc"; ctx.lineWidth = Math.max(1, r * 0.25);
      for (const k of [-0.4, 0.15]) { ctx.beginPath(); ctx.ellipse(q.x + k * r, q.y, r * 0.25, r * 0.8, 0.3, 0, 7); ctx.stroke(); }
    } };
  }

  // An ornament where its state puts it (those on a character are drawn
  // with him): on its hook, creeping or snapping toward him, falling,
  // smashed, rolling or by the rug.
  function ornamentPrim(solved, story, cam, name, robot, treeMid) {
    const s = state(solved, name, story), c = COLORS[name];
    const b = Stage.bounds(solved, name, story);
    if (!b) return null;
    let w = Stage.centreOf(b);
    if (s === "hung high" || s === "hung low") {
      const hook = w, top = [hook[0], hook[1] + 0.09, hook[2]];
      // The magnet's pull: the creep leans it toward his chest, the snap flies it there.
      const e = solved.events.find((x) => x.actor === name && x.start <= story && story < x.end);
      if (e && robot && !robot.hidden) {
        const spot = { red: "chest", purple: "brow", blue: "belly" }[name] || "chest", q = Robot.spot(robot.pose, G, spot), to = Poses.toWorld(robot.a, q);
        const u = (story - e.start) / (e.end - e.start), m = e.motion.at(u);
        const k = e.law === "snap" ? m.value : 0.15 * (m.angle || 0) + 0.02 * Math.sin(story * 60) * (m.angle || 0);
        w = hook.map((v, i) => v + (to[i] - v) * k);
      }
      // Only the side of the tree toward the camera shows.
      const out = [hook[0] - treeMid[0], 0, hook[2] - treeMid[2]], view = [cam.C[0] - hook[0], 0, cam.C[2] - hook[2]];
      if (out[0] * view[0] + out[2] * view[2] < 0 && !(robot && w !== hook)) return null;
      return { d: Math.min(cam.depth(w), cam.depth(treeMid) - 0.1), at: [w[0], w[1], w[2]], draw: (ctx) => {
        const q = cam.project(w), tp = cam.project(top); if (!q || !tp) return;
        Props.hung(ctx, q, tp, Math.max(2.5, rad(cam, w, 0.06)), c);
      } };
    }
    if (s === "falling" || s === "rolling" || s === "by the rug") {
      if (s !== "falling") w = [w[0], 0.06, w[2]];
      return { d: cam.depth(w) - 0.05, at: w, draw: (ctx) => { const q = cam.project(w); if (q) Props.ball(ctx, q.x, q.y, Math.max(2.5, rad(cam, w, 0.06)), c, s === "rolling" ? story * 9 : 0); } };
    }
    if (s === "smashed") {
      w = [w[0], 0.01, w[2]];
      emptyHook(solved, story, cam, name, treeMid, robot);
      return { d: cam.depth(w) + 0.2, at: w, draw: (ctx) => { const q = cam.project(w); if (q) Props.shards(ctx, q.x, q.y, Math.max(3, rad(cam, w, 0.1)), c, Story.ornaments.indexOf(name)); } };
    }
    return null;
  }

  // The empty hook a smashed or plucked ornament hung from high on the
  // tree: a small bare wire loop with a glint, the evidence she reads (8.5).
  // Drawn on the side of the tree toward the camera only.
  const emptyHooks = [];
  function emptyHook(solved, story, cam, name, treeMid) {
    const hung = solved.changes.get(name).filter((c) => c.time <= story && (c.to === "hung high" || c.to === "hung low"));
    if (!hung.length || hung[hung.length - 1].to !== "hung high") return;
    const h = Stage.lastHook(solved, name, story), out = [h[0] - treeMid[0], 0, h[2] - treeMid[2]], view = [cam.C[0] - h[0], 0, cam.C[2] - h[2]];
    if (out[0] * view[0] + out[2] * view[2] < 0) return;
    const top = [h[0], h[1] + 0.09, h[2]], bot = [h[0], h[1] - 0.01, h[2]];
    emptyHooks.push({ d: cam.depth(h) - 0.05, at: h, draw: (ctx) => {
      const a = cam.project(top), b = cam.project(bot); if (!a || !b) return;
      const r = Math.max(2, rad(cam, h, 0.05));
      ctx.strokeStyle = "#e8e0c0"; ctx.lineWidth = Math.max(1, r * 0.22); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.arc(b.x - r * 0.35, b.y, r * 0.35, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = Math.max(0.6, r * 0.1); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.arc(a.x, a.y, Math.max(1, r * 0.2), 0, 7); ctx.fill();
    } });
  }

  // Something lying on the floor, flat in a plane facing the camera.
  function lyingPrim(cam, w, draw) {
    const a = facingCam(cam, [w[0], w[2]]), T = World.stageTransform(cam, Poses.lineOf(a), a.X0, false);
    if (!T) return null;
    return { d: cam.depth(w), at: [w[0], 0.1, w[2]], draw: (ctx) => { ctx.save(); tr(ctx, T); draw(ctx, a.X0); ctx.restore(); } };
  }

  // The ornament box, open, the ornaments still in it showing over its rim.
  function boxPrim(solved, story, cam, robot) {
    const s = state(solved, "ornament box", story), m = FloorPlan.marks;
    let x = m.box[0], z = m.box[1], y = 0;
    if (s === "on the side table") { x = 13.95; z = 22.98; y = 0.6; }
    if (robot && robot.boxInHands) { const h = Poses.toWorld(robot.a, Robot.handAt(robot.pose, G, 1)); x = h[0]; z = h[2]; y = h[1] - 0.12; }
    const knocked = s === "knocked", hgt = knocked ? 0.1 : 0.16;
    const parts = [World.box("ornament box", x - 0.22, x + 0.22, z - 0.16, z + 0.16, y, y + hgt, "#c8a26a", { top: "#6e5432" })];
    const th = World.thing(cam, parts);
    const inside = Story.ornaments.filter((n) => state(solved, n, story) === "in the box").map((n) => COLORS[n]);
    const balls = inside.map((c, k) => ({ c, w: [x - 0.15 + 0.1 * (k % 4) + 0.05 * (Math.floor(k / 4) % 2), y + hgt + 0.01, z - 0.1 + 0.1 * Math.floor(k / 4)] }))
      .sort((a, b) => cam.depth(b.w) - cam.depth(a.w));
    return { ...th, at: [x, y + 0.1, z], draw: (ctx) => {
      th.draw(ctx);
      for (const o of balls) { const q = cam.project(o.w); if (q) Props.ball(ctx, q.x, q.y, Math.max(2, rad(cam, o.w, 0.045)), o.c); }
    } };
  }

  // The stand in its corner, and the books: on the side table, then under the stand.
  function standAndBooks(solved, story, cam, out) {
    const S = FloorPlan.marks.stand, rug = FloorPlan.marks.rug, L = [rug[0] - S[0], rug[1] - S[1]], n = Math.hypot(...L), d = [L[0] / n, L[1] / n];
    const under = ["book 1", "book 2"].filter((b) => state(solved, b, story) === "under the stand").length;
    const parts = [World.box("stand", S[0] - 0.22, S[0] + 0.22, S[1] - 0.22, S[1] + 0.22, 0.02 + 0.04 * Math.min(1, under), 0.3, "#b03a2e", { top: "#2f7a3a" })];
    ["book 1", "book 2"].forEach((b, k) => {
      const s = state(solved, b, story), col = Props.BOOK_COLORS[k];
      if (s === "under the stand") { const sg = k ? -1 : 1, cx = S[0] + sg * d[0] * 0.25, cz = S[1] + sg * d[1] * 0.25; parts.push(World.box("book", cx - 0.14, cx + 0.14, cz - 0.1, cz + 0.1, 0, 0.05, col)); }
    });
    out.push({ ...World.thing(cam, parts), at: [S[0], 0.2, S[1]] });
    const table = ["book 1", "book 2"].filter((b) => state(solved, b, story) === "on the side table");
    if (table.length) {
      const tp = table.map((b, k) => World.box("book", 13.75, 14.15, 22.93, 23.03 + 0.0 * k, 0.6 + 0.05 * k, 0.65 + 0.05 * k, Props.BOOK_COLORS[["book 1", "book 2"].indexOf(b)]));
      out.push({ ...World.thing(cam, tp), at: [13.95, 0.62, 22.98] });
    }
  }

  // A door's opening (0 shut, 1 open) at story: its state, or a swing under way.
  function doorAmount(solved, name, story) {
    const e = under(solved, name, story, "swing");
    if (e) { const u = M.smooth((story - e.start) / (e.end - e.start)), to = e.moves.find((m) => m.machine === name).to; return to === "open" ? u : 1 - u; }
    return state(solved, name, story) === "open" ? 1 : 0;
  }

  // The kitchen: the fridge door, the oven door (hinged at the bottom), the
  // turkey in the oven or on the counter, steam, the mitts, the plate, the dish.
  function kitchenPrims(solved, story, movie, cam, out) {
    const fa = doorAmount(solved, "fridge door", story) * Math.PI / 2, H = [6.75, 21.0], E = [H[0] + 0.8 * Math.sin(fa), H[1] + 0.8 * Math.cos(fa)];
    const fq = [[H[0], 0.05, H[1]], [E[0], 0.05, E[1]], [E[0], 1.88, E[1]], [H[0], 1.88, H[1]]];
    out.push({ d: cam.depth([(H[0] + E[0]) / 2, 1, (H[1] + E[1]) / 2]) - 0.05, at: [6.9, 1.0, 21.2], draw: (ctx) => {
      const sp = fq.map((p) => cam.project(p)); if (sp.some((q) => !q)) return;
      ctx.fillStyle = "#eef2f5"; ctx.strokeStyle = "#9aa3ab"; ctx.lineWidth = 2; ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
      const h0 = cam.project([M.lerp(H[0], E[0], 0.85), 1.1, M.lerp(H[1], E[1], 0.85)]), h1 = cam.project([M.lerp(H[0], E[0], 0.85), 1.5, M.lerp(H[1], E[1], 0.85)]);
      if (h0 && h1) { ctx.strokeStyle = "#7a838b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h0.x, h0.y); ctx.lineTo(h1.x, h1.y); ctx.stroke(); }
    } });
    const oa = doorAmount(solved, "oven door", story) * Math.PI / 2, top = [0.1 + 0.68 * Math.cos(oa), 25.28 - 0.68 * Math.sin(oa)];
    const door = [[8.0, 0.1, 25.28], [8.6, 0.1, 25.28], [8.6, top[0], top[1]], [8.0, top[0], top[1]]], dc = [8.3, (0.1 + top[0]) / 2, (25.28 + top[1]) / 2];
    out.push({ d: cam.depth(dc) - 0.05, at: [8.3, 0.4, 25.0], draw: (ctx) => {
      const sp = door.map((p) => cam.project(p)); if (sp.some((q) => !q)) return;
      ctx.fillStyle = "#3d4650"; ctx.strokeStyle = "#22282e"; ctx.lineWidth = 2; ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (oa < 0.3) { const m = cam.project([8.3, 0.45, 25.27]); if (m) { ctx.fillStyle = "#e6a046"; ctx.fillRect(m.x - 10, m.y - 6, 20, 12); } }
    } });
    const tk = state(solved, "turkey", story);
    if (oa > 0.6 && ["roasting", "done", "in the oven, gripped"].includes(tk)) {
      const w = [8.3, 0.42, 25.45];
      out.push({ d: cam.depth([8.3, 0.5, 25.3]) - 0.02, at: [8.3, 0.4, 25.1], draw: (ctx) => { const q = cam.project(w); if (q) Props.turkey(ctx, q.x, q.y, rad(cam, w, 0.17)); } });
    }
    if (tk === "on the counter" || tk === "carved") {
      const w = [10.88, 1.0, 25.55];
      out.push({ d: cam.depth(w) - 0.15, at: [10.88, 1.0, 25.2], draw: (ctx) => { const q = cam.project(w); if (q) Props.turkey(ctx, q.x, q.y, rad(cam, w, 0.2), tk === "carved" || story >= ev(solved, "6.21").start + 1); } });
    }
    // Steam from the open oven while the turkey's done and in it.
    const steamFrom = ["done", "in the oven, gripped"].includes(tk) && oa > 0.5 ? (solved.changes.get("turkey").find((c) => c.to === "done") || { time: story }).time : null;
    if (steamFrom != null) {
      out.push({ d: cam.depth([8.3, 1.0, 25.0]) - 1, at: [8.3, 1.0, 24.9], draw: (ctx) => {
        const age0 = movie - 0;
        for (let i = 0; i < 12; i++) {
          const age = (age0 * 0.7 + i / 12) % 1, w = [8.3 + (M.random(51, i) - 0.5) * 0.5 + age * 0.2, 0.5 + age * 1.6, 25.0 - age * 0.6];
          const q = cam.project(w); if (!q) continue;
          ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - age)})`; ctx.beginPath(); ctx.arc(q.x, q.y, rad(cam, w, 0.12 + age * 0.25), 0, 7); ctx.fill();
        }
      } });
    }
    const mitts = state(solved, "mitts", story);
    const mittsAt = mitts === "by the oven" ? [7.55, 0.92, 25.62] : mitts === "on the counter" ? [10.4, 0.92, 25.62] : null;
    if (mittsAt) out.push({ d: cam.depth(mittsAt) - 0.1, at: [mittsAt[0], 0.92, 25.2], draw: (ctx) => {
      for (const dx of [-0.07, 0.07]) {
        const q = cam.project([mittsAt[0] + dx, mittsAt[1], mittsAt[2]]); if (!q) continue;
        const r = rad(cam, mittsAt, 0.07);
        ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.55, 0.3, 0, 7); ctx.fill();
        ctx.fillStyle = "#f4f4f4"; ctx.fillRect(q.x - r, q.y + r * 0.2, r * 0.6, r * 0.3);
      }
    } });
    // The dish she sets on the table (5.3), and the plate on the counter till she brings it.
    const e53 = ev(solved, "5.3");
    if (e53 && story >= e53.end) { const w = [7.55, 0.8, 22.3]; out.push({ d: cam.depth(w) - 0.05, at: w, draw: (ctx) => { const q = cam.project(w); if (q) Props.plate(ctx, q.x, q.y, rad(cam, w, 0.14), false); } }); }
    if (state(solved, "plate", story) === "in the kitchen") { const w = [10.3, 0.93, 25.55], full = tk === "carved"; out.push({ d: cam.depth(w) - 0.12, at: [10.3, 0.93, 25.2], draw: (ctx) => { const q = cam.project(w); if (q) Props.plate(ctx, q.x, q.y, rad(cam, w, 0.13), full); } }); }
  }

  // ---- all of them ----

  function figures(solved, story, movie, cam, front, back) {
    const indoor = World.interiorShot({ pos: cam.C });
    const place = (prim, mid, layer) => {
      if (!prim) return;
      prim.at = prim.at || mid;
      const inHouse = !!World.roomAt(mid[0], mid[2]);
      if (indoor || !inHouse) { (layer || front).push(prim); return; }
      // From outdoors: through the front door's opening, and the windows.
      const room = World.roomAt(mid[0], mid[2]);
      if (room.name === "hall") { const p = Stage.throughDoor(cam, prim, story); if (p) back.push(p); }
      back.push(...Stage.throughWindow(cam, prim, mid));
    };
    const robot = Poses.person(solved, "robot", story, movie), wife = Poses.person(solved, "wife", story, movie);
    const dog = Poses.dog(solved, story, movie), cat = Poses.cat(solved, story, movie);
    // The netting flying off the tree onto him (2.20 to 2.21): from the tree's netted middle.
    if (!robot.hidden && state(solved, "netting", story) === "flying") {
      const e = under(solved, "netting", story), t = Stage.treeAt(solved, story), u = e ? Math.min(1, ((story - e.start) / (e.end - e.start)) / 0.75) : 0;
      const at = (f) => Poses.toPx(robot.a, t.base.map((v, k) => v + (t.tip[k] - v) * f));
      robot.extras.flyingNet = { u, from: { top: at(0.05), bot: at(0.6) } };
    }
    if (!robot.hidden) place(personPrim(cam, robot, movie, solved, story), [robot.a.p[0], 0.6, robot.a.p[1]]);
    else { const p = driverPrim(cam, solved, story, movie); if (p) front.push(p); }
    place(personPrim(cam, wife, movie, solved, story), [wife.a.p[0], 0.6, wife.a.p[1]]);
    place(dogPrim(cam, dog, movie), [dog.a.p[0], 0.3, dog.a.p[1]]);
    place(catPrim(cam, cat, movie), [cat.a.p[0], cat.y + 0.2, cat.a.p[1]]);
    // The tree, as world.js draws it.
    const tp = treePrims(solved, story, cam, robot), t = tp.t;
    const inHouse = World.roomAt(t.base[0], t.base[2]) && World.roomAt(t.tip[0], t.tip[2]);
    World.treeFigures(inHouse && !indoor ? back : front, cam, t.base, t.tip, { net: tp.net, netTip: t.netTip, open: t.open, behind: back, door: !inHouse, depth: tp.depth });
    if (tp.knot) place(knotPrim(cam, tp.knot), tp.knot);
    const treeMid = t.base.map((v, k) => (v + t.tip[k]) / 2);
    emptyHooks.length = 0;
    for (const name of Story.ornaments) {
      const p = ornamentPrim(solved, story, cam, name, robot, treeMid); if (p) place(p, p.at);
      if (["on the dog's ear", "in her hand"].includes(state(solved, name, story)) && t.standing) emptyHook(solved, story, cam, name, treeMid);
    }
    for (const p of emptyHooks) place(p, p.at);
    // The netting in a heap; the scissors and the shears on the lawn (the shears flying up to his palm, 2.16b).
    if (state(solved, "netting", story) === "heap" && !tp.bagging) {
      // Indoors it is kicked aside toward the stand, off the dog's rug.
      let w = Stage.centreOf(Stage.bounds(solved, "netting", story));
      const inside = !!World.roomAt(w[0], w[2]);
      if (inside) w = [HEAP_INDOORS[0], w[1], HEAP_INDOORS[1]];
      place(lyingPrim(cam, w, (ctx, x) => Scene1.netting(ctx, { x, y: G }, true, inside ? 0.7 : 1)), w);
    }
    if (state(solved, "scissors", story) === "on the lawn") { const w = Stage.centreOf(Stage.bounds(solved, "scissors", story)); place(lyingPrim(cam, w, (ctx, x) => Scene1.tool(ctx, { kind: "bent", at: { x, y: G - 3 }, facing: 1, spin: 0.3, open: 0.2, ...SCISSORS })), w); }
    if (robot.extras.flying) { const f = robot.extras.flying; place(lyingPrim(cam, f.w, (ctx, x) => Scene1.tool(ctx, { kind: f.kind, at: { x, y: G - f.w[1] * 100 }, facing: 1, spin: f.spin, open: 0.2, ...SCISSORS })), f.w); }
    const shearsSnap = under(solved, "shears", story, "snap");
    if (state(solved, "shears", story) === "on the lawn" || shearsSnap) {
      let w = Stage.centreOf(Stage.bounds(solved, "shears", story) || Stage.bounds(solved, "robot", story));
      if (shearsSnap && !robot.hidden) { const v = shearsSnap.motion.at((story - shearsSnap.start) / (shearsSnap.end - shearsSnap.start)).value, h = Poses.toWorld(robot.a, Robot.handAt(robot.pose, G, 1)); w = [M.lerp(w[0], h[0], v), M.lerp(0.04, h[1], v), M.lerp(w[2], h[2], v)]; }
      place(lyingPrim(cam, w, (ctx, x) => { const y = G - w[1] * 100; Scene1.tool(ctx, { kind: "shears", a: { x: x - 34, y: y - 2 }, b: { x: x - 30, y: y - 9 }, facing: 1, open: 0.1 }); }), w);
    }
    // Indoors (scene 3 on): the stand and the books, the box, the kitchen, the plate by the dog.
    if (ev(solved, "3.1") && story >= ev(solved, "3.1").start) {
      const list = [];
      standAndBooks(solved, story, cam, list);
      list.push(boxPrim(solved, story, cam, robot));
      kitchenPrims(solved, story, movie, cam, list);
      if (state(solved, "plate", story) === "with the dog") {
        const g = ev(solved, "8.9a"), full = !g || story < g.start + 0.6 * (g.end - g.start), w = [dog.a.p[0] + dog.a.dir[0] * 0.5, 0.02, dog.a.p[1] + dog.a.dir[1] * 0.5];
        list.push({ d: cam.depth(w) + 0.05, at: w, draw: (ctx) => { const q = cam.project(w); if (q) Props.plate(ctx, q.x, q.y, rad(cam, w, 0.13), full); } });
      }
      for (const p of list) place(p, p.at);
    }
    return { robot, wife, dog, cat };
  }

  return { figures, COLORS };
})();
