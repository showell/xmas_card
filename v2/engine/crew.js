// The cameras: which shot is live at a movie second and with what camera.
// The cameras are invisible and free, as on a real set: each shot (or each
// pane of a split) puts its own camera where it frames its subject best,
// and a scene may be covered in separate takes from different sides. The
// data is each scene's `shots`; Story.crew holds only the list of
// establishing wides (tools/art_checks.mjs's size rule).
//
// A shot, as a scene writes it:
//
//   { id: "1a", title: "the street", with: "1.1",      // its start: an anchor, as a hold's
//     camera: [6.0, 5.6, -15.8], aim: [8.0, 1.0, 13.8], fov: 46,
//     move: { with: "1.1", to: { after: "1.3a" }, camera: [...], aim: [...], fov: 30 },
//     follow: { who: ["robot", "dog"], lag: 0.8 },     // a slow pan that keeps them centred
//     track: { who: "robot", ahead: 2.2, y: 1.3, lag: 0.6 }, // a dolly on his own route, leading him
//     technique: "establishing", why: "...",
//     shows: ["robot", { what: "wife", until: { after: "1.7a" } }],
//     subject: "dog",                                 // a reaction shot's main subject (else the latest beat's thing)
//     crosses: "<why>" }                              // a cut that may swap left and right
//
// A shot runs until the next shot starts. Its camera moves (`move`, eased
// over the movie seconds between its two anchors, and any hold's `cam`
// push inside it) are on the movie clock, so a hold never freezes a pan.
//
// `follow` aims the camera at the middle of the characters it names (their
// boxes on the stage: the mean of their middles, halfway up from the
// lowest foot to the highest head), averaged over `lag` movie seconds either side,
// so the camera turns slowly after them and never jerks: the operator's
// pan that keeps the action centred. It replaces `aim` (and a move's aim).
//
// `track` is a camera on a dolly track laid along the route its character
// walks: it stays `behind` metres back along his own path, or `ahead`
// metres on along it, looking back at him (the route runs on straight past
// its ends; `from` lays it from a floor point [x, z] before his first
// step), `y` metres up, averaged over
// `lag` movie seconds either side so it starts and stops smoothly; it aims
// at him unless `follow` says otherwise. The route is the walks of his
// between the shot's start and its end, so the dolly goes only where he
// went: through the doorways, never through a wall.
//
// A split screen is a shot of panes, each its own take with its own
// camera, aim, lens, moves and shows, a name, and the part of the frame's
// width it fills (`at`, 0 to 1, west on the left as the map is):
//
//   { id: "5a", title: "...", with: "5.1", technique: "split-screen", why: "...",
//     panes: [{ name: "kitchen", camera, aim, fov, shows, at: [0, 0.5] },
//             { name: "living room", camera, aim, fov, shows, at: [0.5, 1] }],
//     opens: 0.6,                                     // movie seconds to ease open
//     closes: { with: "7.1@kitchen door", over: 0.5, to: 1 } }  // pane 1 grows to the full frame
//
// Opening, each pane eases from the pane of the same name in the shot
// before, or from the whole frame if the shot before was a full frame of
// the same room, or from nothing at its own outer edge. Closing, the `to`
// pane grows to the whole frame and the others shrink to nothing at their
// outer edges. A pane's lens (`fov`) is the horizontal field of view across
// its written width; easing, the pane is a window onto that picture at the
// same scale, so it shows less or more of it, never a zoom.
"use strict";

const Crew = (() => {
  const TAKE_FIELDS = ["camera", "aim", "fov", "move", "follow", "track", "shows", "subject"];
  const SHOT_FIELDS = ["id", "title", "with", "after", "plus", "technique", "why", "crosses", ...TAKE_FIELDS];
  const SPLIT_FIELDS = ["id", "title", "with", "after", "plus", "technique", "why", "panes", "opens", "closes", "crosses"];
  const PANE_FIELDS = ["name", "at", ...TAKE_FIELDS];
  const CLOSE_FIELDS = ["with", "after", "plus", "over", "to"];
  const MOVE_FIELDS = ["with", "after", "plus", "to", "camera", "aim", "fov"];
  const FOLLOW_FIELDS = ["who", "lag"];
  const TRACK_FIELDS = ["who", "behind", "ahead", "from", "y", "lag"];
  const SHOW_FIELDS = ["what", "from", "until"];
  // The techniques a shot may name (the old card's list).
  const TECHNIQUES = ["establishing", "wide", "medium", "close-up", "extreme-close-up", "insert", "reaction", "two-shot", "group",
    "over-the-shoulder", "tracking", "pan", "push-in", "split-screen", "box-in-box"];
  // Samples in a follow's or a track's average (odd, so the middle is now).
  const SMOOTH_SAMPLES = 9;

  const smooth = (u) => u * u * (3 - 2 * u);
  const clamp01 = (u) => Math.max(0, Math.min(1, u));
  const lerp3 = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const isPoint = (p) => Array.isArray(p) && p.length === 3 && p.every((v) => typeof v === "number" && isFinite(v));

  // Every scene's shots, in scene and file order, each with its scene.
  function gather(story) {
    const out = [];
    for (const n of Object.keys(story.scenes).map(Number).sort((a, b) => a - b))
      for (const s of story.scenes[n].shots || []) out.push({ ...s, scene: n });
    return out;
  }

  // The format's own errors in one take (a shot, or a pane of a split), as messages.
  function lintTake(take, fields, what) {
    const out = [];
    for (const k of Object.keys(take)) if (!fields.includes(k) && k !== "scene") out.push(`has ${what} with an unknown field "${k}"`);
    if (!isPoint(take.camera) && !take.track) out.push("puts its camera nowhere (camera: [x, y, z], or a track)");
    if (!isPoint(take.aim) && !take.follow && !take.track) out.push("aims nowhere (aim: [x, y, z], or a follow or a track)");
    if (!(take.fov > 0 && take.fov < 180)) out.push(`has a lens of ${take.fov}, not a field of view in degrees`);
    if (!Array.isArray(take.shows) || !take.shows.length) out.push(`shows nothing${what === "a pane" ? " in a pane" : ""}`);
    for (const s of take.shows || []) if (typeof s !== "string") for (const k of Object.keys(s)) if (!SHOW_FIELDS.includes(k)) out.push(`has a shows item with an unknown field "${k}"`);
    if (take.move) {
      for (const k of Object.keys(take.move)) if (!MOVE_FIELDS.includes(k)) out.push(`has a move with an unknown field "${k}"`);
      if (take.move.camera && !isPoint(take.move.camera)) out.push("moves its camera to no point");
    }
    if (take.follow) {
      for (const k of Object.keys(take.follow)) if (!FOLLOW_FIELDS.includes(k)) out.push(`has a follow with an unknown field "${k}"`);
      if (!Array.isArray(take.follow.who) || !take.follow.who.length) out.push("follows no one (follow: { who: [...] })");
    }
    if (take.track) {
      for (const k of Object.keys(take.track)) if (!TRACK_FIELDS.includes(k)) out.push(`has a track with an unknown field "${k}"`);
      if (typeof take.track.who !== "string" || (take.track.behind > 0) === (take.track.ahead > 0)) out.push("tracks no one, or not from one distance (track: { who, behind } or { who, ahead })");
    }
    return out;
  }
  // The format's own errors in one shot, as messages.
  function lint(shot) {
    const out = [];
    if (!TECHNIQUES.includes(shot.technique)) out.push(`has technique "${shot.technique}", not one of ${TECHNIQUES.join(", ")}`);
    if (!shot.why) out.push("says no why");
    if (!shot.panes) return [...out, ...lintTake(shot, SHOT_FIELDS, "a field")].map((m) => m.replace("has a field with", "has"));
    for (const k of Object.keys(shot)) if (!SPLIT_FIELDS.includes(k) && k !== "scene") out.push(`is a split with an unknown field "${k}"`);
    if (!Array.isArray(shot.panes) || shot.panes.length < 2) return [...out, "is a split with fewer than two panes"];
    let edge = 0;
    for (const p of shot.panes) {
      out.push(...lintTake(p, PANE_FIELDS, "a pane"));
      if (typeof p.name !== "string" || !p.name) out.push("has a pane with no name");
      if (!Array.isArray(p.at) || p.at.length !== 2 || !(p.at[0] >= 0 && p.at[1] > p.at[0] && p.at[1] <= 1)) out.push(`has a pane at ${JSON.stringify(p.at)}, not [from, to] within 0 to 1`);
      else if (Math.abs(p.at[0] - edge) > 1e-9) out.push(`has panes that don't tile the frame left to right (one starts at ${p.at[0]}, not ${edge})`);
      else edge = p.at[1];
    }
    if (Math.abs(edge - 1) > 1e-9) out.push(`has panes that end at ${edge}, not the frame's right edge`);
    const names = shot.panes.map((p) => p.name);
    if (new Set(names).size !== names.length) out.push(`names two panes alike (${names.join(", ")})`);
    if (shot.closes) {
      for (const k of Object.keys(shot.closes)) if (!CLOSE_FIELDS.includes(k)) out.push(`closes with an unknown field "${k}"`);
      if (!(shot.closes.over > 0) || !(shot.closes.to in shot.panes)) out.push("closes with no over (movie seconds) or no pane to grow (to)");
    }
    return out;
  }

  // A take in words: where its camera is and what it does.
  function rigOf(t) {
    const p = (v) => v.map((x) => x.toFixed(1)).join(", ");
    const where = t.track ? `a dolly ${t.track.ahead || t.track.behind} m ${t.track.ahead ? "ahead of" : "behind"} the ${t.track.who}` : `camera at ${p(t.camera)}`;
    const aim = t.follow ? `, following ${t.follow.who.join(" and ")}` : "";
    return `${t.name ? t.name + ": " : ""}${where}${aim}, ${t.fov} degrees${t.move ? ", moving" : ""}`;
  }

  // The plan over the solved story and its clock: every shot with its
  // spans, and the questions the player and the checks ask. `length` is
  // the movie's length in movie seconds.
  function plan(story, solved, clock, length) {
    const holds = clock.holds;
    const shots = gather(story).map((s) => {
      const bad = lint(s);
      if (bad.length) throw new Error(`shot ${s.id} ${bad[0]}`);
      const storyStart = Events.timeAt(solved, s);
      const shot = { ...s, storyStart, movieStart: clock.shownAt(storyStart) };
      // Its takes: the shot itself, or each pane of a split.
      shot.takes = s.panes ? s.panes.map((p, i) => ({ ...p, shot, pane: i })) : [shot];
      if (!s.panes) shot.shot = shot;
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
        if (t.track) t.route = routeOf(t.track.who, s.storyStart, s.storyEnd, t.track.from);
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

    // A track's route: the floor points `who` walks between story seconds
    // a and b, in order (after a written `from`, where the track is laid
    // from), as one polyline with the distance along it at each point; and
    // where along it `who` is at story second t.
    function routeOf(who, a, b, from) {
      const pts = from ? [from] : [];
      for (const e of solved.events) {
        if ((e.mover || e.actor) !== who || !e.motion || !e.motion.track || e.end < a || e.start > b) continue;
        for (const p of e.motion.track.points) if (!pts.length || Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) > 1e-6) pts.push(p);
      }
      if (!pts.length) { const p = Events.positionAt(solved, who, a); pts.push([p[0], p[1]]); }
      const along = [0];
      for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { pts, along };
    }
    // The floor point d metres along a route; before its start, back along
    // its first stretch; past its end, on along its last.
    function pointOn(route, d) {
      const { pts, along } = route;
      if (pts.length === 1) return pts[0];
      if (d <= 0) { const dx = pts[1][0] - pts[0][0], dz = pts[1][1] - pts[0][1], L = Math.hypot(dx, dz) || 1; return [pts[0][0] + (dx / L) * d, pts[0][1] + (dz / L) * d]; }
      for (let i = 1; i < pts.length; i++) if (d <= along[i] || i === pts.length - 1) {
        const u = (d - along[i - 1]) / Math.max(1e-9, along[i] - along[i - 1]);
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
      }
      return pts[pts.length - 1];
    }
    // How far along a route `who` is at story second t (his nearest point on it).
    function alongOf(route, who, t) {
      const p = Events.positionAt(solved, who, t), { pts, along } = route;
      let best = 0, bestD = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
        const u = L2 > 0 ? clamp01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2) : 0;
        const d = Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dz);
        if (d < bestD - 1e-9) { bestD = d; best = along[i - 1] + u * Math.sqrt(L2); }
      }
      return best;
    }
    // The story second at movie second m, held inside the shot.
    const storyAt = (s, m) => clock.clockAt(Math.max(s.movieStart, Math.min(s.movieEnd - 1e-6, m))).story;
    // The mean of f over the SMOOTH_SAMPLES movie seconds lag either side of m.
    function averaged(s, m, lag, f) {
      let sum = null;
      for (let i = 0; i < SMOOTH_SAMPLES; i++) {
        const v = f(storyAt(s, m - lag + (2 * lag * i) / (SMOOTH_SAMPLES - 1)));
        sum = sum ? sum.map((x, k) => x + v[k]) : v.slice();
      }
      return sum.map((x) => x / SMOOTH_SAMPLES);
    }
    // The middle of the characters `who` on the stage at story second t:
    // across the floor, the mean of their middles; up, halfway between the
    // lowest foot and the highest head, so all of them fit in height.
    const middleOf = (who, t) => {
      const bs = who.map((n) => Stage.bounds(solved, n, t)), cs = bs.map(Stage.centreOf);
      return [cs.reduce((a, c) => a + c[0], 0) / cs.length, (Math.min(...bs.map((b) => b.y0)) + Math.max(...bs.map((b) => b.y1))) / 2, cs.reduce((a, c) => a + c[2], 0) / cs.length];
    };

    // The part of the frame's width take `t` fills at movie second m: [x0, x1].
    function rectOf(t, m) {
      const s = t.shot, final = t.at || [0, 1], nothing = final[0] === 0 && final[1] < 1 ? [0, 0] : final[1] === 1 && final[0] > 0 ? [1, 1] : final;
      let r = final;
      if (s.panes && s.opens && s.before) {
        // From its own part of the frame before, or the whole frame if the
        // shot before was a full frame of the same room.
        const was = s.before.panes && s.before.takes.find((x) => x.name === t.name);
        const pos = cameraOf(t, s.movieStart).pos, beforePos = !s.before.panes ? cameraOf(s.before, s.movieStart - 1e-6).pos : null;
        const sameRoom = !was && beforePos && FloorPlan.roomAt([beforePos[0], beforePos[2]]) === FloorPlan.roomAt([pos[0], pos[2]]);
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
        return { take: t, name: t.name || "", rect, full: have >= want - 1e-9, camera: { ...c, fov: (half * 360) / Math.PI } };
      }).filter((v) => v.rect[1] - v.rect[0] > 1e-6);
    }

    // The camera of take `t` (a shot or a pane) at movie second m: { pos, at, fov }.
    function cameraOf(t, m) {
      const s = t.shot;
      let pos = t.camera, at = t.aim, fov = t.fov;
      if (t.move) {
        const u = smooth(clamp01((m - t.moveFrom) / (t.moveTo - t.moveFrom)));
        if (t.move.camera) pos = lerp3(pos, t.move.camera, u);
        if (t.move.aim) at = lerp3(at, t.move.aim, u);
        if (t.move.fov != null) fov = fov + (t.move.fov - fov) * u;
      }
      if (t.track) {
        const k = t.track, lag = k.lag == null ? 0.6 : k.lag;
        const off = k.ahead > 0 ? k.ahead : -k.behind;
        const p = averaged(s, m, lag, (st) => { const q = pointOn(t.route, alongOf(t.route, k.who, st) + off); return [q[0], q[1]]; });
        pos = [p[0], k.y == null ? 1.6 : k.y, p[1]];
        if (!t.follow) at = averaged(s, m, lag, (st) => middleOf([k.who], st));
      }
      if (t.follow) at = averaged(s, m, t.follow.lag == null ? 0.8 : t.follow.lag, (st) => middleOf(t.follow.who, st));
      for (const p of t.pushes) {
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

    return { shots, takes, liveAt, viewsOf, cameraOf };
  }

  return { gather, lint, plan, rigOf, TECHNIQUES, SMOOTH_SAMPLES };
})();
