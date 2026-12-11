// The crew at work: which operator is live at a movie second and with what
// camera, and where every operator (live or not) stands at a story second,
// set-up walks included. The data is story/crew.js (positions, operators,
// the chair, set-ups) and each scene's `shots`.
//
// A shot, as a scene writes it:
//
//   { id: "1a", title: "the street", with: "1.1",      // its start: an anchor, as a hold's
//     operator: "A", position: "window", aim: [8.0, 1.0, 13.8], fov: 46,
//     move: { with: "1.1", to: { after: "1.3a" }, aim: [...], fov: 30, dolly: [dx, dy, dz] },
//     technique: "establishing", why: "...",
//     shows: ["robot", { what: "wife", until: { after: "1.7a" } }],
//     crosses: "<why>" }                              // a cut that may swap left and right
//
// A shot runs until the next shot starts. Its camera moves (`move`, eased
// over the movie seconds between its two anchors, and any hold's `cam`
// push inside it) are on the movie clock, so a hold never freezes a pan.
"use strict";

const Crew = (() => {
  const SHOT_FIELDS = ["id", "title", "with", "after", "plus", "operator", "position", "aim", "fov", "move", "technique", "why", "shows", "crosses"];
  const MOVE_FIELDS = ["with", "after", "plus", "to", "aim", "fov", "dolly"];
  const SHOW_FIELDS = ["what", "from", "until"];
  // The techniques a shot may name (the old card's list, without the
  // cutaway, which v2 doesn't use).
  const TECHNIQUES = ["establishing", "wide", "medium", "close-up", "extreme-close-up", "insert", "reaction", "two-shot",
    "over-the-shoulder", "tracking", "pan", "push-in", "split-screen", "box-in-box"];
  // A set-up: packing up and setting down (story seconds, split either side
  // of the walk), and the walking speed (metres per story second).
  const SETUP_PACK = 3.0, SETUP_SPEED = 1.0;
  // An operator's body under the camera: its width, how far it reaches
  // below the camera and above it (metres).
  const BODY = { w: 0.5, below: 1.6, above: 0.2 };
  // The director in his chair.
  const CHAIR = { w: 0.6, h: 1.3 };

  const smooth = (u) => u * u * (3 - 2 * u);
  const clamp01 = (u) => Math.max(0, Math.min(1, u));
  const lerp3 = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

  // Every scene's shots, in scene and file order, each with its scene.
  function gather(story) {
    const out = [];
    for (const n of Object.keys(story.scenes).map(Number).sort((a, b) => a - b))
      for (const s of story.scenes[n].shots || []) out.push({ ...s, scene: n });
    return out;
  }

  // The format's own errors in one shot, as messages.
  function lint(shot, crew) {
    const out = [];
    for (const k of Object.keys(shot)) if (!SHOT_FIELDS.includes(k) && k !== "scene") out.push(`has an unknown field "${k}"`);
    if (!crew.operators[shot.operator]) out.push(`names an unknown operator "${shot.operator}"`);
    if (!crew.positions[shot.position]) out.push(`names an unknown position "${shot.position}"`);
    if (!TECHNIQUES.includes(shot.technique)) out.push(`has technique "${shot.technique}", not one of ${TECHNIQUES.join(", ")}`);
    if (!shot.why) out.push("says no why");
    if (!Array.isArray(shot.shows) || !shot.shows.length) out.push("shows nothing");
    for (const s of shot.shows || []) if (typeof s !== "string") for (const k of Object.keys(s)) if (!SHOW_FIELDS.includes(k)) out.push(`has a shows item with an unknown field "${k}"`);
    if (shot.move) for (const k of Object.keys(shot.move)) if (!MOVE_FIELDS.includes(k)) out.push(`has a move with an unknown field "${k}"`);
    return out;
  }

  // The crew's plan over the solved story and its clock: every shot with
  // its spans, every set-up walk, and the questions the player and the
  // checks ask. `length` is the movie's length in movie seconds.
  function plan(story, solved, clock, length) {
    const crew = story.crew, holds = clock.holds;
    const shots = gather(story).map((s) => {
      const bad = lint(s, crew);
      if (bad.length) throw new Error(`shot ${s.id} ${bad[0]}`);
      const storyStart = Events.timeAt(solved, s);
      return { ...s, storyStart, movieStart: clock.shownAt(storyStart), pos: crew.positions[s.position] };
    });
    for (let i = 1; i < shots.length; i++) if (shots[i].movieStart < shots[i - 1].movieStart) throw new Error(`shot ${shots[i].id} starts before shot ${shots[i - 1].id}`);
    if (!shots.length) throw new Error("no shots");
    shots.forEach((s, i) => {
      s.movieEnd = i + 1 < shots.length ? shots[i + 1].movieStart : length;
      s.storyEnd = clock.clockAt(s.movieEnd).story;
      if (s.move) {
        s.moveFrom = clock.shownAt(Events.timeAt(solved, s.move));
        s.moveTo = clock.shownAt(Events.timeAt(solved, s.move.to));
        if (!(s.moveTo > s.moveFrom)) throw new Error(`shot ${s.id}'s move ends (${s.moveTo.toFixed(2)}) no later than it starts (${s.moveFrom.toFixed(2)})`);
      }
      // The holds whose camera moves play inside this shot.
      s.pushes = holds.filter((h) => h.cam && clock.shownAt(h.at) >= s.movieStart && clock.shownAt(h.at) < s.movieEnd)
        .map((h) => ({ hold: h, from: clock.shownAt(h.at), for: h.for, push: h.cam.push || 0 }));
      // Each shows item, with its movie span inside the shot.
      s.showing = s.shows.map((x) => {
        const item = typeof x === "string" ? { what: x } : x;
        const from = item.from ? Math.max(s.movieStart, clock.shownAt(Events.timeAt(solved, item.from))) : s.movieStart;
        const until = item.until ? Math.min(s.movieEnd, clock.shownAt(Events.timeAt(solved, item.until))) : s.movieEnd;
        return { what: item.what, from, until };
      });
    });

    // The camera of shot `s` at movie second m: { pos, at, fov }.
    function cameraOf(s, m) {
      let pos = s.pos, at = s.aim, fov = s.fov;
      if (s.move) {
        const u = smooth(clamp01((m - s.moveFrom) / (s.moveTo - s.moveFrom)));
        if (s.move.aim) at = lerp3(at, s.move.aim, u);
        if (s.move.fov != null) fov = fov + (s.move.fov - fov) * u;
        if (s.move.dolly) pos = pos.map((v, i) => v + s.move.dolly[i] * u);
      }
      for (const p of s.pushes) {
        const u = smooth(clamp01((m - p.from) / p.for));
        pos = lerp3(pos, at, p.push * u);
      }
      return { pos, at, fov };
    }

    // The shot live at movie second m, and its camera.
    function liveAt(m) {
      let s = shots[0];
      for (const x of shots) if (m >= x.movieStart) s = x;
      return { shot: s, camera: cameraOf(s, m) };
    }

    // The set-ups, resolved: each walk's story seconds and its route on the floor.
    const setups = crew.setups.map((u) => {
      if (!crew.operators[u.operator]) throw new Error(`a set-up names an unknown operator "${u.operator}"`);
      if (!crew.positions[u.to]) throw new Error(`${u.operator}'s set-up goes to an unknown position "${u.to}"`);
      return { ...u, leavesAt: Events.timeAt(solved, u.leaves) };
    }).sort((a, b) => a.leavesAt - b.leavesAt);
    const walks = [];
    const placeOf = {};
    for (const [op, o] of Object.entries(crew.operators)) placeOf[op] = o.start;
    for (const u of setups) {
      const from = crew.positions[placeOf[u.operator]], to = crew.positions[u.to];
      const route = FloorPlan.path([[from[0], from[2]], ...(u.via || []), [to[0], to[2]]]);
      const arrives = u.leavesAt + SETUP_PACK + route.length / SETUP_SPEED;
      walks.push({ ...u, fromName: placeOf[u.operator], from, toPos: to, route, arrives });
      placeOf[u.operator] = u.to;
    }

    // Where operator `op` stands at story second t: [x, y, z] (y the
    // camera's height), and whether walking.
    function whereAt(op, t) {
      let pos = crew.positions[crew.operators[op].start], walking = null;
      for (const w of walks) {
        if (w.operator !== op || t < w.leavesAt) continue;
        if (t >= w.arrives) { pos = w.toPos; continue; }
        const d = Math.max(0, Math.min(w.route.length, (t - w.leavesAt - SETUP_PACK / 2) * SETUP_SPEED));
        const p = FloorPlan.pointAt(w.route, d), y = w.from[1] + (w.toPos[1] - w.from[1]) * (d / Math.max(w.route.length, 1e-9));
        pos = [p.x, y, p.z]; walking = w;
      }
      return { pos, walking };
    }

    // An operator's body as a box, standing under the camera at `pos`.
    const bodyBox = (pos) => ({ x0: pos[0] - BODY.w / 2, x1: pos[0] + BODY.w / 2, y0: Math.max(0, pos[1] - BODY.below), y1: pos[1] + BODY.above, z0: pos[2] - BODY.w / 2, z1: pos[2] + BODY.w / 2 });
    const chairBox = () => ({ x0: crew.chair[0] - CHAIR.w / 2, x1: crew.chair[0] + CHAIR.w / 2, y0: crew.chair[1], y1: crew.chair[1] + CHAIR.h, z0: crew.chair[2] - CHAIR.w / 2, z1: crew.chair[2] + CHAIR.w / 2 });

    return { shots, walks, liveAt, cameraOf, whereAt, bodyBox, chairBox };
  }

  return { gather, lint, plan, TECHNIQUES, SETUP_PACK, SETUP_SPEED };
})();
