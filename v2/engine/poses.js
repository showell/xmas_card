// Poses: from a character's solved state at a story second (its place, its
// body, its mood, the events under way on each layer and how far through
// each it is) to what the old card's art draws: a `Robot` pose for him and
// his wife, `Pets.dog` and `Pets.cat` options for the pets. Each character
// stands on the floor at `a` (an actor frame, as indoors.js's: a floor
// point, the way he faces, and his pixel x, which grows with how far he has
// walked so his feet stay planted); stage.js draws him in that upright
// plane through World.stageTransform.
//
// What each event does to a pose is its gesture (v2/art/gestures.js). A
// path law walks him; a gesture the art can't do yet is a stub: the
// closest still pose and a caption saying what happens.
//
// Pure functions of (solved, story, movie); nothing is kept between frames.
"use strict";

const Poses = (() => {
  const G = GROUND, M = Motion, BASE = 1000;
  const norm2 = (v) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
  const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const bump = (u, a, b) => Math.max(0, Math.sin(Math.PI * M.clamp((u - a) / (b - a), 0, 1)));
  const ramp = (u, a, b) => M.smooth(M.clamp((u - a) / (b - a), 0, 1));
  const dirOf = (f) => [Math.sin(f), Math.cos(f)];
  // How far (metres, floor) a pat reaches; farther, it is captioned (tools/stubs.mjs uses the same).
  const REACH = 1.0;
  // How long (story seconds) a turn on the spot takes.
  const TURN = 0.3;

  // An actor frame: floor point p, facing dir (unit [x, z]), and pixel x.
  const frame = (p, dir, walked = 0) => ({ p, dir: norm2(dir), X0: BASE + walked * 100 });
  // A world point [x, y, z] in a frame's plane pixels, and back.
  const toPx = (a, W) => ({ x: a.X0 + ((W[0] - a.p[0]) * a.dir[0] + (W[2] - a.p[1]) * a.dir[1]) * 100, y: G - W[1] * 100 });
  const toWorld = (a, q) => [a.p[0] + (a.dir[0] * (q.x - a.X0)) / 100, (G - q.y) / 100, a.p[1] + (a.dir[1] * (q.x - a.X0)) / 100];
  const lineOf = (a) => ({ at: (px, py) => [a.p[0] + (a.dir[0] * (px - a.X0)) / 100, (G - py) / 100, a.p[1] + (a.dir[1] * (px - a.X0)) / 100], dir: [a.dir[0], 0, a.dir[1]] });

  // ---- reading the solved story ----

  // The way a character faces at `story` (radians, 0 north, east
  // positive): the facing of the last move that gave one. A seq in a part
  // that doesn't move him faces the way its last moving part left him.
  function facingFrom(motion, u) {
    const m = motion.at(u);
    if (m && m.facing != null) return m.facing;
    if (motion.parts && m && m.part != null) for (let i = m.part - 1; i >= 0; i--) { const q = motion.parts[i].at(1); if (q && q.facing != null) return q.facing; }
    return null;
  }
  function facingAt(solved, who, story) {
    let best = null;
    for (const e of solved.events) {
      if ((e.actor !== who && e.mover !== who) || e.start > story || !e.motion || !e.motion.at || (e.layer || "body") !== "body") continue;
      if (best && e.start < best.start) continue;
      const u = Math.min(1, Math.max(0, (story - e.start) / Math.max(1e-9, e.end - e.start)));
      const f = facingFrom(e.motion, u);
      if (f != null && !(e.law === "fall")) best = { start: e.start, facing: f };
    }
    return best ? best.facing : null;
  }
  // The events under way for a character, by layer, each { event, u }.
  const now = (solved, who, story) => Events.at(solved, who, story);
  const state = (solved, machine, story) => Events.stateAt(solved, machine, story);
  const pos = (solved, who, story) => Events.positionAt(solved, who, story);
  // The distance walked along a path law at u (for planted feet), or 0.
  function walked(e, u) {
    const m = e.motion;
    if (!m) return 0;
    if (m.distanceAt) return m.distanceAt(u);
    const q = m.at(u);
    return q && q.distance != null ? q.distance : 0;
  }
  // Which law of a seq is under way at u, and its own u.
  function partAt(e, u) {
    if (!e.motion || !e.motion.parts) return { law: e.law, local: u, index: 0, args: e.args || {} };
    const q = e.motion.at(u), i = q.part || 0, P = e.motion.parts, L = e.motion.length;
    let t0 = 0;
    for (let k = 0; k < i; k++) t0 += P[k].length;
    const local = P[i].length > 0 ? M.clamp((u * L - t0) / P[i].length, 0, 1) : 1;
    const def = (e.parts || [])[i] || {};
    return { law: def.law || (P[i].track ? "walk" : "written"), local, index: i, args: def.args || {}, motion: P[i], count: P.length };
  }

  // ---- where things are, for eyelines and hands ----

  // A thing's middle (world point), from the stage's boxes.
  function middleOf(solved, name, story) {
    const b = Stage.bounds(solved, name, story);
    return b ? Stage.centreOf(b) : null;
  }
  // Named targets a gesture looks at or reaches for: a world point.
  function target(solved, name, story) {
    if (!name) return null;
    const m = FloorPlan.marks;
    if (name === "dog head" || name === "dog") { const b = Stage.bounds(solved, "dog", story), c = Stage.centreOf(b), f = facingAt(solved, "dog", story), d = f == null ? [0, 0] : dirOf(f); return [c[0] + d[0] * 0.3, b.y1 - 0.08, c[2] + d[1] * 0.3]; }
    if (name === "cat head" || name === "cat") { const b = Stage.bounds(solved, "cat", story), c = Stage.centreOf(b); return [c[0], b.y1, c[2]]; }
    if (name === "wife" || name === "robot") { const p = pos(solved, name, story); return [p[0], 1.2, p[1]]; }
    if (name === "tree") { const t = Stage.treeAt(solved, story); return t.base.map((v, k) => (v + t.tip[k]) / 2); }
    if (name === "tree tip") { const t = Stage.treeAt(solved, story); return t.tip; }
    if (name === "tree base") { const t = Stage.treeAt(solved, story); return t.base; }
    if (name === "tree top") { const t = Stage.treeAt(solved, story); return [t.tip[0], t.tip[1] - 0.4, t.tip[2]]; }
    if (name === "door") return [12.6, 1.0, 16.0];
    if (name === "house") return [12.6, 2.0, 16.0];
    if (name === "stand") return [m.stand[0], 0.12, m.stand[1]];
    if (name === "box") return [m.box[0], 0.2, m.box[1]];
    if (name === "pan") return [8.3, 0.45, 25.45];
    if (name === "oven") return [8.3, 0.5, 25.3];
    if (name === "counter") return [10.88, 0.95, 25.5];
    if (name === "fridge") return [6.85, 1.1, 21.4];
    if (name === "table") return [7.5, 0.8, 22.35];
    if (name === "kitchen") return [9.0, 1.0, 24.5];
    if (name === "arch") return [13.6, 1.0, 17.8];
    if (name === "shards") return [17.5, 0.0, 23.6];
    if (name === "side table") return [13.95, 0.62, 23.15];
    if (name === "heap" || name === "netting") return middleOf(solved, "netting", story) || null;
    if (name === "hooks") return [18.4, 2.0, 24.2];
    if (m[name]) return [m[name][0], 0.5, m[name][1]];
    const b = middleOf(solved, name, story);
    if (b) return b;
    throw new Error(`poses: no target "${name}"`);
  }
  const facingTo = (from, W) => norm2([W[0] - from[0], W[2] - from[1]]);

  // ---- the robot and his wife ----

  const ROBOT_BODY = {
    standing: () => ({}),
    crouched: () => ({ hip: 30, lean: 0.35, feet: [{ dx: -14, lift: 0 }, { dx: 14, lift: 0 }] }),
    sitting: () => ({ hip: 14, lean: -0.15, feet: [{ dx: 40, lift: 0 }, { dx: 44, lift: 0 }], hands: [{ local: true, x: -24, y: -2 }, { local: true, x: -20, y: -2 }] }),
    lying: () => ({ tilt: -Math.PI / 2 + 0.05 }),
    tangled: () => ({ feet: [{ dx: -3, lift: 0 }, { dx: 3, lift: 0 }], hands: [{ local: true, x: 6, y: -60 }, { local: true, x: 8, y: -58 }] }),
  };
  const MOODS = { hasty: "calm", frustrated: "cross", resourceful: "calm", sheepish: "glum", content: "calm" };
  function basePose(movie, more = {}) {
    return { x: BASE, facing: 1, turn: 1, hip: 52, lean: 0, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }], hands: [null, null], tilt: 0, steam: 0, mood: "calm", time: movie, ...more };
  }
  // Walking feet for a path law: planted by the distance walked.
  const GAIT = { walk: { stride: 26, lift: 7 }, run: { stride: 40, lift: 12, lean: 0.22 }, tiptoe: { stride: 12, lift: 3, hip: 4 }, carry: { stride: 22, lift: 5 }, drag: { stride: 20, lift: 5 }, trot: { stride: 30, lift: 8 }, gallop: { stride: 40, lift: 12 } };
  function step(pose, gait, march = false) {
    const g = GAIT[gait] || GAIT.walk, w = M.walkFeet(pose.x, g.stride, march ? g.lift * 2 : g.lift, 1);
    pose.feet = w.feet; pose.hip += w.bob + (g.hip || 0); pose.lean += g.lean || 0;
    pose.armSwing = Math.sin((pose.x / g.stride) * Math.PI) * (gait === "run" ? 1.6 : 1);
  }

  // The spec stage.js draws for the robot (or, with `wife`, for her):
  // { a, pose, items, tool, extras, captions, hidden }.
  function person(solved, who, story, movie) {
    const out = { who, items: [], extras: {}, captions: [], says: [] };
    const placeM = who === "robot" ? "robot place" : "wife place";
    if (who === "robot" && state(solved, placeM, story) === "in the cab") {
      out.hidden = true;
      const b = now(solved, who, story).body, g = b && Gestures.of(b.event);
      if (g && g.stub) out.captions.push({ text: g.stub, id: b.event.id });
      return out;
    }
    const layers = now(solved, who, story), body = layers.body || null, head = layers.head || null, face = layers.face || null;
    const p = pos(solved, who, story);
    const f = facingAt(solved, who, story);
    let dir = f == null ? (who === "wife" ? [0, -1] : [1, 0]) : dirOf(f);
    let dist = 0;
    const bodyState = who === "robot" ? state(solved, "robot body", story) : "standing";
    const mood = who === "robot" ? Mood.at(solved, story) : null;
    const pose = basePose(movie, ROBOT_BODY[bodyState] ? ROBOT_BODY[bodyState]() : {});
    if (who === "wife") Object.assign(pose, { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true });
    // Neutral by default: frustrated, he frowns (and steams, and sags) only
    // at a setback, for its length and Story.faces.frownFor after it.
    const frown = mood === "frustrated" && atSetback(solved, story);
    if (mood && (mood !== "frustrated" || frown)) {
      const man = Mood.manner(mood, movie, body ? body.u : null);
      pose.mood = MOODS[mood];
      pose.hip -= man.hipDrop * 40 + man.sigh * 3;
      pose.headTilt = man.headTilt + man.headDown * 0.6;
      pose.lean += man.jerk;
      if (man.steam) pose.steam = 0.7;
      if (mood === "sheepish") pose.droop = 0.7;
    }
    // The body event: a path law walks him; any other gesture comes from the table.
    let ges = null, ctx = null;
    if (body) {
      const e = body.event, u = body.u, part = partAt(e, u);
      ges = Gestures.of(e);
      const path = Laws.PATH_LAWS.includes(part.law) && part.law !== "leap" && part.law !== "roll";
      if (path) { dist = walked(e, u); if (part.args.backward || (e.args && e.args.backward)) dist = -dist; }
      ctx = { solved, story, movie, e, u, part, who, pose, out, p, dir, path, ges };
    }
    // The way he faces: toward a gesture's target when it has one and he
    // isn't walking, else along his path.
    const look = (ges && ges.look) || null;
    if (look && !(ctx && ctx.path && !ges.lookWhileWalking)) { const W = target(solved, typeof look === "function" ? look(ctx) : look, story); if (W) dir = facingTo(p, W); }
    // A head event's look turns him to it too, if he is standing still.
    const hg = head ? Gestures.of(head.event) : null;
    if (hg && hg.look && !(ctx && ctx.path)) { const W = target(solved, hg.look, story); if (W) dir = facingTo(p, W); }
    // So does a face event's (his smile, turned to the thumping tail).
    const fl = face ? Gestures.of(face.event) : null;
    if (fl && fl.look && !(ctx && ctx.path)) { const W = target(solved, fl.look, story); if (W) dir = facingTo(p, W); }
    // Turning to a new way as a still event starts: narrowed through the
    // turn (the old card's `turn`), so the flip of his facing doesn't pop.
    if (body && story - body.event.start < TURN && !(ctx && ctx.path)) {
      const f0 = facingAt(solved, who, body.event.start - 0.01);
      if (f0 != null) {
        const d0 = dirOf(f0), k = (story - body.event.start) / TURN;
        if (d0[0] * dir[0] + d0[1] * dir[1] < 0.3) { pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k))); if (k < 0.5) dir = d0; }
      }
    }
    out.a = frame(p, dir, dist);
    pose.x = out.a.X0;
    // His feet step by the distance walked: planted, once his x is set.
    if (ctx && ctx.path) step(pose, ctx.part.law, ges && ges.march);
    if (ctx) { ctx.a = out.a; ctx.dir = dir; }
    // Carried things by state (his hands, his chest, his back).
    personItems(solved, who, story, movie, out, pose);
    if (ctx && ges && ges.g) {
      const fn = PERSON[ges.g];
      if (!fn) throw new Error(`poses: no gesture "${ges.g}" (event ${ctx.e.id})`);
      fn(ctx, ges);
    }
    if (ctx && ges && ges.stub && (ges.stubPart == null || ctx.part.index === ges.stubPart)) out.captions.push({ text: ges.stub, id: ctx.e.id });
    if (head) {
      const hc = { solved, story, movie, e: head.event, u: head.u, who, pose, out, p, dir, a: out.a, ges: hg };
      if (hg && hg.g) { const fn = PERSON[hg.g]; if (!fn) throw new Error(`poses: no gesture "${hg.g}" (event ${head.event.id})`); fn(hc, hg); }
      if (hg && hg.stub) out.captions.push({ text: hg.stub, id: head.event.id });
    }
    for (const l of [face, layers.voice]) { const fg = l && Gestures.of(l.event); if (fg && fg.g) PERSON[fg.g]({ solved, story, movie, e: l.event, u: l.u, who, pose, out, p, dir, a: out.a, ges: fg }, fg); }
    // His first smile is 8.11's, and he keeps it: never before.
    // Beaming for good from then: the brows soft, never the cross squint.
    // A mild smile at the moments a gesture asks for one (Story.faces.mild),
    // unless the moment is a strain.
    if (who === "robot" && [body, head, face].some((l) => l && (Gestures.of(l.event) || {}).smile === "mild") && pose.mood !== "cross" && pose.mood !== "strain") pose.smile = true;
    if (who === "robot" && mood === "content" && story >= Gestures.smileFrom(solved)) { pose.smile = true; pose.beam = true; if (pose.mood === "cross" || pose.mood === "strain") pose.mood = "calm"; }
    out.pose = pose;
    return out;
  }

  // Whether `story` is at one of his setbacks: an event raising a problem
  // of his, or a failed attempt at one, from its start to Story.faces.frownFor
  // after its end.
  const setbackCache = new WeakMap();
  function atSetback(solved, story) {
    if (!setbackCache.has(solved)) {
      const own = (p) => p != null && Story.problems[p] && Story.problems[p].owner === "robot";
      setbackCache.set(solved, solved.events.filter((e) => own(e.problem) || (own(e.attempts) && e.solves !== e.attempts)));
    }
    return setbackCache.get(solved).some((e) => story >= e.start && story <= e.end + Story.faces.frownFor);
  }

  // What he (or she) carries, from the machines' states.
  function personItems(solved, who, story, movie, out, pose) {
    if (who === "robot") {
      for (const name of Story.ornaments) {
        const s = state(solved, name, story);
        if (s === "in his hand") out.items.push({ kind: "orn", name, hand: 1 });
        else if (s === "stuck to him") out.items.push({ kind: "orn", name, spot: { red: "chest", purple: "brow", blue: "belly" }[name] || "chest" });
        else if (s === "dangling from his back") out.items.push({ kind: "orn", name, spot: "back", swing: 3 * Math.sin(movie * 5) });
        else if (s === "held up") out.items.push({ kind: "orn", name, hand: 1, up: true });
      }
      const sc = state(solved, "scissors", story);
      if (sc === "in his hand" || sc === "bent") out.tool = { kind: sc === "bent" ? "bent" : "scissors", open: 0.3 };
      if (state(solved, "shears", story) === "in his hands") out.tool = { kind: "shears", open: 0.3 };
      const net = state(solved, "netting", story);
      if (net === "in his hands") out.extras.netInHand = 0.7;
      if (net === "on him") out.extras.bag = { u: 1, slip: 0 };
      if (state(solved, "magnetism", story) === "on") out.extras.dial = 1;
      else if (story >= Gestures.firstSwitch(solved)) out.extras.dial = 0;
      if (state(solved, "chest plate", story) === "glowing") out.extras.glow = 0.6 + 0.4 * Math.sin(movie * 6);
      for (const b of ["book 1", "book 2"]) if (state(solved, b, story) === "in his hand") out.items.push({ kind: "book", n: b === "book 1" ? 0 : 1 });
      const mitts = state(solved, "mitts", story);
      if (mitts === "on his hands") pose.mitts = true;
      if (state(solved, "turkey", story) === "in his mitts") out.items.push({ kind: "turkey" });
      out.boxInHands = false;
    } else {
      // Her ornaments ride in her far hand, so the near one is free to
      // reach (the pluck off his back); in a hang, the one she hangs next is
      // in her near hand, the one that goes up to the hook. Two never share
      // a hand, so each keeps its colour.
      const b = now(solved, "wife", story).body, bg = b && Gestures.of(b.event);
      const next = bg && bg.g === "hang" ? hungBy(solved, b.event).find((n) => state(solved, n, story) === "in her hand") : null;
      for (const name of Story.ornaments) if (state(solved, name, story) === "in her hand") out.items.push({ kind: "orn", name, hand: name === next ? 1 : 0 });
      const mitts = state(solved, "mitts", story);
      if (mitts === "on her hands") pose.mitts = true;
      if (mitts === "in her hands") out.items.push({ kind: "mitts" });
      if (state(solved, "plate", story) === "in her hand") out.items.push({ kind: "plate" });
    }
  }

  // Hand helpers (pixels in his plane).
  const handTo = (c, W, i = 1) => { const q = toPx(c.a, W); c.pose.hands[i] = q; return q; };
  const local = (x, y) => ({ local: true, x, y });
  const hipsHands = (pose) => { pose.hands = [local(-6, -pose.hip - 2), local(-6, -pose.hip - 2)]; };

  // The k-th ornament an event hangs, and its hook (world).
  function hungBy(solved, e) {
    return (e.moves || []).filter((m) => Story.ornaments.includes(m.machine) && (m.to === "hung high" || m.to === "hung low")).map((m) => m.machine);
  }

  // The gestures. Each sets the pose (and items, extras) from the event's u.
  const PERSON = {
    idle() {},
    // Arms round the carried tree's middle, or his hands on its held end.
    carry(c) {
      const t = Stage.treeAt(c.solved, c.story), mid = t.base.map((v, k) => (v + t.tip[k]) / 2);
      const d = norm2([t.tip[0] - t.base[0], t.tip[2] - t.base[2]]);
      handTo(c, [mid[0] + d[0] * 0.18, mid[1] + 0.05, mid[2] + d[1] * 0.18], 0);
      handTo(c, [mid[0] - d[0] * 0.18, mid[1], mid[2] - d[1] * 0.18], 1);
      c.pose.lean += 0.05;
    },
    push(c, g) {
      const t = Stage.treeAt(c.solved, c.story), end = g.end === "base" ? t.base : t.tip;
      handTo(c, [end[0], end[1] + 0.1, end[2]], 0); handTo(c, [end[0], end[1], end[2]], 1);
      c.pose.lean += 0.25 + (g.strain ? 0.1 * Math.sin(c.movie * 9) : 0);
      if (g.strain) c.pose.mood = "strain";
    },
    pull(c) {
      const t = Stage.treeAt(c.solved, c.story);
      handTo(c, [t.tip[0], t.tip[1] + 0.05, t.tip[2]], 0); handTo(c, [t.tip[0], t.tip[1], t.tip[2]], 1);
      c.pose.lean -= 0.15;
    },
    // 1.8's last part: hands on the bundle in the bed, pulling it out.
    slide(c) {
      if (c.part.index === 0) return;
      const t = Stage.treeAt(c.solved, c.story), w = c.part.local;
      handTo(c, [t.base[0], t.base[1] + 0.1, t.base[2]], 0); handTo(c, [t.base[0], t.base[1], t.base[2]], 1);
      c.pose.lean = -0.2 * Math.sin(Math.PI * w); c.pose.mood = "strain";
    },
    look(c, g) { c.pose.headTilt = (c.pose.headTilt || 0) + (g.up ? -0.35 : g.down ? 0.35 : 0) * bump(c.u, 0, 1.2); },
    setdown(c) {
      const k = Math.sin(Math.PI * Math.min(1, c.u * 1.1));
      c.pose.hip -= 18 * k; c.pose.lean += 0.35 * k;
      PERSON.carry(c);
    },
    // Crouched, his near hand patting a head (the dog's, the cat's).
    pat(c, g) {
      if (c.part && c.part.count > 1 && c.part.index === 0) return;
      const W = target(c.solved, g.on || "dog head", c.story);
      // Out of his reach where the story puts them: the pat is captioned.
      const who = (g.on || "dog head").split(" ")[0], B = pos(c.solved, who, c.story);
      if (Math.hypot(B[0] - c.p[0], B[1] - c.p[1]) > REACH && !c.out.captions.some((x) => x.id === c.e.id)) c.out.captions.push({ text: c.e.name, id: c.e.id, far: true });
      if (!g.standing) Object.assign(c.pose, { hip: 30, lean: 0.35, feet: [{ dx: -14, lift: 0 }, { dx: 14, lift: 0 }] });
      const pat = g.scratch ? 0.03 * Math.sin(c.movie * 22) : 0.05 * Math.abs(Math.sin(c.movie * 7));
      handTo(c, [W[0], W[1] + 0.06 + pat, W[2]], 1);
    },
    tug(c, g) {
      const W = target(c.solved, g.at || "tree tip", c.story), m = c.e.motion.at(c.u), s = m.strain || 0;
      handTo(c, [W[0], W[1] + 0.04, W[2]], 0); handTo(c, W, 1);
      c.pose.lean += (g.push ? 0.3 + 0.15 * s : -0.1 - 0.25 * s); c.pose.mood = c.pose.mood === "cross" ? "cross" : "strain";
      if (g.crouch) { c.pose.hip = 34; c.pose.feet = [{ dx: -14, lift: 0 }, { dx: 14, lift: 0 }]; }
      if (g.tool) c.out.tool = { kind: g.tool === "bent" && c.u > 0.8 ? "bent" : g.tool, open: 0.15 + 0.6 * (1 - s), at: W };
      if (g.steam) c.pose.steam = 1;
    },
    // He opens the hatch in his chest and takes the scissors out.
    hatch(c, g) {
      c.out.extras.hatch = bump(c.u, 0, 1.4);
      const chest = Robot.spot(c.pose, G, "chest");
      c.pose.hands[1] = { x: chest.x + 4, y: chest.y + 4 + 6 * Math.sin(Math.PI * c.u) };
      if (g.drop && c.u > 0.5) c.out.tool = null;
    },
    fume(c) {
      c.pose.steam = 1; c.pose.mood = "cross";
      c.pose.hands = [local(4, -c.pose.hip - 8), local(8, -c.pose.hip - 6)];
      c.pose.feet[1] = { dx: 7, lift: 10 * Math.abs(Math.sin(c.u * Math.PI * 3)) };
    },
    toss(c) {
      const k = M.smooth(Math.min(1, c.u / 0.6));
      c.pose.hands[1] = local(M.lerp(14, -24, k), M.lerp(-c.pose.hip - 10, -c.pose.hip - 92, k));
      if (c.u > 0.6) {
        c.out.tool = null;
        const v = (c.u - 0.6) / 0.4, from = toWorld(c.a, { x: c.a.X0 - 24, y: G - c.pose.hip - 92 }), to = Stage.centreOf(Stage.bounds(c.solved, "scissors", c.e.end));
        c.out.extras.flying = { kind: "bent", w: [M.lerp(from[0], to[0], v), M.lerp(from[1], 0.05, v) + 0.5 * Math.sin(Math.PI * v), M.lerp(from[2], to[2], v)], spin: v * 9 };
      }
    },
    // 1.25: a hand to his chin, a thought bubble of the shears in the truck.
    think(c) {
      c.pose.hands[1] = local(18, -c.pose.hip - 40); c.pose.headTilt = (c.pose.headTilt || 0) - 0.15; c.pose.mood = "puzzled";
      if (c.u > 0.15) c.out.extras.thought = "shears";
    },
    fall(c, g) {
      const m = c.e.motion.at(c.u);
      // Away from what flung him: backward, the way the slide goes.
      c.pose.tilt = -m.angle; c.pose.hands = [local(-10, -c.pose.hip - 70), local(14, -c.pose.hip - 76)];
      c.pose.feet[1] = { dx: 10, lift: 18 * Math.sin(Math.min(1, c.u * 2) * Math.PI / 2) };
      if (g.log) c.pose.hands = [local(6, -60), local(8, -58)];
      if (c.u > 0.55 && g.stars) c.out.extras.stars = true;
    },
    situp(c, g) {
      const k = M.smooth(c.u);
      if (g.dazed) c.out.extras.stars = true;
      // The sitting pose, tipped back on the lawn and rocking up.
      Object.assign(c.pose, ROBOT_BODY.sitting());
      c.pose.tilt = M.lerp(-1.25, 0, k);
    },
    getup(c) {
      const k = M.smooth(c.u);
      Object.assign(c.pose, { hip: M.lerp(14, 52, k), lean: M.lerp(0.5, 0, k) * Math.sin(Math.PI * Math.min(1, c.u * 1.5)), feet: [{ dx: M.lerp(20, -7, k), lift: 0 }, { dx: M.lerp(26, 7, k), lift: 0 }], hands: [null, null] });
    },
    shove(c, g) {
      const W = target(c.solved, g.at || "door", c.story), k = bump(c.u, 0, 1);
      handTo(c, [W[0], 1.1, W[2]], 0); handTo(c, [W[0], 1.0, W[2]], 1);
      c.pose.lean += 0.3 * k;
    },
    idea(c) { c.out.extras.idea = c.u; c.pose.mood = "puzzled"; c.pose.hands[1] = local(18, -c.pose.hip - 40); },
    bulb(c) { c.pose.mood = "aha"; c.out.extras.bulb = true; },
    palm(c) {
      const k = bump(c.u, 0, 1.25);
      c.pose.hands[1] = local(M.lerp(10, 22, k), M.lerp(-c.pose.hip + 4, -c.pose.hip - 76, k)); c.pose.palm = k > 0.6;
      c.pose.headTilt = (c.pose.headTilt || 0) + 0.25 * k;
    },
    // Thumbing the slider on his forearm: the panel up in front of him.
    dial(c, g) {
      const k = g.off ? 1 - M.smooth(M.clamp((c.u - 0.2) / 0.6, 0, 1)) : M.smooth(M.clamp((c.u - 0.2) / 0.6, 0, 1));
      c.pose.hands[1] = local(26, -c.pose.hip - 30);
      c.pose.dial = k; c.out.extras.dial = null;
      c.pose.headTilt = (c.pose.headTilt || 0) + 0.3;
      if (g.cup) c.pose.hands[0] = local(16, -c.pose.hip - 14);
    },
    // His palm out low: the shears come up into it (2.16b).
    catch(c) { c.pose.hands[1] = local(22, -c.pose.hip - 6); c.pose.palm = true; c.pose.headTilt = (c.pose.headTilt || 0) + 0.3; },
    // 2.16c: the shears into his hatch, then the netting gathered up.
    stow(c) {
      if (c.part.index === 0) {
        const w = c.part.local;
        c.out.extras.hatch = bump(w, 0, 1);
        const chest = Robot.spot(c.pose, G, "chest");
        if (w < 0.5) c.pose.hands[1] = { x: chest.x + 4, y: chest.y + 2 }; else { c.out.tool = null; Object.assign(c.pose, { hip: 52 - 20 * bump(w, 0.4, 1.1), lean: 0.4 * bump(w, 0.4, 1.1) }); c.pose.hands[1] = local(22, -8 - 40 * (1 - bump(w, 0.4, 1.1))); }
      }
    },
    // Bagging the tree from its base: his hands on the netting's front edge.
    bag(c, g) {
      if (c.part.index === 0) return;
      const t = Stage.treeAt(c.solved, c.story), w = c.part.local, f = M.clamp(w * 0.66, 0, 0.66);
      const at = t.base.map((v, k) => v + (t.tip[k] - v) * f);
      handTo(c, [at[0], at[1] + 0.25, at[2]], 0); handTo(c, [at[0], at[1] + 0.05, at[2]], 1);
      c.pose.hip = 40; c.pose.lean = 0.3 + (g.strain ? 0.08 * Math.sin(c.movie * 8) : 0); if (g.strain) c.pose.mood = "strain";
      c.out.extras.netInHand = Math.max(0.15, 0.7 * (1 - w));
    },
    thumb(c, g) {
      if (c.part && c.part.count > 1 && c.part.index === 0) return;
      const k = ramp(c.u, 0, 0.3);
      c.pose.hands[1] = local(M.lerp(4, 24, k), M.lerp(-c.pose.hip, -c.pose.hip - 62, k)); c.pose.thumb = k > 0.6;
      if (g.cheer) c.pose.mood = "calm";
    },
    hop(c) { c.out.lift = 14 * Math.abs(Math.sin(c.u * Math.PI * 2)); },
    blink(c) { c.pose.blink = Math.sin(c.movie * 9) > 0.5; },
    wriggle(c) {
      const k = c.u;
      c.out.extras.bag = { u: 1, slip: M.smooth(k) };
      c.pose.tilt = M.lerp(-0.5, 0, M.smooth(k)) + 0.12 * Math.sin(c.movie * 14) * (1 - k);
      Object.assign(c.pose, { hip: M.lerp(20, 52, M.smooth(k)) });
    },
    // 2.29: the knot first (hands at the tip, twisting), a dust of the hands, then the walk.
    tie(c) {
      if (c.part.index === 0) {
        const w = c.part.local, t = Stage.treeAt(c.solved, c.story);
        if (w < 0.6) { handTo(c, [t.tip[0], t.tip[1] + 0.05 + 0.04 * Math.sin(c.movie * 16), t.tip[2]], 0); handTo(c, t.tip, 1); c.pose.hip = 36; c.pose.lean = 0.4; }
        else { const d = Math.sin(c.movie * 26) * 5; c.pose.hands = [local(14 + d, -c.pose.hip - 24), local(16 - d, -c.pose.hip - 20)]; }
      }
    },
    heel(c) { c.pose.feet[1] = { dx: M.lerp(7, -26, bump(c.u, 0, 1)), lift: 26 * bump(c.u, 0, 1) }; PERSON.carry(c); },
    // 3.10: on to the stand, then hands on the trunk, raising it, then
    // crouched at the stand turning the screws.
    raise(c) {
      if (c.part.index === 0) return;
      const w = c.part.local, t = Stage.treeAt(c.solved, c.story);
      if (w < 0.45) { const q = t.base.map((v, k) => v + (t.tip[k] - v) * 0.4); handTo(c, q, 0); handTo(c, [q[0], q[1] - 0.15, q[2]], 1); c.pose.lean = 0.2; }
      else { Object.assign(c.pose, { hip: 26, lean: 0.45, feet: [{ dx: -14, lift: 0 }, { dx: 14, lift: 0 }] }); const S = target(c.solved, "stand", c.story), a = c.movie * 10; handTo(c, [S[0] + 0.12 * Math.cos(a), 0.16 + 0.05 * Math.sin(a), S[2] + 0.12 * Math.sin(a)], 1); }
    },
    stagger(c) { c.pose.tilt = 0.35 * Math.sin(c.u * Math.PI * 2.5) * (1 - c.u); c.pose.hands = [local(-20, -c.pose.hip - 80), local(26, -c.pose.hip - 84)]; },
    finger(c, g) {
      if (g.rights && c.u < 0.4) { const B = target(c.solved, "box", c.story); handTo(c, B, 1); c.pose.hip = 34; c.pose.lean = 0.45; return; }
      c.pose.hands[1] = local(26, -c.pose.hip - 52); c.pose.finger = 0.45 * Math.sin(c.movie * 12); c.pose.mood = "cross";
      if (g.held) c.pose.hands[0] = local(20, -c.pose.hip - 46);
    },
    // Up to the stand, pushing it back upright.
    shoveTree(c) {
      if (c.part.index === 0) return;
      const t = Stage.treeAt(c.solved, c.story), q = t.base.map((v, k) => v + (t.tip[k] - v) * 0.45);
      handTo(c, q, 0); handTo(c, [q[0], q[1] - 0.1, q[2]], 1); c.pose.lean = 0.3;
    },
    // 3.22: the walk there, a pick-up at the side table, the walk back.
    books(c) { if (c.part.index === 1) { const W = target(c.solved, "side table", c.story); handTo(c, W, 1); c.pose.lean = 0.25; } },
    // Crouched at the stand, a book under its foot.
    wedge(c, g) {
      Object.assign(c.pose, { hip: 24, lean: 0.5, feet: [{ dx: -14, lift: 0 }, { dx: 14, lift: 0 }] });
      const S = target(c.solved, "stand", c.story), k = ramp(c.u, 0.3, 0.8);
      handTo(c, [S[0], M.lerp(0.4, 0.06, k), S[2]], 1);
      if (g.lift) handTo(c, [S[0], 0.5 + 0.08 * Math.sin(c.movie * 5), S[2]], 0);
    },
    // A hang: into the box, up to the hook, a step back.
    hang(c, g) {
      let m = c.e.motion.at(c.u), index = 0;
      if (c.part && c.part.count > 1) { if (c.part.law !== "hang") return; m = c.part.motion.at(c.part.local); }
      if (m.between != null) { c.pose.hip -= 4 * Math.sin(Math.PI * m.between); return; }
      const names = hungBy(c.solved, c.e), name = names[(m.hang || 1) - 1];
      if (!name) return;
      const hook = middleOf(c.solved, name, c.e.end + 0.01) || target(c.solved, "tree", c.story);
      const box = c.who === "robot" ? target(c.solved, "box", c.story) : null, ph = m.phase;
      if (box && ph < 0.3 && !g.noBox) {
        const k = bump(ph, 0, 0.3);
        Object.assign(c.pose, { hip: 52 - 18 * k, lean: 0.45 * k });
        handTo(c, [M.lerp(c.p[0], box[0], k), M.lerp(0.9, box[1] + 0.1, k), M.lerp(c.p[1], box[2], k)], 1);
      } else {
        const k = ph < 0.6 ? ramp(ph, 0.25, 0.6) : 1 - ramp(ph, 0.7, 1);
        handTo(c, [hook[0], hook[1] + 0.08, hook[2]], 1);
        c.pose.hands[1] = { x: M.lerp(c.a.X0 + 14, c.pose.hands[1].x, k), y: M.lerp(G - c.pose.hip - 40, c.pose.hands[1].y, k) };
        if (g.high || hook[1] > 1.4) { c.pose.hip += 5 * k; c.pose.feet = c.pose.feet.map((f) => ({ ...f, lift: 4 * k })); }
        if (g.close) c.pose.lean += 0.2 * k;
      }
      if (g.crouchLast && m.hang === names.length) Object.assign(c.pose, { hip: 30, lean: 0.35 });
    },
    // 4.6: up at his brow, cross-eyed, then down at his chest and belly.
    // His eye rolls up and in at the purple on his brow, then down at his chest.
    crossEyed(c) { c.pose.headTilt = c.u < 0.45 ? -0.45 * bump(c.u, 0, 0.9) : 0.4 * bump(c.u, 0.4, 1.0); c.pose.mood = c.u < 0.45 ? "aha" : "puzzled"; c.pose.eyeAt = c.u < 0.45 ? "up" : "down"; },
    // 4.7: he looks at the lit panel on his forearm; a slow palm at the end.
    plate(c) {
      if (c.u < 0.6) { c.pose.hands[1] = local(26, -c.pose.hip - 30); c.pose.dial = 1; c.out.extras.dial = null; c.pose.headTilt = (c.pose.headTilt || 0) + 0.35; c.pose.hands[0] = local(8, -c.pose.hip - 6); }
      else PERSON.palm({ ...c, u: (c.u - 0.6) / 0.4 });
    },
    cup(c) { c.pose.hands[0] = local(18, -c.pose.hip - 14); c.pose.headTilt = (c.pose.headTilt || 0) + 0.3; },
    // 5.4: he leans over the box and sighs.
    sigh(c) { const k = bump(c.u, 0, 1); c.pose.lean += 0.35 * k; c.pose.hip -= 6 * k; c.pose.headTilt = (c.pose.headTilt || 0) + 0.3 * k; },
    // 5.10: backing out from under the branches, crouched, rising at the end.
    backOut(c) {
      const w = c.part.index === 0 ? c.part.local : 1, k = c.part.index === 0 ? 0 : ramp(c.part.local, 0, 1);
      Object.assign(c.pose, { hip: M.lerp(32, 52, k), lean: M.lerp(0.4, 0, k) });
      void w;
    },
    // 5.11: the empty box in his hands to the side table.
    boxCarry(c) {
      c.out.boxInHands = true;
      c.pose.hands = [local(22, -c.pose.hip - 20), local(26, -c.pose.hip - 16)];
      if (c.part.index === 0 && c.part.local < 0.18) { const k = bump(c.part.local, 0, 0.36); c.pose.hip -= 18 * k; c.pose.lean += 0.4 * k; }
    },
    // Into the oven for the pan, bare-handed (6.3), and the strain (6.4).
    grab(c) { if (c.part.index === 0) return; const W = target(c.solved, "pan", c.story); handTo(c, W, 0); handTo(c, W, 1); Object.assign(c.pose, { hip: 36, lean: 0.4 }); },
    strain(c, g) {
      const W = target(c.solved, "pan", c.story), m = c.e.motion.at(c.u), s = m.strain || 0;
      handTo(c, [W[0], W[1] + 0.05 * s, W[2]], 0); handTo(c, [W[0], W[1] + 0.05 * s, W[2]], 1);
      Object.assign(c.pose, { hip: 36, lean: 0.4 - 0.2 * s, mood: g.mitts ? "strain" : "cross" });
      if (!g.mitts) { c.pose.steam = 1; if (m.pull % 2 === 0 && s > 0.5) c.pose.hands = [local(10, -c.pose.hip - 30 - 30 * s), local(14, -c.pose.hip - 34 - 30 * s)]; }
    },
    // 6.13: up out of the oven with it, both mitts.
    lift(c) {
      const W = target(c.solved, "pan", c.story), k = M.smooth(c.u), y = M.lerp(W[1], 1.0, k);
      const q = [M.lerp(W[0], c.p[0] + c.dir[0] * 0.35, k), y, M.lerp(W[2], c.p[1] + c.dir[1] * 0.35, k)];
      handTo(c, q, 0); handTo(c, q, 1); c.pose.hip = M.lerp(36, 52, k); c.pose.lean = M.lerp(0.4, 0, k);
      c.out.extras.turkeyAt = q;
    },
    carryTurkey(c) { c.pose.hands = [local(22, -c.pose.hip - 30), local(24, -c.pose.hip - 28)]; c.pose.headTilt = (c.pose.headTilt || 0) + 0.3; },
    setTurkey(c) {
      const W = target(c.solved, "counter", c.story), k = M.smooth(Math.min(1, c.u / 0.5));
      handTo(c, [M.lerp(c.p[0] + c.dir[0] * 0.3, W[0], k), M.lerp(1.0, W[1] + 0.05, k), M.lerp(c.p[1] + c.dir[1] * 0.3, W[2], k)], 0);
      c.pose.hands[1] = c.pose.hands[0];
      if (c.u < 0.5) c.out.extras.turkeyAt = toWorld(c.a, c.pose.hands[1]);
      c.pose.headTilt = (c.pose.headTilt || 0) + 0.25 * bump(c.u, 0.6, 1);
    },
    // 7.5a: stopped dead, arms out.
    stop(c) { c.pose.hands = [local(-14, -c.pose.hip - 30), local(30, -c.pose.hip - 30)]; },
    // 7.8a: the walk, a stoop for the stray, and up with it.
    pickUp(c) { if (c.part.index === 1) { const k = bump(c.part.local, 0, 1); Object.assign(c.pose, { hip: 52 - 22 * k, lean: 0.5 * k }); c.pose.hands[1] = local(24, -8 - 30 * (1 - k)); } },
    // 7.8: the lecture: the stray held up, a wagging finger, steam.
    lecture(c) { c.pose.hands[1] = local(28, -c.pose.hip - 56); c.pose.hands[0] = local(24, -c.pose.hip - 50); c.pose.finger = 0.45 * Math.sin(c.movie * 12); c.pose.mood = "cross"; c.pose.steam = 0.8; },
    nod(c) { c.pose.headTilt = (c.pose.headTilt || 0) + 0.3 * Math.abs(Math.sin(c.u * Math.PI * 2)); },
    smile() {},
    lowered(c) { c.pose.hands[1] = local(18, -c.pose.hip - 10); },
    // ---- hers ----
    reach(c, g) {
      const W = target(c.solved, g.at || "door", c.story), k = bump(c.u, 0, 1.2);
      const q = toPx(c.a, W);
      c.pose.hands[1] = { x: M.lerp(c.a.X0 + 4, q.x, k), y: M.lerp(G - 50, q.y, k) };
      c.pose.lean += 0.12 * k;
      if (g.low) c.pose.hip -= 16 * k;
    },
    wave(c) { if (c.part.index === 1) { c.pose.hands[1] = local(18 + 8 * Math.sin(c.movie * 10), -c.pose.hip - 96); } },
    shiver(c) { c.pose.hands = [local(14, -84), local(16, -80)]; c.pose.x += 1.6 * Math.sin(c.movie * 75); c.pose.hip -= 3; },
    dish(c) { c.out.items.push({ kind: "plate", empty: true }); c.pose.hands[1] = local(22, -c.pose.hip - 30); },
    pullMitts(c) { if (c.part.index === 1) { c.pose.hands = [local(18, -c.pose.hip - 30), local(20 + 4 * Math.sin(c.movie * 14), -c.pose.hip - 28)]; } },
    call(c) { c.out.says.push(c.e.says);c.pose.hands[1] = local(12, -c.pose.hip - 86); },
    // 6.4a: the mitts tugged off, hands together at her chest, then held out to him.
    holdMitts(c) {
      const k = ramp(c.u, 0.25, 0.5);
      c.pose.hands = [local(M.lerp(8, 26, k), -c.pose.hip - M.lerp(48, 32, k)), local(M.lerp(12, 28, k) + (1 - k) * 3 * Math.sin(c.movie * 16), -c.pose.hip - M.lerp(46, 30, k))];
    },
    // 6.9: she walks over, pulls the mitts onto his hands, steps back.
    mittsOn(c) {
      if (c.part.index !== 1) return;
      const R = target(c.solved, "robot", c.story); R[1] = 0.85;
      handTo(c, R, 0); handTo(c, [R[0], R[1] + 0.05 * Math.sin(c.movie * 10), R[2]], 1);
    },
    carve(c) {
      if (c.part.index === 0) return;
      const W = target(c.solved, "counter", c.story), q = toPx(c.a, [W[0] - 0.4, W[1] + 0.1, W[2]]);
      c.pose.hands[1] = { x: q.x + 10 * Math.sin(c.movie * 12), y: q.y }; c.pose.hands[0] = { x: q.x - 12, y: q.y + 2 };
      c.out.extras.knife = true;
    },
    armTouch(c) { const R = target(c.solved, "robot", c.story); R[1] = 1.0; handTo(c, R, 1); },
    lookUp(c) { c.pose.headTilt = (c.pose.headTilt || 0) - 0.4 * bump(c.u, 0, 1.2); },
    unhook(c) { if (c.part.index === 0) return; const W = target(c.solved, "dog head", c.story); handTo(c, W, 1); c.pose.hip -= 16; c.pose.lean += 0.35; },
    give(c) { const W = target(c.solved, "dog head", c.story), k = ramp(c.u, 0, 0.7); handTo(c, [W[0], M.lerp(0.9, 0.08, k), W[2]], 1); c.pose.hip -= 22 * k; c.pose.lean += 0.45 * k; },
    // 8.14: her near hand to the ornament on his back, and it comes away in it.
    pluck(c) {
      if (c.part.index === 0) return;
      // Where the art draws it on his back (his `back` spot), so her hand
      // closes round the ball itself.
      const R = person(c.solved, "robot", c.story, c.movie);
      if (!R.pose || !R.a) return;
      const W = toWorld(R.a, Robot.spot(R.pose, G, "back"));
      handTo(c, [W[0], W[1] + 0.1 * ramp(c.part.local, 0.6, 1), W[2]], 1);
    },
  };

  // ---- the pets' gaits ----

  // Each pet gait's phase (pets.js's `u`) from the distance covered (metres,
  // signed), so a paw on the floor stays where it is put (the check `gait`).
  // The numbers are pets.js's: a trot swings each paw 9 px either side, so a
  // pair stands planted for 0.18 m while the other swings; a gallop blends
  // the gathered pose into the stretched one (the hind paws sweep back, in
  // `rise` metres) and back (the front paws sweep back, in `fall`); the
  // cat's walk swings each paw 6 px either side, four paws staggered, so
  // its cycle is two sweeps, 0.24 m, on average.
  const PET_GAITS = {
    "dog trot": { kind: "sine", half: 0.18 },
    "dog gallop": { kind: "mix", rise: 0.58, fall: 0.44 },
    "cat walk": { kind: "linear", cycle: 0.24 },
    "cat gallop": { kind: "mix", rise: 0.33, fall: 0.24 },
  };
  function petPhase(name, d) {
    const G = PET_GAITS[name];
    if (G.kind === "linear") return d / G.cycle;
    if (G.kind === "sine") {
      // In each half, the standing pair's paws run back linearly with d.
      const n = d / G.half, k = Math.floor(n), s = n - k;
      return (Math.PI / 2 + k * Math.PI + Math.acos(1 - 2 * s)) / (2 * Math.PI);
    }
    const cycle = G.rise + G.fall, k = Math.floor(d / cycle), r = d - k * cycle;
    if (r < G.rise) return k + Math.acos(1 - 2 * (r / G.rise)) / (2 * Math.PI);
    return k + 1 - Math.acos(2 * ((r - G.rise) / G.fall) - 1) / (2 * Math.PI);
  }

  // ---- the dog ----

  const DOG_ATTITUDE = {
    alert: { pose: "stand", perk: 0.6 }, eager: { pose: "stand", wag: 0.8, perk: 0.4 }, watching: { pose: "sit", perk: 0.2, wag: 0.15 },
    startled: { pose: "stand", worried: 0.8, perk: 1 }, bolting: { pose: "stand", worried: 1, perk: 1 }, frightened: { pose: "lying", worried: 1, up: 0.6 }, uneasy: { pose: "lying", worried: 0.6, up: 1 },
    settled: { pose: "lying", up: 0.2, worried: 0.2, thump: 0.6 }, underfoot: { pose: "lying", up: 0.6 }, blamed: { pose: "lying", worried: 1, up: 0.2 },
    curious: { pose: "stand", perk: 0.6, tilt: 0.25 }, flinching: { pose: "sit", worried: 1 }, pleading: { pose: "sit", worried: 0.7, perk: 0.3 },
    cowering: { pose: "lying", worried: 1, up: 0 }, lectured: { pose: "lying", worried: 1, up: 0.3 }, rewarded: { pose: "sit", wag: 1, perk: 0.6 },
  };
  function dog(solved, story, movie) {
    const out = { who: "dog", captions: [], says: [] };
    const p = pos(solved, "dog", story), f = facingAt(solved, "dog", story);
    let dir = f == null ? [1, 0] : dirOf(f);
    const att = state(solved, "dog attitude", story), place = state(solved, "dog place", story);
    let opts = { ...(DOG_ATTITUDE[att] || DOG_ATTITUDE.watching) };
    // Indoors, on his rug, a dog sits less: watching is lying, head up.
    if (place !== "outdoors" && att === "watching") opts = { pose: "lying", up: 1 };
    const layers = now(solved, "dog", story), body = layers.body, head = layers.head || layers.voice;
    let dist = 0, moving = false;
    if (body) {
      const e = body.event, u = body.u, part = partAt(e, u), g = Gestures.of(e);
      if (["walk", "trot", "gallop", "run"].includes(part.law)) {
        moving = true;
        dist = walked(e, u);
        const gait = part.law === "gallop" || part.law === "run" ? "gallop" : "trot";
        // Backing off, he faces the other way and steps backward in his plane.
        if (g && g.backward) { dist = -dist; dir = [-dir[0], -dir[1]]; }
        opts = { ...opts, pose: gait, u: petPhase(`dog ${gait}`, dist), stride: 1, wag: gait === "trot" ? 0.5 : 0, up: 0 };
      }
      if (g) applyPet(opts, g, { solved, story, movie, e, u, p });
      if (g && g.stub) out.captions.push({ text: g.stub, id: e.id });
    }
    if (head) {
      const g = Gestures.of(head.event);
      if (g) applyPet(opts, g, { solved, story, movie, e: head.event, u: head.u, p });
      if (g && g.stub) out.captions.push({ text: g.stub, id: head.event.id });
    }
    if (state(solved, "green", story) === "on the dog's ear") opts.hook = "#2e8b57";
    // The gaze law (engine/gaze.js): unless he is on the move, he turns,
    // head and body, to the action, or to a glance.
    delete opts.lookAt;
    const W = moving ? null : Gaze.at(solved, "dog", story);
    if (W) dir = turnedFromWalk(solved, "dog", story, facingTo(p, W));
    out.a = frame(p, dir, dist);
    if (W) opts.look = toPx(out.a, W);
    out.gaze = W;
    out.opts = opts;
    return out;
  }
  // A gaze's facing `want` (unit [x, z]), eased from the way his last walk
  // left him over its first Gaze.TURN after it ends, so he doesn't pop round.
  function turnedFromWalk(solved, who, story, want) {
    let last = null;
    for (const e of solved.events) if ((e.mover === who || e.actor === who) && (e.layer || "body") === "body" && Laws.PATH_LAWS.includes(e.law) && e.end <= story && e.end > story - Gaze.TURN && (!last || e.end > last.end)) last = e;
    if (!last) return want;
    const f0 = facingFrom(last.motion, 1);
    if (f0 == null) return want;
    const a1 = Math.atan2(want[0], want[1]), k = M.smooth((story - last.end) / Gaze.TURN);
    let d = a1 - f0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return dirOf(f0 + d * k);
  }
  // A pet gesture: options laid over the attitude's, with u.
  function applyPet(opts, g, c) {
    const k = bump(c.u, 0, 1.15);
    if (g.tilt) opts.tilt = (opts.tilt || 0) + g.tilt * k;
    if (g.perk) opts.perk = Math.max(opts.perk || 0, g.perk * k);
    if (g.worried) opts.worried = Math.max(opts.worried || 0, g.worried);
    if (g.wag) opts.wag = g.wag;
    if (g.thump) opts.thump = g.thump;
    if (g.up != null) opts.up = g.up;
    if (g.pose) opts.pose = g.pose;
    if (g.rise) opts.rise = M.clamp(g.rise * k * 1.4, 0, 1);
    if (g.hop) opts.hop = g.hop * bump(c.u, 0, 0.5);
    if (g.lookAt) opts.lookAt = typeof g.lookAt === "function" ? g.lookAt(c) : g.lookAt;
    if (g.shut) opts.shut = true;
    if (g.chew) { opts.up = 0.2; opts.tilt = (opts.tilt || 0) + 0.25 * Math.abs(Math.sin(c.movie * 14)); }
    if (g.cat) Object.assign(opts, g.cat(c));
  }

  // ---- the cat ----

  const CAT_ATTITUDE = {
    resting: { pose: "curled", eye: 1 }, scheming: { pose: "sit", eye: 1, twitch: 0.3 }, pleased: { pose: "sit", eye: 0.6, flick: 0.6 },
    innocent: { pose: "sit", eye: 1, look: -0.4 }, caught: { pose: "sit", eye: 1, twitch: 1 }, startled: { pose: "crouch", eye: 1, twitch: 1 }, fled: { pose: "stand", eye: 1 },
  };
  function cat(solved, story, movie) {
    const out = { who: "cat", captions: [], says: [] };
    const p = pos(solved, "cat", story), f = facingAt(solved, "cat", story), place = state(solved, "cat place", story);
    let dir = f == null ? [0, -1] : dirOf(f);
    const b = Stage.bounds(solved, "cat", story), y = b.y0;
    const att = state(solved, "cat attitude", story);
    let opts = { ...(CAT_ATTITUDE[att] || CAT_ATTITUDE.resting) };
    // On the armchair he faces into the room (east); on the sill, the lawn.
    if (place === "armchair" && !(now(solved, "cat", story).body)) dir = [1, 0];
    if (place === "on the sill") dir = [-1, 0];
    // Still, he watches the action (the gaze law, engine/gaze.js); playing
    // innocent, that is his con.
    const stillGaze = !(now(solved, "cat", story).body) ? Gaze.at(solved, "cat", story) : null;
    if (stillGaze) dir = turnedFromWalk(solved, "cat", story, facingTo(p, stillGaze));
    if ((place === "in the tree" || place === "treetop") && opts.pose === "curled") opts = { pose: "sit", eye: 1 };
    let dist = 0, inTree = place === "in the tree" || place === "treetop";
    const layers = now(solved, "cat", story), body = layers.body, head = layers.head;
    if (body) {
      const e = body.event, u = body.u, g = Gestures.of(e) || {}, law = partAt(e, u).law;
      const walking = ["walk", "trot", "run", "gallop", "tiptoe"].includes(law);
      if (e.law === "leap") { opts = { pose: "leap", u, eye: 1 }; }
      else if (law === "climb") { opts = { pose: "climb", u: (e.motion.at(u).height || 0) / 0.35, rot: -1.25, eye: 1 }; inTree = true; }
      else if (walking) {
        dist = walked(e, u);
        opts = g.gallop || e.law === "gallop" || e.law === "run" ? { pose: "gallop", u: petPhase("cat gallop", dist), eye: 1 } : { pose: "walk", u: petPhase("cat walk", dist), eye: 1 };
      }
      if (g.swipe) { opts.pose = "sit"; opts.paw = ramp(u, 0, 0.4); opts.swipe = ramp(u, 0.45, 0.7); }
      if (g.stretch) { opts.pose = "stretch"; opts.to = "sit"; opts.k = ramp(u, 0.6, 1); }
      if (g.innocent) { opts = { pose: "sit", eye: 1, look: -0.5 * ramp(u, 0, 0.3) }; }
      if (g.smug) { opts.flick = Math.abs(Math.sin(movie * 3)); opts.nod = -0.2; }
      // A creep: low along the branch, then still, his head down over the edge.
      if (g.creep) opts = walking ? { pose: "walk", u: petPhase("cat walk", dist), eye: 1, nod: 0.3 } : { pose: "crouch", eye: 1, nod: 0.7 * ramp(partAt(e, u).local, 0, 0.4), twitch: 0.5 };
      else if (g.crouch) { opts.pose = "crouch"; }
      if (g.stub) out.captions.push({ text: g.stub, id: e.id });
    }
    if (head) {
      const g = Gestures.of(head.event) || {};
      if (g.twitch) opts.twitch = 1;
      if (g.nod != null) opts.nod = (opts.nod || 0) + g.nod * bump(head.u, 0, 1.2);
      if (g.look != null) opts.look = g.look;
      if (g.crouch) opts = { pose: "crouch", eye: 1, nod: 0.5 };
      if (g.eye != null) opts.eye = g.eye;
      if (g.stub) out.captions.push({ text: g.stub, id: head.event.id });
    }
    out.a = frame(p, dir, dist);
    out.gaze = stillGaze;
    out.y = y; out.inTree = inTree && !(body && body.event.law === "climb");
    out.glitter = state(solved, "cat paw", story) === "glittery";
    out.opts = opts;
    return out;
  }

  return { person, dog, cat, petPhase, atSetback, PET_GAITS, frame, toPx, toWorld, lineOf, facingAt, target, partAt, PERSON, BASE };
})();
