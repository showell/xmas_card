// The editor's edit list: the editor's cuts (editor/cuts/sceneN.js, per
// beat: which take from which anchor, and why) resolved against the shot
// plan and the movie clock into the movie's timeline. Each entry is a
// span of movie seconds showing one take; its times are computed from
// anchors, never written. No splits yet (slice 1).
//
// Missing coverage, a cut naming a take the director's plan doesn't have,
// is the editor's error to the director (thrown, with role "director").
// The answer has the shape the renderer and the checks read: shots (the
// entries), takes, liveAt, viewsOf and cameraOf.
"use strict";

const EditList = (() => {
  // The holds of every scene's cuts, in the clock's format.
  function holds(story) {
    const out = [];
    for (const n of Object.keys(story.cuts || {})) for (const b of story.cuts[n]) out.push(...(b.holds || []));
    return out;
  }

  function make(story, shotPlan, solved, clock, length, cameras) {
    const cuts = [];
    for (const n of Object.keys(story.cuts).map(Number).sort((a, b) => a - b)) for (const b of story.cuts[n]) for (const c of b.cuts) {
      const take = shotPlan.takeOf(b.beat, c.take);
      if (!take) { const x = new Error(`${b.beat} cuts to take ${c.take}, which the shot plan doesn't cover`); x.role = "director"; x.rule = "coverage"; throw x; }
      const storyStart = Events.timeAt(solved, c.from);
      cuts.push({ beat: b.beat, take, storyStart, movieStart: clock.shownAt(storyStart), why: c.why || b.why });
    }
    cuts.sort((a, b) => a.movieStart - b.movieStart);
    if (!cuts.length) throw new Error("the edit list has no cuts");
    // Every beat in the plan gets on screen.
    for (const b of shotPlan.beats) if (!cuts.some((c) => c.beat === b.beat)) { const x = new Error(`${b.beat} has no cut in the edit list`); x.role = "editor"; x.rule = "coverage"; throw x; }
    const shots = cuts.map((c, i) => {
      const t = c.take, shot = { id: `${t.beat.scene}${String.fromCharCode(97 + i)}`, title: `${t.beat.beat} (${t.take}, ${t.type})`, technique: t.type,
        why: c.why, plan: t, storyStart: c.storyStart, movieStart: c.movieStart, panes: null };
      const view = { take: t.take, type: t.type, subject: undefined, shows: t.subject, shot, why: t.why };
      shot.takes = [view]; shot.shot = shot;
      return shot;
    });
    shots.forEach((s, i) => {
      s.movieEnd = i + 1 < shots.length ? shots[i + 1].movieStart : length;
      s.storyEnd = clock.clockAt(s.movieEnd).story;
      s.before = i > 0 ? shots[i - 1] : null;
      if (!(s.movieEnd > s.movieStart)) { const x = new Error(`${s.title} gets no screen time (cut at movie ${s.movieStart.toFixed(2)})`); x.role = "editor"; x.rule = "cuts"; throw x; }
      for (const v of s.takes) {
        v.shot = s; v.pushes = [];
        v.showing = v.shows.map((x) => typeof x === "string" ? { what: x, from: s.movieStart, until: s.movieEnd }
          : { what: x.what, from: x.from ? Math.max(s.movieStart, clock.shownAt(Events.timeAt(solved, x.from))) : s.movieStart,
            until: x.until ? Math.min(s.movieEnd, clock.shownAt(Events.timeAt(solved, x.until))) : s.movieEnd });
      }
    });
    const cameraOf = (v, m) => cameras.cameraOf(v.shot.plan, m, v.shot.movieStart, v.shot.movieEnd);
    const viewsOf = (s, m) => s.takes.map((v) => ({ take: v, name: "", rect: [0, 1], full: true, camera: cameraOf(v, m) }));
    function liveAt(m) {
      let s = shots[0];
      for (const x of shots) if (m >= x.movieStart) s = x;
      const views = viewsOf(s, m);
      return { shot: s, views, camera: views[0].camera };
    }
    return { shots, takes: shots.flatMap((s) => s.takes), liveAt, viewsOf, cameraOf, problems: cameras.problems };
  }

  return { make, holds };
})();
