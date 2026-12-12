// The art checks: what the drawn poses do, over the movie the player plays
// (Movie.make), with the drawing scripts loaded in Node (load({ page:
// true })). check.mjs runs them after the lane-1 and camera checks.
//
//  - lettering: no pose puts a word on screen the lettering list
//    (story/lettering.js) doesn't hold: no "!", no caption, no line but
//    the listed one; no gesture carries `letters` or a `bang`.
//  - faces: his face is neutral but at the listed moments (story/faces.js):
//    a mild smile only in a `mild` event, the beam only from `full` on, a
//    frown only at a setback (Poses.atSetback) or in a `cross` event.
//  - gaze: on screen and not walking, the dog (and the cat, still) faces the action's focus (Gaze.focus) within GAZE_MOST,
//    but for runs of at most AWAY_MOST movie seconds.
//  - framing: each story beat's thing sits in the middle third of its best
//    view through its first FRAMING_FOR movie seconds, but for runs of at
//    most OFF_CENTRE_MOST (a pan catching up); and no character of a beat
//    is cut by the frame's edge (part in, part out) for over OFF_CENTRE_MOST,
//    but in a close-up.
//  - blocking: each of his moves ends within MOTIVE_REACH of something it
//    or one of his next MOTIVE_NEXT events handles (LOOK_REACH of what they
//    look at); a route he goes on with is judged at its end, and a try at
//    a problem of his is its own reason; idle, he never hides a beat's thing from the camera.
//  - startle: each flight's startle is on screen at least STARTLE_SHOWN
//    movie seconds before the flight.
//  - gait: in every walk, trot, run, gallop, tiptoe, carry or drag, a foot
//    on the floor stays put: over each stance, a foot slides at most
//    SLIDE_SHARE of the distance the body covers (pops.mjs's planted-foot
//    idea, on the poses).
//
//   checkArt(g, { cut }, error, warn)

export const STEP = 0.1, SEEN_SHARE = 0.6;
export const GAZE_MOST = 40, AWAY_MOST = 1.0;
export const STARTLE_SHOWN = 0.5;
export const FRAMING_FOR = 2.0, OFF_CENTRE_MOST = 1.0;
export const MOTIVE_REACH = 2.5, LOOK_REACH = 6.0, MOTIVE_NEXT = 2, IDLE_COVER = 0.25;
export const GAIT_STEP = 1 / 120, SLIDE_SHARE = 0.25, MIN_STANCE = 0.05;

const fmt = (t) => t.toFixed(2);

export function checkArt(g, { cut = [] } = {}, error) {
  const { Movie, Camera, Stage, Poses, Gestures, Gaze, Robot, Pets, Story, Events, Laws, Mood, GROUND } = g;
  const movie = Movie.make(Story, { cut });
  const { solved, clock } = movie;
  const W = 960, H = 540;
  const frames = [];
  for (let m = 0; m < movie.titleFrom; m += STEP) {
    const f = movie.frameAt(+m.toFixed(6));
    frames.push({ f, cams: f.views.map((v) => Camera.make(v.camera, W * (v.rect[1] - v.rect[0]), H)) });
  }
  const onScreen = (fr, name) => fr.cams.some((cam) => Stage.shown(cam, solved, name, fr.f.story).share >= SEEN_SHARE);
  const layersOf = (who, story) => { const l = Events.at(solved, who, story); return [l.body, l.head, l.face, l.voice].filter(Boolean).map((x) => x.event); };
  const once = new Set();
  const report = (check, id, msg) => { const k = `${check} ${id}`; if (!once.has(k)) { once.add(k); error(check, id, msg); } };

  // lettering, in the data: no gesture letters anything.
  for (const [id, ges] of Object.entries(Gestures.TABLE)) {
    for (const l of ges.letters || []) report("lettering", id, `letters "${l.text}" from its gesture, which isn't on Story.lettering`);
    if (ges.bang) report("lettering", id, `puts "${ges.bang}" over him from its gesture, which isn't on Story.lettering`);
  }
  const speech = Story.lettering.filter((l) => l.kind === "speech");
  const smileAt = Gestures.smileFrom(solved), full = solved.byId.get(Story.faces.full);
  for (const fr of frames) {
    const s = fr.f.story, m = fr.f.movie;
    for (const who of ["robot", "wife"]) {
      const spec = Poses.person(solved, who, s, m), ids = layersOf(who, s).map((e) => e.id), at = ids[0] || "-";
      if (spec.hidden) continue;
      // lettering, as drawn.
      if (spec.extras.bang) report("lettering", at, `puts "${spec.extras.bang}" over ${who} at movie ${fmt(m)}, which isn't on Story.lettering`);
      for (const c of spec.captions) report("lettering", c.id || at, `captions "${c.text}" at movie ${fmt(m)}, which isn't on Story.lettering`);
      for (const say of spec.says) if (!speech.some((l) => l.text === say && ids.includes(l.id))) report("lettering", at, `has ${who} say "${say}" at movie ${fmt(m)}, which isn't on Story.lettering`);
      if (who !== "robot") continue;
      // faces.
      const p = spec.pose;
      if (p.beam && (!full || s < full.start - 1e-9)) report("faces", at, `beams at movie ${fmt(m)}, before the full smile (${Story.faces.full})`);
      else if (p.smile && !p.beam && !ids.some((id) => id in Story.faces.mild)) report("faces", at, `smiles at movie ${fmt(m)}, but ${ids.join(", ") || "no event"} isn't on Story.faces.mild`);
      if (p.mood === "cross" && !ids.some((id) => id in Story.faces.cross) && !Poses.atSetback(solved, s))
        report("faces", at, `frowns at movie ${fmt(m)}, away from a setback (more than ${Story.faces.frownFor} s after one) and not a cross act on Story.faces.cross`);
    }
    void smileAt;
  }

  // gaze: the dog always, the cat while he plays innocent.
  const deg = (a, b) => { const d = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); return Math.abs((d * 180) / Math.PI); };
  for (const who of ["dog", "cat"]) {
    let run = 0, first = null;
    for (const fr of frames) {
      const s = fr.f.story, l = Events.at(solved, who, s), body = l.body && l.body.event;
      const moving = body && body.motion && body.motion.track && !(body.law === "seq" && !Poses.partAt(body, l.body.u).motion?.track);
      const watching = who === "dog" || !body;
      const f = watching && !moving && onScreen(fr, who) ? Gaze.focus(solved, who, s) : null;
      if (!f) { run = 0; first = null; continue; }
      const spec = who === "dog" ? Poses.dog(solved, s, fr.f.movie) : Poses.cat(solved, s, fr.f.movie);
      const p = Events.positionAt(solved, who, s), to = [f.point[0] - p[0], f.point[2] - p[1]];
      const off = Math.hypot(...to) < 0.3 ? 0 : deg(spec.a.dir, to);
      if (off <= GAZE_MOST) { run = 0; first = null; continue; }
      if (!first) first = { m: fr.f.movie, off, focus: f.event.id };
      run += STEP;
      if (run > AWAY_MOST + 1e-9) report("gaze", first.focus, `has the ${who} looking away from it (${Math.round(first.off)} degrees off) for over ${AWAY_MOST} s from movie ${fmt(first.m)}`);
    }
  }

  // framing: in each view, the action (the things of the story beats under
  // way: from each beat's start through at least FRAMING_FOR movie seconds,
  // those this view shows) is centred: the middle of their screen boxes
  // together sits in the middle third, but for runs of at most
  // OFF_CENTRE_MOST (a pan catching up). Reported once per shot (or pane).
  const beats = solved.events.filter((e) => e.story && Stage.THINGS.includes(e.seen != null ? e.seen : e.actor));
  const runs = new Map(), clipRuns = new Map();
  for (const fr of frames) {
    const m = fr.f.movie;
    const live = beats.filter((e) => { const m0 = clock.shownAt(e.start); return m >= m0 - 1e-9 && m < Math.max(m0 + FRAMING_FOR, clock.shownAt(e.end)) - 1e-9; });
    fr.f.views.forEach((v, i) => {
      const key = `${fr.f.shot.id}${fr.f.views.length > 1 ? "/" + v.operator : ""}`, w = W * (v.rect[1] - v.rect[0]);
      let x0 = Infinity, x1 = -Infinity, who = [];
      for (const e of live) {
        const what = e.seen != null ? e.seen : e.actor, r = Stage.shown(fr.cams[i], solved, what, fr.f.story);
        // A character of the beat part in, part out: cut by the frame's edge.
        // (A close-up crops the body by design: it is exempt.)
        const ck = `${key} ${what}`, cut = fr.f.shot.technique !== "close-up" && Story.characters[what] && r.box && !r.box.behind && r.box.inside > 0.02 && r.box.inside < 0.98;
        const cr = clipRuns.get(ck) || { t: 0, first: null, seen: -1 };
        if (!cut || cr.seen < m - STEP - 1e-6) { cr.t = 0; cr.first = null; }
        if (cut) {
          cr.seen = m; cr.t += STEP; if (!cr.first) cr.first = { m, inside: r.box.inside, id: e.id };
          if (cr.t > OFF_CENTRE_MOST + 1e-9) report("framing", ck, `cuts ${what} (${cr.first.id}) at the frame's edge, ${Math.round(cr.first.inside * 100)}% in, from movie ${fmt(cr.first.m)} for over ${OFF_CENTRE_MOST} s`);
        }
        clipRuns.set(ck, cr);
        if (r.share < SEEN_SHARE || !r.box) continue;
        x0 = Math.min(x0, r.box.x0); x1 = Math.max(x1, r.box.x1); if (!who.includes(what)) who.push(what);
      }
      const run = runs.get(key) || { t: 0, first: null };
      const x = (x0 + x1) / 2 / w;
      if (!who.length || (x >= 1 / 3 && x <= 2 / 3)) { runs.set(key, { t: 0, first: null }); return; }
      if (!run.first) run.first = { m, x, who: who.join(" and ") };
      run.t += STEP; runs.set(key, run);
      if (run.t > OFF_CENTRE_MOST + 1e-9) report("framing", key, `has the action (${run.first.who}) centred at ${Math.round(run.first.x * 100)}% across from movie ${fmt(run.first.m)}, outside the middle third for over ${OFF_CENTRE_MOST} s`);
    });
  }

  // blocking: every move of his goes somewhere the next thing he does
  // uses (a door he acts on, a prop it changes, what its gesture reaches
  // for, looks at or pats), within MOTIVE_REACH of it; and standing idle
  // (no beat of his under way) he never hides the action from the camera
  // (any live beat's thing more than IDLE_COVER covered by him) for over
  // OFF_CENTRE_MOST.
  const robotBodies = solved.events.filter((e) => (e.mover || e.actor) === "robot" && (e.layer || "body") === "body").sort((x, y) => x.start - y.start);
  for (const e of robotBodies) {
    if (!e.motion || !e.motion.track || e.law === "fall" || Events.stateAt(solved, "robot place", e.start) === "in the cab") continue;
    const to = e.motion.track.points[e.motion.track.points.length - 1];
    // A move he goes on with (the next event starts with a walk) is judged
    // where the whole route ends; a try at a problem of his is its own reason.
    const after = robotBodies.filter((x) => x.start >= e.end - 1e-9 && x !== e).slice(0, MOTIVE_NEXT), names = [], looks = [];
    const goesOn = after[0] && after[0].motion && (after[0].motion.track && (after[0].law !== "seq" || (after[0].motion.parts && after[0].motion.parts[0].track)));
    if (goesOn || e.attempts != null) continue;
    for (const x of [e, ...after]) {
      const ges = Gestures.of(x) || {};
      if (x.acts) names.push(x.acts);
      for (const mv of x.moves || []) if (Stage.THINGS.includes(mv.machine) && mv.machine !== "robot") names.push(mv.machine);
      for (const k of ["at", "on"]) if (typeof ges[k] === "string") names.push(ges[k]);
      if (typeof ges.look === "string") looks.push(ges.look);
      for (const ref of [x.answers, x.of]) { const c = ref && solved.byId.get(ref); if (c && Stage.THINGS.includes(c.actor) && c.actor !== "robot") names.push(c.actor); }
    }
    const t = e.end, at = (n) => { try { return Poses.target(solved, n, t); } catch (x) { return null; } };
    const dist = (q) => Math.hypot(q[0] - to[0], q[2] - to[1]);
    const pts = names.map(at).filter(Boolean), seen = looks.map(at).filter(Boolean);
    const where = to.map((v) => v.toFixed(1)).join(", "), ids = after.map((x) => x.id).join(", ");
    if (!pts.length && !seen.length) { report("blocking", e.id, `walks him to ${where}, but neither it nor what he does next (${ids}) uses anything there`); continue; }
    const d = Math.min(Infinity, ...pts.map(dist));
    if (d > MOTIVE_REACH && !seen.some((q) => dist(q) <= LOOK_REACH)) report("blocking", e.id, `walks him to ${where}, ${d.toFixed(1)} m from the nearest thing it or what he does next (${ids}) uses (${[...new Set(names)].join(", ")}); at most ${MOTIVE_REACH}`);
  }
  const idleRuns = new Map();
  for (const fr of frames) {
    const m = fr.f.movie, s = fr.f.story, mine = Events.at(solved, "robot", s);
    const live = beats.filter((e) => { const m0 = clock.shownAt(e.start); return m >= m0 - 1e-9 && m < Math.max(m0 + FRAMING_FOR, clock.shownAt(e.end)) - 1e-9; });
    const idle = !mine.body && !live.some((e) => e.actor === "robot" || e.seen === "robot");
    fr.f.views.forEach((v, i) => {
      const key = `${fr.f.shot.id}${fr.f.views.length > 1 ? "/" + v.operator : ""}`;
      let hid = null;
      if (idle) for (const e of live) { const what = e.seen != null ? e.seen : e.actor, c = Stage.coverage(fr.cams[i], solved, what, s); if (c && c.by === "robot" && c.covered > IDLE_COVER) hid = { what, c, id: e.id }; }
      const run = idleRuns.get(key) || { t: 0, first: null };
      if (!hid) { idleRuns.set(key, { t: 0, first: null }); return; }
      if (!run.first) run.first = { m, ...hid };
      run.t += STEP; idleRuns.set(key, run);
      if (run.t > OFF_CENTRE_MOST + 1e-9) report("blocking", key, `has him standing idle in front of ${run.first.what} (${run.first.id}), ${Math.round(run.first.c.covered * 100)}% of it hidden, from movie ${fmt(run.first.m)}`);
    });
  }

  // startle, on screen.
  for (const [machine, flight] of Object.entries(Story.flights)) for (const mv of solved.changes.get(machine) || []) {
    if (mv.to !== flight || mv.from !== "startled") continue;
    const e = solved.byId.get(mv.id), into = solved.changes.get(machine).filter((c) => c.to === "startled" && c.time <= mv.time).pop();
    if (!into) continue;
    const s = solved.byId.get(into.id), m0 = clock.shownAt(s.start), m1 = clock.shownAt(e.start);
    let shown = 0;
    for (const fr of frames) if (fr.f.movie >= m0 - 1e-9 && fr.f.movie < m1 - 1e-9 && onScreen(fr, e.actor)) shown += STEP;
    if (shown < STARTLE_SHOWN - 1e-9) report("startle", s.id, `shows the ${e.actor}'s startle for ${fmt(shown)} movie s before the flight (${e.id}); at least ${STARTLE_SHOWN}`);
  }

  // gait: the feet on the floor, in the world, through every moving event.
  const toWorld = (a, q) => Poses.toWorld(a, q);
  const mixFeet = (A, B, k, key) => A[key].map((q, i) => ({ x: q.x + (B[key][i].x - q.x) * k, y: q.y + (B[key][i].y - q.y) * k }));
  // pets.js's paws, as its dog() and cat() place them (its formulas, mirrored here).
  const petFeet = (who, o) => {
    const P = who === "dog" ? Pets.DOG_POSES : Pets.CAT_POSES;
    if (o.pose === "gallop") { const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * o.u); return [...mixFeet(P.gallopIn, P.gallopOut, k, "front"), ...mixFeet(P.gallopIn, P.gallopOut, k, "hind")]; }
    const sw = who === "dog" ? { off: { front: [0, 0.5], hind: [0.5, 0] }, A: 9 * (o.stride == null ? 1 : o.stride), L: 5 * (o.stride == null ? 1 : o.stride) } : { off: { front: [0.25, 0.75], hind: [0.5, 0] }, A: 6, L: 3 };
    const base = P.stand, out = [];
    if (o.pose !== "trot" && o.pose !== "walk") return null;
    for (const k of ["front", "hind"]) base[k].forEach((q, i) => { const a = 2 * Math.PI * (o.u + sw.off[k][i]); out.push({ x: q.x + sw.A * Math.sin(a), y: q.y - sw.L * Math.max(0, Math.cos(a)) }); });
    return out;
  };
  // Each foot's local x (in his plane) and world point, and whether it is on the floor.
  const feetAt = (who, s) => {
    if (who === "robot" || who === "wife") {
      const spec = Poses.person(solved, who, s, s);
      if (spec.hidden) return null;
      const J = Robot.joints(spec.pose, GROUND);
      return { X0: spec.a.X0, feet: J.legs.map((l) => { const q = Robot.localToWorld(spec.pose, GROUND, l.end); return { x: q.x - spec.a.X0, down: q.y >= GROUND - 0.5, w: toWorld(spec.a, q) }; }) };
    }
    const spec = who === "dog" ? Poses.dog(solved, s, s) : Poses.cat(solved, s, s);
    const feet = petFeet(who, spec.opts);
    if (!feet) return null;
    const y0 = who === "cat" ? GROUND - spec.y * 100 : GROUND;
    return { X0: spec.a.X0, feet: feet.map((q) => ({ x: q.x, down: q.y >= (spec.opts.pose === "gallop" ? -3.5 : -0.5), w: toWorld(spec.a, { x: spec.a.X0 + q.x, y: y0 + q.y }) })) };
  };
  for (const e of solved.events) {
    const who = e.mover || e.actor;
    if (!Story.characters[who] || (e.layer || "body") !== "body" || !e.motion || !e.motion.track || ["leap", "roll", "fall"].includes(e.law)) continue;
    if (who === "robot" && Events.stateAt(solved, "robot place", e.start) === "in the cab") continue;
    const shares = [], stance = [];
    let prev = null;
    for (let s = e.start; s <= e.end + 1e-9; s += GAIT_STEP) {
      const now = feetAt(who, Math.min(s, e.end - 1e-6));
      if (!now) { prev = null; continue; }
      const body = Events.positionAt(solved, who, s);
      // Only while a walking part is under way (a seq's still parts and its
      // settle at the end are a pose's change, not a step).
      const u = Math.min(1, Math.max(0, (s - e.start) / Math.max(1e-9, e.end - e.start))), part = Poses.partAt(e, u);
      now.walking = !e.motion.parts || !!(part.motion && part.motion.track) && part.local < 1;
      if (prev && !(now.walking && prev.walking)) { stance.forEach((st, i) => { if (st) close(i, prev.feet[i].w, prev.body); }); }
      else if (prev) {
        const travel = Math.sign(now.X0 - prev.X0);
        now.feet.forEach((f, i) => {
          const q = prev.feet[i], planted = f.down && q.down && travel !== 0 && Math.sign(f.x - q.x) !== travel;
          if (planted && !stance[i]) stance[i] = { w: q.w, body: prev.body };
          if (!planted && stance[i]) { close(i, q.w, prev.body); }
        });
      }
      prev = { ...now, body };
    }
    function close(i, w, body) {
      const st = stance[i]; stance[i] = null;
      const moved = Math.hypot(body[0] - st.body[0], body[1] - st.body[1]);
      if (moved < MIN_STANCE) return;
      shares.push(Math.hypot(w[0] - st.w[0], w[2] - st.w[2]) / moved);
    }
    if (prev) stance.forEach((st, i) => { if (st) close(i, prev.feet[i].w, prev.body); });
    if (!shares.length) continue;
    const mean = shares.reduce((a, b) => a + b, 0) / shares.length;
    if (mean > SLIDE_SHARE) report("gait", e.id, `slides ${who}'s planted feet ${Math.round(mean * 100)}% of the distance he covers, on average over ${shares.length} steps (at most ${Math.round(SLIDE_SHARE * 100)}%)`);
  }
  return movie;
}
