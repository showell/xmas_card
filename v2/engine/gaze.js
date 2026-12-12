// The gaze law: where a pet looks. The dog (and the cat, whenever he is
// still; playing innocent, it is his con) watches the action: his head turns to the focus of the story
// at every moment, smoothly and a beat late, and away only for a glance.
//
// - The focus at a story second is the latest `story: true` event begun by
//   then whose thing (its `seen`, else its actor) is someone or something
//   else in the watcher's own room (or outdoors with him): the actor of
//   the beat, or the thing it is about (the tree springing, an ornament
//   falling, the oven door). A beat in another room isn't his to watch,
//   and a beat over FOCUS_HOLD story seconds ago is no longer the action.
// - A glance is an event of the watcher's with `glance: "<thing or mark>"`:
//   a deliberate look away (a sniff of the turkey, a head turned at a
//   bang), for at most GLANCE_MOST story seconds from its start (with the
//   turns there and back, and a slow hold over it, about a second on screen).
// - His head follows LAG behind, and turns over TURN to each new target.
//
// The check `gaze` (tools/art_checks.mjs) holds the drawn dog to it: on
// screen and not walking, he faces the focus within GAZE_MOST, except for
// a run of at most AWAY_MOST movie seconds.
"use strict";

const Gaze = (() => {
  const LAG = 0.15, TURN = 0.35, GLANCE_MOST = 0.4, FOCUS_HOLD = 4.0;
  const cache = new WeakMap();
  const beatsOf = (solved) => {
    if (!cache.has(solved)) cache.set(solved, solved.events.filter((e) => e.story).sort((a, b) => a.start - b.start));
    return cache.get(solved);
  };
  const thingOf = (e) => (e.seen != null ? e.seen : e.actor);
  const room = (p) => FloorPlan.roomAt(p);
  // A thing's point to look at: a character's head, a prop's middle.
  function pointOf(solved, name, story) {
    if (Stage.THINGS.includes(name)) {
      const b = Stage.bounds(solved, name, story);
      if (!b) return null;
      const c = Stage.centreOf(b);
      return Story.characters[name] ? [c[0], b.y1 - 0.15, c[2]] : c;
    }
    const m = FloorPlan.marks[name];
    return m ? [m[0], 0.6, m[1]] : null;
  }
  // The focus for `who` at `story`: { event, point } or null.
  function focus(solved, who, story) {
    const here = room(Events.positionAt(solved, who, story));
    const beats = beatsOf(solved);
    for (let i = beats.length - 1; i >= 0; i--) {
      const e = beats[i];
      if (e.start > story || e.end < story - FOCUS_HOLD) continue;
      const name = thingOf(e);
      if (e.actor === who || name === who || !Stage.THINGS.includes(name)) continue;
      const point = pointOf(solved, name, story);
      if (!point || room([point[0], point[2]]) !== here) continue;
      return { event: e, point };
    }
    return null;
  }
  // The watcher's glance under way at `story`, or null.
  function glance(solved, who, story) {
    for (const e of solved.events) if (e.actor === who && e.glance != null && story >= e.start && story < Math.min(e.end, e.start + GLANCE_MOST)) return e;
    return null;
  }
  // What he would look at with no lag: { point, why, at } (at: when it
  // began), or null.
  function raw(solved, who, story) {
    const g = glance(solved, who, story);
    if (g) { const point = pointOf(solved, g.glance, story); if (point) return { point, why: `a glance (${g.id})`, at: g.start }; }
    const f = focus(solved, who, story);
    if (!f) return null;
    // A glance just over hands back at its end.
    let at = f.event.start;
    for (const e of solved.events) if (e.actor === who && e.glance != null) { const end = Math.min(e.end, e.start + GLANCE_MOST); if (end <= story && end > at) at = end; }
    return { point: f.point, why: f.event.id, at };
  }
  // Where his head points at `story`: a world point, eased from the last
  // target to this one over TURN, LAG late. Null with nothing to watch.
  function at(solved, who, story) {
    const t = story - LAG, now = raw(solved, who, t);
    if (!now) return null;
    const k = (t - now.at) / TURN;
    if (k >= 1) return now.point;
    const before = raw(solved, who, now.at - 1e-6);
    if (!before) return now.point;
    const s = k <= 0 ? 0 : k * k * (3 - 2 * k);
    return before.point.map((v, i) => v + (now.point[i] - v) * s);
  }
  return { at, focus, glance, pointOf, LAG, TURN, GLANCE_MOST };
})();
