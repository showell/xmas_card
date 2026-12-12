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
//     subject: "dog",                                 // a reaction shot's main subject (else the latest beat's thing)
//     crosses: "<why>" }                              // a cut that may swap left and right
//
// A shot runs until the next shot starts. Its camera moves (`move`, eased
// over the movie seconds between its two anchors, and any hold's `cam`
// push inside it) are on the movie clock, so a hold never freezes a pan.
//
// A split screen is a shot of panes, each an operator's take with its own
// position, aim, lens, moves and shows, and the part of the frame's width
// it fills (`at`, 0 to 1, west on the left as the map is):
//
//   { id: "5a", title: "...", with: "5.1", technique: "split-screen", why: "...",
//     panes: [{ operator: "F", position: "kitchen corner", aim, fov, shows, at: [0, 0.5] },
//             { operator: "G", position: "fireside", aim, fov, shows, at: [0.5, 1] }],
//     opens: 0.6,                                     // movie seconds to ease open
//     closes: { with: "7.1@kitchen door", over: 0.5, to: 1 } }  // pane 1 grows to the full frame
//
// Opening, each pane eases from where its operator was in the shot before
// (the same operator at the same position), or from nothing at its own
// outer edge. Closing, the `to` pane grows to the whole frame and the
// others shrink to nothing at their outer edges. A pane's lens (`fov`) is
// the horizontal field of view across its written width; easing, the pane
// is a window onto that picture at the same scale, so it shows less or more
// of it, never a zoom.
"use strict";

const Crew = (() => {
  const SHOT_FIELDS = ["id", "title", "with", "after", "plus", "operator", "position", "aim", "fov", "move", "technique", "why", "shows", "subject", "crosses"];
  const SPLIT_FIELDS = ["id", "title", "with", "after", "plus", "technique", "why", "panes", "opens", "closes", "crosses"];
  const PANE_FIELDS = ["operator", "position", "aim", "fov", "move", "shows", "subject", "at"];
  const CLOSE_FIELDS = ["with", "after", "plus", "over", "to"];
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

  // The format's own errors in one take (a shot, or a pane of a split), as messages.
  function lintTake(take, crew, fields, what) {
    const out = [];
    for (const k of Object.keys(take)) if (!fields.includes(k) && k !== "scene") out.push(`has ${what} with an unknown field "${k}"`);
    if (!crew.operators[take.operator]) out.push(`names an unknown operator "${take.operator}"`);
    if (!crew.positions[take.position]) out.push(`names an unknown position "${take.position}"`);
    if (!Array.isArray(take.shows) || !take.shows.length) out.push(`shows nothing${what === "a pane" ? " in a pane" : ""}`);
    for (const s of take.shows || []) if (typeof s !== "string") for (const k of Object.keys(s)) if (!SHOW_FIELDS.includes(k)) out.push(`has a shows item with an unknown field "${k}"`);
    if (take.move) for (const k of Object.keys(take.move)) if (!MOVE_FIELDS.includes(k)) out.push(`has a move with an unknown field "${k}"`);
    return out;
  }
  // The format's own errors in one shot, as messages.
  function lint(shot, crew) {
    const out = [];
    if (!TECHNIQUES.includes(shot.technique)) out.push(`has technique "${shot.technique}", not one of ${TECHNIQUES.join(", ")}`);
    if (!shot.why) out.push("says no why");
    if (!shot.panes) return [...out, ...lintTake(shot, crew, SHOT_FIELDS, "a field")].map((m) => m.replace("has a field with", "has"));
    for (const k of Object.keys(shot)) if (!SPLIT_FIELDS.includes(k) && k !== "scene") out.push(`is a split with an unknown field "${k}"`);
    if (!Array.isArray(shot.panes) || shot.panes.length < 2) return [...out, "is a split with fewer than two panes"];
    let edge = 0;
    for (const p of shot.panes) {
      out.push(...lintTake(p, crew, PANE_FIELDS, "a pane"));
      if (!Array.isArray(p.at) || p.at.length !== 2 || !(p.at[0] >= 0 && p.at[1] > p.at[0] && p.at[1] <= 1)) out.push(`has a pane at ${JSON.stringify(p.at)}, not [from, to] within 0 to 1`);
      else if (Math.abs(p.at[0] - edge) > 1e-9) out.push(`has panes that don't tile the frame left to right (one starts at ${p.at[0]}, not ${edge})`);
      else edge = p.at[1];
    }
    if (Math.abs(edge - 1) > 1e-9) out.push(`has panes that end at ${edge}, not the frame's right edge`);
    const ops = shot.panes.map((p) => p.operator);
    if (new Set(ops).size !== ops.length) out.push(`puts one operator in two panes (${ops.join(", ")})`);
    if (shot.closes) {
      for (const k of Object.keys(shot.closes)) if (!CLOSE_FIELDS.includes(k)) out.push(`closes with an unknown field "${k}"`);
      if (!(shot.closes.over > 0) || !(shot.closes.to in shot.panes)) out.push("closes with no over (movie seconds) or no pane to grow (to)");
    }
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
      const shot = { ...s, storyStart, movieStart: clock.shownAt(storyStart) };
      // Its takes: the shot itself, or each pane of a split.
      shot.takes = s.panes ? s.panes.map((p, i) => ({ ...p, shot, pane: i })) : [shot];
      for (const t of shot.takes) { t.pos = crew.positions[t.position]; if (!s.panes) t.shot = shot; }
      return shot;
    });
    for (let i = 1; i < shots.length; i++) if (shots[i].movieStart < shots[i - 1].movieStart) throw new Error(`shot ${shots[i].id} starts before shot ${shots[i - 1].id}`);
    if (!shots.length) throw new Error("no shots");
    shots.forEach((s, i) => {
      s.movieEnd = i + 1 < shots.length ? shots[i + 1].movieStart : length;
      s.storyEnd = clock.clockAt(s.movieEnd).story;
      s.before = i > 0 ? shots[i - 1] : null;
      if (s.closes) {
        s.closeFrom = clock.shownAt(Events.timeAt(solved, s.closes));
        if (!(s.closeFrom >= s.movieStart && s.closeFrom + s.closes.over <= s.movieEnd + 1e-9)) throw new Error(`shot ${s.id} closes at movie ${s.closeFrom.toFixed(2)}, not within the shot (${s.movieStart.toFixed(2)} to ${s.movieEnd.toFixed(2)})`);
      }
      for (const t of s.takes) {
        if (t.move) {
          t.moveFrom = clock.shownAt(Events.timeAt(solved, t.move));
          t.moveTo = clock.shownAt(Events.timeAt(solved, t.move.to));
          if (!(t.moveTo > t.moveFrom)) throw new Error(`shot ${s.id}'s move ends (${t.moveTo.toFixed(2)}) no later than it starts (${t.moveFrom.toFixed(2)})`);
        }
        // The holds whose camera moves play inside this shot (in every pane).
        t.pushes = holds.filter((h) => h.cam && clock.shownAt(h.at) >= s.movieStart && clock.shownAt(h.at) < s.movieEnd)
          .map((h) => ({ hold: h, from: clock.shownAt(h.at), for: h.for, push: h.cam.push || 0 }));
        // Each shows item, with its movie span inside the shot.
        t.showing = t.shows.map((x) => {
          const item = typeof x === "string" ? { what: x } : x;
          const from = item.from ? Math.max(s.movieStart, clock.shownAt(Events.timeAt(solved, item.from))) : s.movieStart;
          const until = item.until ? Math.min(s.movieEnd, clock.shownAt(Events.timeAt(solved, item.until))) : s.movieEnd;
          return { what: item.what, from, until };
        });
      }
    });

    // The part of the frame's width take `t` fills at movie second m: [x0, x1].
    function rectOf(t, m) {
      const s = t.shot, final = t.at || [0, 1], nothing = final[0] === 0 && final[1] < 1 ? [0, 0] : final[1] === 1 && final[0] > 0 ? [1, 1] : final;
      let r = final;
      if (s.panes && s.opens && s.before) {
        // From its operator's own part of the frame before, or the whole
        // frame if the shot before was a full frame of the same room.
        const was = s.before.takes.find((x) => x.operator === t.operator && x.position === t.position);
        const sameRoom = !was && !s.before.panes && FloorPlan.roomAt([s.before.pos[0], s.before.pos[2]]) === FloorPlan.roomAt([t.pos[0], t.pos[2]]);
        const from = was ? (was.at || [0, 1]) : sameRoom ? [0, 1] : nothing, u = smooth(clamp01((m - s.movieStart) / s.opens));
        r = [from[0] + (final[0] - from[0]) * u, from[1] + (final[1] - from[1]) * u];
      }
      if (s.closes && m >= s.closeFrom) {
        const to = t.pane === s.closes.to ? [0, 1] : nothing, u = smooth(clamp01((m - s.closeFrom) / s.closes.over));
        r = [r[0] + (to[0] - r[0]) * u, r[1] + (to[1] - r[1]) * u];
      }
      return r;
    }
    // What is on screen at movie second m in shot s: each take with a width,
    // its camera and its part of the frame, and whether it is at least its
    // written width (a pane easing open or shrinking shut is not).
    function viewsOf(s, m) {
      return s.takes.map((t) => {
        const rect = rectOf(t, m), want = (t.at || [0, 1])[1] - (t.at || [0, 1])[0], have = rect[1] - rect[0];
        const c = cameraOf(t, m), half = Math.atan((Math.tan((c.fov * Math.PI) / 360) * have) / want);
        return { take: t, operator: t.operator, rect, full: have >= want - 1e-9, camera: { ...c, fov: (half * 360) / Math.PI } };
      }).filter((v) => v.rect[1] - v.rect[0] > 1e-6);
    }

    // The camera of take `s` (a shot or a pane) at movie second m: { pos, at, fov }.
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

    // The shot live at movie second m, its views, and its camera (a shot's
    // own; null for a split).
    function liveAt(m) {
      let s = shots[0];
      for (const x of shots) if (m >= x.movieStart) s = x;
      const views = viewsOf(s, m);
      return { shot: s, views, camera: s.panes ? null : views[0].camera };
    }
    // Every take, in shot order: a shot, or each pane of a split.
    const takes = shots.flatMap((s) => s.takes);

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

    return { shots, takes, walks, liveAt, viewsOf, cameraOf, whereAt, bodyBox, chairBox };
  }

  return { gather, lint, plan, TECHNIQUES, SETUP_PACK, SETUP_SPEED };
})();
