// The camera checks (engine-design.md section 3), over the movie the player
// plays (Movie.make): adapter, shots, shows, line, crew in frame, crew,
// camera moves, holds in shots, skips at cuts, two seconds, covered (and
// cropped), off screen and overlap. They sample the movie clock every STEP movie seconds and ask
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
// Every `story: true` event gets this many movie seconds on screen from its start.
export const TWO_SECONDS = 2.0;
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
// Within one shot: a dolly (metres) and a zoom (degrees of field of view).
export const MOST_DOLLY = 1.0, MOST_ZOOM = 20;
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
  catch (x) { error(/shot|set-up|operator|position/.test(x.message) ? "shots" : "adapter", "-", x.message); return; }
  const { solved, clock, crew } = movie;
  const W = 960, H = 540;
  // A frame's views (one, or a split's panes), each with its projection
  // onto its own part of the frame.
  const camAt = (m) => { const f = movie.frameAt(m); return { f, views: f.views.map((v) => ({ v, cam: Camera.make(v.camera, W * (v.rect[1] - v.rect[0]), H) })) }; };
  const samples = [];
  for (let m = 0; m < movie.length; m += STEP) samples.push(+m.toFixed(6));
  // Each sample's frame and cameras, once.
  const frames = samples.map((m) => camAt(m));
  const frameIndex = (m) => Math.max(0, Math.min(frames.length - 1, Math.round(m / STEP)));
  const shownIn = (view, story, name) => Stage.shown(view.cam, solved, name, story);
  // The best any view of the frame does for `name`.
  const shownShare = (fr, name) => {
    let best = { share: 0, why: "is in no view" };
    for (const view of fr.views) { const r = shownIn(view, fr.f.story, name); if (r.share > best.share || !best.box) best = r; }
    return best;
  };
  // A take's name in a message: the shot's id, and the pane's operator.
  const nameOf = (t) => (t.shot.panes ? `${t.shot.id}/${t.operator}` : t.shot.id);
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

  // crew in frame: an operator not live, the director's chair, and every
  // set-up walk stay out of every live view, unless hidden behind a wall.
  const operators = Object.keys(Story.crew.operators);
  const reportedCrew = new Set();
  for (const fr of frames) {
    const live = fr.views.map((x) => x.v.operator), story = fr.f.story;
    const others = operators.filter((o) => !live.includes(o)).map((o) => ({ who: `operator ${o}`, box: crew.bodyBox(crew.whereAt(o, story).pos), walking: crew.whereAt(o, story).walking }));
    others.push({ who: "the director's chair", box: crew.chairBox() });
    for (const view of fr.views) for (const o of others) {
      const id = nameOf(view.v.take), key = `${id} ${o.who}`;
      if (reportedCrew.has(key)) continue;
      const s = Camera.boxOnScreen(view.cam, o.box);
      if (s.behind || s.inside <= 0) continue;
      const mid = Stage.centreOf(o.box), top = [mid[0], o.box.y1, mid[2]];
      if (Stage.hidden(view.cam.C, mid, story) && Stage.hidden(view.cam.C, top, story)) continue;
      reportedCrew.add(key);
      error("crew in frame", id, `has ${o.who}${o.walking ? " (walking a set-up)" : ""} in frame at movie ${fmt(fr.f.movie)}`);
    }
  }

  // crew: a set-up fits before the operator's next shot, isn't walked while
  // live, and its route crosses no wall, hedge or furniture; the outdoor
  // crew stays outdoors; no live camera stands inside a prop's footprint.
  for (const w of crew.walks) {
    const theirs = crew.takes.filter((t) => t.operator === w.operator);
    const next = theirs.find((t) => t.shot.storyStart >= w.leavesAt);
    if (next && next.position === w.to && next.shot.storyStart < w.arrives) error("crew", nameOf(next), `needs ${w.operator} at ${w.to} at story ${fmt(next.shot.storyStart)}, but the set-up from ${w.fromName} (${w.route.length.toFixed(1)} m) arrives at ${fmt(w.arrives)}`);
    for (const t of theirs) if (t.shot.storyStart < w.arrives && t.shot.storyEnd > w.leavesAt) error("crew", nameOf(t), `has ${w.operator} live while walking the set-up to ${w.to} (story ${fmt(w.leavesAt)} to ${fmt(w.arrives)})`);
    for (const b of FloorPlan.blocked(w.route)) error("crew", w.operator, `walks the set-up to ${w.to} through ${b.what}`);
    if (Story.crew.operators[w.operator].outdoors && FloorPlan.roomAt([w.toPos[0], w.toPos[2]]) !== "outdoors") error("crew", w.operator, `is outdoor crew, but sets up at ${w.to}, indoors`);
  }
  for (const t of crew.takes) {
    if (Story.crew.operators[t.operator].outdoors !== (FloorPlan.roomAt([t.pos[0], t.pos[2]]) === "outdoors")) error("crew", nameOf(t), `puts ${t.operator} at ${t.position}, which isn't where ${t.operator} works`);
    const at = crew.whereAt(t.operator, t.shot.storyStart);
    if (at.walking || Math.hypot(at.pos[0] - t.pos[0], at.pos[2] - t.pos[2]) > 1e-6) error("crew", nameOf(t), `needs ${t.operator} at ${t.position}, but ${t.operator} is ${at.walking ? "walking a set-up" : "at " + at.pos.map((v) => v.toFixed(1)).join(", ")} then (a set-up must take them there)`);
  }
  const inTree = new Set();
  for (const fr of frames) for (const view of fr.views) {
    const p = view.v.camera.pos, t = Stage.treeAt(solved, fr.f.story), id = nameOf(view.v.take);
    if (t.state === "in the truck" || inTree.has(id)) continue;
    const d = pointToSegment([p[0], p[2]], [t.base[0], t.base[2]], [t.tip[0], t.tip[2]]);
    if (d < CAMERA_CLEAR_OF_TREE) { inTree.add(id); error("crew", id, `stands ${d.toFixed(2)} m from the tree's axis at movie ${fmt(fr.f.movie)} (at least ${CAMERA_CLEAR_OF_TREE})`); }
  }

  // camera moves: within a take, a dolly (its move and its holds' pushes)
  // of at most MOST_DOLLY metres and a zoom of at most MOST_ZOOM degrees.
  for (const t of crew.takes) {
    const start = crew.cameraOf(t, t.shot.movieStart), end = crew.cameraOf(t, t.shot.movieEnd - 1e-6);
    const dolly = Math.hypot(end.pos[0] - start.pos[0], end.pos[1] - start.pos[1], end.pos[2] - start.pos[2]);
    if (dolly > MOST_DOLLY + 1e-9) error("camera moves", nameOf(t), `dollies ${dolly.toFixed(2)} m (its move and its holds' pushes), more than ${MOST_DOLLY}`);
    const zoom = Math.abs(end.fov - start.fov);
    if (zoom > MOST_ZOOM + 1e-9) error("camera moves", nameOf(t), `zooms ${zoom.toFixed(1)} degrees, more than ${MOST_ZOOM}`);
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

  // two seconds: each story event's actor (or its seen) is on screen for
  // TWO_SECONDS movie seconds from the event's start.
  for (const e of solved.events) {
    if (!e.story) continue;
    const what = thingOf(e);
    if (!what) { error("two seconds", e.id, `is a story event of ${e.actor}, which the stage doesn't show`); continue; }
    const m0 = clock.shownAt(e.start);
    for (let m = m0; m < m0 + TWO_SECONDS - 1e-9; m += STEP) {
      if (onScreen(what, m)) continue;
      const fr = frames[frameIndex(m)];
      error("two seconds", e.id, `has ${what} off screen at movie ${fmt(m)}, ${(m - m0).toFixed(1)} s after it starts (shot ${fr.f.shot.id}: ${shownShare(fr, what).why})`);
      break;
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
        fr.views.forEach((view, vi) => { const c = coverIn(k, vi, what); if (c && c.out < 1 && (!best || badness(c) < badness(best))) best = c; });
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

  // off screen: every state change is seen (its actor, its seen, or the
  // changed machine's own thing on screen within CHANGE_WINDOW of it),
  // unless its event is heard or says it is off screen.
  for (const [machine, list] of solved.changes) for (const mv of list) {
    const e = solved.byId.get(mv.id);
    if (e.heard != null || e.offscreen != null) continue;
    const names = [thingOf(e), Stage.THINGS.includes(machine) ? machine : null].filter(Boolean);
    const mc = clock.movieAt(mv.time);
    let seen = false;
    for (let m = Math.max(0, mc - CHANGE_WINDOW); m <= mc + CHANGE_WINDOW + 1e-9 && !seen; m += STEP) seen = names.some((n) => onScreen(n, m));
    if (!seen) error("off screen", e.id, `changes ${machine} (${mv.from} -> ${mv.to}) at movie ${fmt(mc)} with ${names.join(" and ") || "nothing it names"} off screen (shot ${frames[frameIndex(mc)].f.shot.id}); write heard or offscreen if it means to`);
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
