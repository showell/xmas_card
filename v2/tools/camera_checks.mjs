// The camera checks (engine-design.md section 3), over the movie the player
// plays (Movie.make): adapter, shots, shows, line, camera place, camera
// moves, holds in shots, skips at cuts, two seconds (each beat readable),
// covered (and cropped), off screen and overlap. The cameras are invisible
// and free, so nothing here keeps one out of another's frame. They sample the movie clock every STEP movie seconds and ask
// stage.js's boxes what each camera shows, so what is checked is what is
// drawn. check.mjs runs them after the lane-1 checks.
//
//   checkCamera(g, { cut }, error, warn)

// Movie seconds between samples.
export const STEP = 0.1;
// A shows item must have at least this share of its screen box in frame.
export const SHOWS_SHARE = 0.6;
// An event's actor counts as on screen at this share.
export const SEEN_SHARE = 0.6;
// Every `story: true` event is readable: its thing gets this many movie
// seconds on screen in all, across cuts, within READ_GRACE movie seconds
// after the beat's own span (at least TWO_SECONDS long) ends.
export const TWO_SECONDS = 2.0, READ_GRACE = 1.5;
// A change is seen if its actor is on screen within this many movie
// seconds either side of it.
export const CHANGE_WINDOW = 0.5;
// The line: the characters whose left-right order must hold across a cut,
// judged this many movie seconds either side of it.
export const LINE_CHARACTERS = ["robot", "wife", "dog", "cat"];
export const LINE_GAP = 0.1;
// A story beat's thing, and a shows item while a beat plays, may be at most
// this share covered by nearer things, and at most this share outside its
// frame or pane; sampled every COVER_STEP movie seconds (a multiple of STEP).
// A beat that walks its actor out through a doorway stops being checked
// EXIT_LEAD story seconds before the crossing (going through a door, he is
// meant to pass behind its jambs), unless that is within TWO_SECONDS.
export const MOST_COVERED = 0.4, MOST_OUT = 0.4, COVER_STEP = 0.2, EXIT_LEAD = 0.5;
// A shot's shows item that no beat is about (scenery) must read in at
// least this share of its samples.
export const SCENERY_SHARE = 0.5;
// A prop a story beat changes must read this many movie seconds either side of its change.
export const PROP_WINDOW = 1.0;
// Within one take, the sanity limits on a free camera: its travel (m/s),
// its pan (degrees a second), its zoom (degrees of field of view a
// second), and how fast its travel and its pan may change speed (per second).
export const MOST_SPEED = 4.0, MOST_PAN = 60, MOST_ZOOM = 20, MOST_ACCEL = 4.0, MOST_PAN_ACCEL = 240;
// Two characters' middles closer than this (metres) overlap.
export const CLOSEST = 0.45;
// The characters each prop's footprint excludes, and who may be inside it
// (the robot handles the tree: he carries it, bags it, is bowled over by it).
export const FOOTPRINTS = { tree: { handlers: ["robot"] }, truck: { handlers: [] } };
// No camera stands within this many metres of the lying tree's axis.
export const CAMERA_CLEAR_OF_TREE = 2.0;
// Story seconds between overlap samples.
export const OVERLAP_STEP = 0.1;

const fmt = (t) => t.toFixed(2);

export function checkCamera(g, { cut = [] } = {}, error, warn) {
  const { Movie, Stage, Camera, Events, FloorPlan, World, Adapter, Story } = g;
  let movie;
  try { movie = Movie.make(Story, { cut }); }
  catch (x) { error(x.rule || (/shot/.test(x.message) ? "shots" : "adapter"), "-", x.message); return; }
  const { solved, clock, crew } = movie;
  const W = 960, H = 540;
  // A frame's views (one, or a split's panes), each with its projection
  // onto its own part of the frame.
  const camAt = (m) => { const f = movie.frameAt(m); return { f, views: f.views.map((v) => ({ v, cam: Camera.make(v.camera, W * (v.rect[1] - v.rect[0]), H) })) }; };
  const samples = [];
  for (let m = 0; m < movie.length; m += STEP) samples.push(+m.toFixed(6));
  // Each sample's frame and cameras, once.
  const frames = samples.map((m) => camAt(m));
  // staging: a take the crew couldn't frame as asked (its rigs are solved by now).
  for (const p of crew.problems || []) error("staging", p.take, p.message);
  const frameIndex = (m) => Math.max(0, Math.min(frames.length - 1, Math.round(m / STEP)));
  const shownIn = (view, story, name) => Stage.shown(view.cam, solved, name, story);
  // The best any view of the frame does for `name`.
  const shownShare = (fr, name) => {
    let best = { share: 0, why: "is in no view" };
    for (const view of fr.views) { const r = shownIn(view, fr.f.story, name); if (r.share > best.share || !best.box) best = r; }
    return best;
  };
  // A take's name in a message: the shot's id, and the pane's name.
  const nameOf = (t) => (t.shot.panes ? `${t.shot.id}/${t.name}` : t.shot.id);
  const roomOf = (pos) => FloorPlan.roomAt([pos[0], pos[2]]);

  // adapter: the front door's swing is world.js's 0.45 s; at each key
  // World.doorOpen is at its old end, 0.45 s later at its new end, and the
  // door machine then agrees.
  for (const s of Adapter.frontDoorSwings(solved)) {
    const e = s.event, len = e.end - e.start;
    if (Math.abs(len - 0.45) > 1e-9) error("adapter", e.id, `swings for ${fmt(len)} s; world.js's door swings for 0.45`);
    const before = World.doorOpen(e.start), after = World.doorOpen(e.start + 0.45), want = s.to === "open" ? [0, 1] : [1, 0];
    if (Math.abs(before - want[0]) > 1e-9 || Math.abs(after - want[1]) > 1e-9) error("adapter", e.id, `World.doorOpen is ${fmt(before)} at its start and ${fmt(after)} 0.45 s later, not ${want[0]} and ${want[1]}`);
    const state = Events.stateAt(solved, "front door", e.end);
    if (state !== s.to) error("adapter", e.id, `ends with the front door ${state}, but it swings ${s.to}`);
  }

  // adapter: world.js's door is a number (0 shut to 1 open) at every sample.
  for (let t = 0; t <= solved.end; t += STEP) { const o = World.doorOpen(t); if (!(o >= 0 && o <= 1)) { error("adapter", "front door", `World.doorOpen is ${o} at story ${fmt(t)}, not 0 to 1`); break; } }

  // shows: each item at least SHOWS_SHARE in its take's frame at every
  // sample of its span (a pane only while it is at least its written width).
  for (const t of crew.takes) for (const item of t.showing) {
    if (!Stage.THINGS.includes(item.what)) { error("shows", nameOf(t), `shows "${item.what}", which the stage doesn't know (${Stage.THINGS.join(", ")})`); continue; }
    if (!(item.until > item.from)) { error("shows", nameOf(t), `shows ${item.what} over no time (${fmt(item.from)} to ${fmt(item.until)})`); continue; }
    for (let m = item.from; m < item.until - 1e-9; m += STEP) {
      const fr = frames[frameIndex(m)];
      if (fr.f.shot !== t.shot) continue;
      const view = fr.views.find((x) => x.v.take === t);
      if (!view || !view.v.full) continue;
      const r = shownIn(view, fr.f.story, item.what);
      if (r.share < SHOWS_SHARE) { error("shows", nameOf(t), `claims ${item.what}, which ${r.why} at movie ${fmt(m)} (story ${fmt(fr.f.story)})`); break; }
    }
  }

  // line: at each cut, characters both views of one room show keep their
  // left and right (a split's panes each against the view of its room).
  for (let i = 1; i < crew.shots.length; i++) {
    const a = crew.shots[i - 1], b = crew.shots[i], m = b.movieStart;
    if (b.crosses) continue;
    const out = camAt(Math.max(0, m - LINE_GAP)), inn = camAt(m + LINE_GAP);
    const seen = (fr, view) => LINE_CHARACTERS.map((c) => ({ c, r: shownIn(view, fr.f.story, c) })).filter((x) => x.r.share >= SEEN_SHARE);
    for (const va of out.views) for (const vb of inn.views) {
      if (roomOf(va.v.camera.pos) !== roomOf(vb.v.camera.pos)) continue;
      const sa = seen(out, va), sb = seen(inn, vb);
      for (const x of sa) for (const y of sa) {
        if (x.c >= y.c) continue;
        const bx = sb.find((z) => z.c === x.c), by = sb.find((z) => z.c === y.c);
        if (!bx || !by) continue;
        if ((x.r.box.cx < y.r.box.cx) !== (bx.r.box.cx < by.r.box.cx))
          error("line", b.id, `swaps ${x.c} and ${y.c} left and right across the cut from ${a.id} at movie ${fmt(m)} (write crosses: "<why>" if it means to)`);
      }
    }
  }

  // camera place: no camera stands within CAMERA_CLEAR_OF_TREE of the
  // lying tree's axis (it would be inside its branches).
  const inTree = new Set();
  for (const fr of frames) for (const view of fr.views) {
    const p = view.v.camera.pos, t = Stage.treeAt(solved, fr.f.story), id = nameOf(view.v.take);
    if (t.state === "in the truck" || inTree.has(id)) continue;
    const d = pointToSegment([p[0], p[2]], [t.base[0], t.base[2]], [t.tip[0], t.tip[2]]);
    if (d < t.r) { inTree.add(id); error("camera place", id, `stands ${d.toFixed(2)} m from the tree's axis at movie ${fmt(fr.f.movie)}, inside its branches (radius ${t.r.toFixed(2)})`); }
  }

  // camera moves: the cameras are free, so the only limit is sanity: within
  // a take no camera jumps (it travels at most MOST_SPEED m/s, pans at most
  // MOST_PAN degrees a second, zooms at most MOST_ZOOM degrees a second) or
  // jerks (its travel and its pan change speed by at most MOST_ACCEL m/s
  // and MOST_PAN_ACCEL degrees a second, each per second).
  const angle = (a, b) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI; };
  const unit = (c) => { const v = [c.at[0] - c.pos[0], c.at[1] - c.pos[1], c.at[2] - c.pos[2]], L = Math.hypot(...v) || 1; return v.map((x) => x / L); };
  for (const t of crew.takes) {
    const s = t.shot, n = Math.floor((s.movieEnd - s.movieStart) / STEP);
    const cams = [];
    for (let i = 0; i <= n; i++) cams.push(crew.cameraOf(t, Math.min(s.movieEnd - 1e-6, s.movieStart + i * STEP)));
    let lastV = null, lastP = null, bad = null;
    // The crew's one declared jolt (the first sproing's knock) is exempt over its own span.
    const sh = s.plan && s.plan.shake, hit = sh ? clock.shownAt(Events.timeAt(solved, sh.on)) : null;
    const jolting = (m) => sh && m >= hit - 1e-9 && m <= hit + g.Cameras.SHAKE_FOR + STEP;
    for (let i = 1; i < cams.length && !bad; i++) {
      const a = cams[i - 1], b = cams[i], m = s.movieStart + i * STEP;
      if (jolting(m)) { lastV = null; lastP = null; continue; }
      const v = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]) / STEP, pan = angle(unit(a), unit(b)) / STEP, zoom = Math.abs(b.fov - a.fov) / STEP;
      if (v > MOST_SPEED) bad = `moves its camera at ${v.toFixed(1)} m/s at movie ${fmt(m)} (at most ${MOST_SPEED}: no jumps within a shot)`;
      else if (pan > MOST_PAN) bad = `pans ${pan.toFixed(0)} degrees a second at movie ${fmt(m)} (at most ${MOST_PAN})`;
      else if (zoom > MOST_ZOOM) bad = `zooms ${zoom.toFixed(0)} degrees a second at movie ${fmt(m)} (at most ${MOST_ZOOM})`;
      else if (lastV != null && Math.abs(v - lastV) / STEP > MOST_ACCEL) bad = `changes its camera's speed by ${(Math.abs(v - lastV) / STEP).toFixed(1)} m/s a second at movie ${fmt(m)} (at most ${MOST_ACCEL}: smooth moves)`;
      else if (lastP != null && Math.abs(pan - lastP) / STEP > MOST_PAN_ACCEL) bad = `changes its pan's speed by ${(Math.abs(pan - lastP) / STEP).toFixed(0)} degrees a second a second at movie ${fmt(m)} (at most ${MOST_PAN_ACCEL}: smooth moves)`;
      lastV = v; lastP = pan;
    }
    if (bad) error("camera moves", nameOf(t), bad);
  }

  // holds in shots: a hold plays inside one shot; a skip lands on a cut.
  for (const h of clock.holds) {
    const m0 = clock.shownAt(h.at);
    if (h.skip) {
      if (!crew.shots.some((s) => Math.abs(s.movieStart - m0) < 1e-6)) error("holds", g.Clock.describe(h.anchor), `skips the story at movie ${fmt(m0)}, where no shot starts: a skip lands on a cut`);
      continue;
    }
    const a = crew.liveAt(m0).shot, b = crew.liveAt(m0 + h.for - 1e-6).shot;
    if (a !== b) error("holds", g.Clock.describe(h.anchor), `starts in shot ${a.id} and ends in ${b.id}: a hold plays inside one shot`);
  }

  // The thing an event's actor is on stage, or its `seen`.
  const thingOf = (e) => (e.seen != null ? e.seen : Stage.THINGS.includes(e.actor) ? e.actor : null);
  const onScreen = (name, m) => { const fr = frames[frameIndex(m)]; return shownShare(fr, name).share >= SEEN_SHARE; };

  // two seconds: each story beat is readable on screen: its actor (or its
  // seen) is on screen TWO_SECONDS movie seconds in all, in any shots
  // (across cuts, or in a cutaway to it), from the beat's start to
  // READ_GRACE after its span (at least TWO_SECONDS long) ends.
  for (const e of solved.events) {
    if (!e.story) continue;
    const what = thingOf(e);
    if (!what) { error("two seconds", e.id, `is a story event of ${e.actor}, which the stage doesn't show`); continue; }
    const m0 = clock.shownAt(e.start), m1 = Math.min(movie.length, Math.max(m0 + TWO_SECONDS, clock.shownAt(e.end)) + READ_GRACE);
    let shown = 0, missed = null;
    for (let m = m0; m < m1 - 1e-9; m += STEP) { if (onScreen(what, m)) shown += STEP; else if (!missed) missed = m; }
    if (shown < TWO_SECONDS - 1e-9) {
      const fr = frames[frameIndex(missed)];
      error("two seconds", e.id, `has ${what} on screen ${shown.toFixed(1)} movie s in all (at least ${TWO_SECONDS}), first off at movie ${fmt(missed)} (shot ${fr.f.shot.id}: ${shownShare(fr, what).why})`);
    }
  }

  // covered and cropped, in two tiers. Read: at most MOST_COVERED covered
  // by nearer things, furniture or walls, and at most MOST_OUT outside its
  // frame or pane (Stage.coverage), sampled every COVER_STEP.
  //  - Strict: through every story event's movie seconds (its start to its
  //    end, at least TWO_SECONDS, holds included), its thing (its actor or
  //    its seen) reads at every sample, and every stage thing its changes
  //    move (the prop the beat is about) PROP_WINDOW either side of each
  //    change, in the view that shows each best.
  //    Each is reported once, at its first failing sample.
  //  - Scenery: each other shows item of a take reads in at least
  //    SCENERY_SHARE of its samples while its view is full (the front door
  //    while the tree is carried past it). A payoff's actor is strict above,
  //    whatever its shot's shows say.
  const coverCache = new Map();
  const coverIn = (k, vi, name) => {
    const key = `${k} ${vi} ${name}`;
    if (!coverCache.has(key)) { const fr = frames[k]; coverCache.set(key, Stage.coverage(fr.views[vi].cam, solved, name, fr.f.story)); }
    return coverCache.get(key);
  };
  const badness = (c) => (c ? Math.max(c.covered / MOST_COVERED, c.out / MOST_OUT) : Infinity);
  const describe = (c) => (!c ? "not in view" : c.covered > MOST_COVERED ? `${Math.round(c.covered * 100)}% covered (most by ${c.by})` : `${Math.round(c.out * 100)}% outside its frame`);
  for (const e of solved.events) {
    if (!e.story) continue;
    const actor = thingOf(e);
    if (!actor) continue;
    // Its actor through its seconds; each prop it changes from PROP_WINDOW before its change to PROP_WINDOW after.
    const spans = [{ what: actor }];
    for (const [machine, list] of solved.changes) {
      if (machine === actor || !Stage.THINGS.includes(machine)) continue;
      for (const mv of list) if (mv.id === e.id) { const mc = clock.movieAt(mv.time); spans.push({ what: machine, from: Math.max(0, mc - PROP_WINDOW), to: mc + PROP_WINDOW }); }
    }
    const done = new Set();
    for (const { what, from, to } of spans) {
      if (done.has(what)) continue;
      // A walk out through a doorway ends its actor's seconds EXIT_LEAD before the crossing.
      const exit = e.mover === what && e.motion && (e.motion.crossings || []).find((c) => FloorPlan.openings.some((o) => o.name === c.name));
      const m0 = from != null ? from : clock.shownAt(e.start), m1 = to != null ? to : Math.max(m0 + TWO_SECONDS, clock.shownAt(exit ? Math.min(e.end, e.start + exit.time - EXIT_LEAD) : e.end));
      for (let m = Math.ceil(m0 / COVER_STEP - 1e-9) * COVER_STEP; m < Math.min(m1, movie.length) - 1e-9; m += COVER_STEP) {
        const k = frameIndex(m), fr = frames[k];
        // Its best view (a view that doesn't show it at all is the two-seconds check's).
        let best = null;
        // A take's declared foreground (the knock: his body between the lens
        // and the tree) may crop at the frame's edge; it is still never covered.
        const fg = (fr.f.shot.plan && fr.f.shot.plan.foreground && fr.f.shot.plan.foreground.what) || [];
        fr.views.forEach((view, vi) => { let c = coverIn(k, vi, what); if (c && fg.includes(what)) c = { ...c, out: 0 }; if (c && c.out < 1 && (!best || badness(c) < badness(best))) best = c; });
        if (best && badness(best) > 1) { done.add(what); error("covered", e.id, `has ${what} ${describe(best)} at movie ${fmt(fr.f.movie)} (shot ${fr.f.shot.id})`); break; }
      }
    }
  }
  for (const t of crew.takes) for (const item of t.showing) {
    if (!Stage.THINGS.includes(item.what)) continue;
    let n = 0, good = 0, worst = null, worstAt = 0;
    for (let m = Math.ceil(item.from / COVER_STEP - 1e-9) * COVER_STEP; m < item.until - 1e-9; m += COVER_STEP) {
      const k = frameIndex(m), fr = frames[k];
      if (fr.f.shot !== t.shot) continue;
      const vi = fr.views.findIndex((x) => x.v.take === t);
      if (vi < 0 || !fr.views[vi].v.full) continue;
      const c = coverIn(k, vi, item.what);
      n++;
      if (badness(c) <= 1) good++;
      else if (!worst || badness(c) > badness(worst)) { worst = c; worstAt = fr.f.movie; }
    }
    if (n && good / n < SCENERY_SHARE) error("covered", nameOf(t), `claims ${item.what}, which reads in only ${Math.round((good / n) * 100)}% of its samples (at least ${Math.round(SCENERY_SHARE * 100)}%; worst ${describe(worst)} at movie ${fmt(worstAt)})`);
  }

  // overlap: two characters' middles closer than CLOSEST, or a character
  // inside a prop's footprint it doesn't handle.
  const chars = Object.keys(Story.characters), reported = new Set();
  for (let t = 0; t <= solved.end; t += OVERLAP_STEP) {
    const at = Object.fromEntries(chars.map((c) => [c, Events.positionAt(solved, c, t)]));
    for (let i = 0; i < chars.length; i++) for (let j = i + 1; j < chars.length; j++) {
      const a = chars[i], b = chars[j], d = Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]), key = `${a} ${b}`;
      if (d < CLOSEST && !reported.has(key)) { reported.add(key); error("overlap", `${a}/${b}`, `are ${d.toFixed(2)} m apart at story ${fmt(t)} (at least ${CLOSEST})`); }
    }
    for (const [prop, f] of Object.entries(FOOTPRINTS)) {
      const b = Stage.bounds(solved, prop, t);
      if (!b) continue;
      for (const c of chars) {
        if (f.handlers.includes(c)) continue;
        const key = `${c} in ${prop}`, p = at[c];
        if (!reported.has(key) && p[0] > b.x0 && p[0] < b.x1 && p[1] > b.z0 && p[1] < b.z1 && prop !== "tree") { reported.add(key); error("overlap", c, `stands inside the ${prop}'s footprint at story ${fmt(t)}`); }
        if (prop === "tree" && !reported.has(key)) {
          const fp = Stage.treeFootprint(solved, t), u = alongSegment(p, fp.a, fp.b);
          if (pointToSegment(p, fp.a, fp.b) < fp.ra + (fp.rb - fp.ra) * u) { reported.add(key); error("overlap", c, `stands inside the tree's footprint at story ${fmt(t)}`); }
        }
      }
    }
  }
  return movie;
}

// How far along the segment a-b (0 to 1) its nearest point to floor point p is.
export function alongSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz;
  return L > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)) : 0;
}
// The distance from floor point p to the segment a-b.
export function pointToSegment(p, a, b) {
  const u = alongSegment(p, a, b);
  return Math.hypot(p[0] - a[0] - u * (b[0] - a[0]), p[1] - a[1] - u * (b[1] - a[1]));
}
