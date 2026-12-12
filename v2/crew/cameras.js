// The camera crew: each take's camera (position, aim, lens) at every movie
// second, computed from the director's shot plan, never written by hand.
// From a take's shot type, its subjects, its side of the scene's line and
// its movement, the crew solves:
//
//  - the view's direction: square to the scene's line, from the take's side;
//  - the distance: far enough that the subjects' boxes over the take's span
//    fill the type's share of the frame (FILL), at the type's lens (LENS);
//  - the height: eye level (EYE) unless the take says otherwise;
//  - the aim: the subjects' middle; a `still` take holds the middle of its
//    whole span, a `pan` follows the middle averaged over PAN_LAG movie
//    seconds either side (the operator's slow pan: no jerks);
//  - the one declared shake: the first sproing's knock, a decaying jolt of
//    SHAKE metres over the take's shake.for movie seconds from its `on` mark.
//
// A close-up written `over` a character's shoulder stands OVER_SHOULDER
// metres behind him (away from its subject), at his shoulder height.
"use strict";

const Cameras = (() => {
  const LENS = { establishing: 40, wide: 45, "two-shot": 40, "close-up": 40 };
  // The share of the frame (width or height, whichever binds) the subjects fill.
  const FILL = { establishing: 0.85, wide: 0.7, "two-shot": 0.6, "close-up": 0.75 };
  const EYE = 1.35, PAN_LAG = 0.8, SAMPLES = 9, ASPECT = 16 / 9;
  const SHAKE = 0.12, SHAKE_FOR = 1.1, SHAKE_HZ = 11;
  const OVER_SHOULDER = { back: 1.2, reach: 2.6, y: 1.7 };
  // Every subject must show at least this share in the rig the crew picks.
  const SEEN = 0.8;

  function make(shotPlan, solved, clock) {
    // The subjects' boxes, as one box, at story second t.
    // A subject is a name, or { what, from } (on from an anchor the director names).
    const nameOf = (s) => (typeof s === "string" ? s : s.what);
    const present = (subject, t) => subject.filter((s) => typeof s === "string" || t >= Events.timeAt(solved, s.from) - 1e-9).map(nameOf);
    const boxAt = (subject, t) => {
      const names = present(subject, t).length ? present(subject, t) : subject.map(nameOf);
      const bs = names.map((n) => Stage.bounds(solved, n, t)).filter(Boolean);
      return { x0: Math.min(...bs.map((b) => b.x0)), x1: Math.max(...bs.map((b) => b.x1)), y0: Math.min(...bs.map((b) => b.y0)),
        y1: Math.max(...bs.map((b) => b.y1)), z0: Math.min(...bs.map((b) => b.z0)), z1: Math.max(...bs.map((b) => b.z1)) };
    };
    const middle = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
    // The view's direction on the floor: square to the line, looking away from the take's side.
    function lookOf(take) {
      const L = take.beat.line, a = FloorPlan.marks[L.from], b = FloorPlan.marks[L.to];
      const d = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...d), u = [d[0] / n, d[1] / n];
      // The two normals; "south" looks north (+z), "north" looks south.
      const left = [-u[1], u[0]];
      const look = (take.side === "south") === (left[1] > 0) ? left : [-left[0], -left[1]];
      return { along: u, look };
    }

    // Each take's rig, solved once over its span [s0, s1] (story seconds).
    function rig(take, s0, s1) {
      const { along, look } = lookOf(take);
      const ts = [];
      for (let i = 0; i < SAMPLES; i++) ts.push(s0 + ((s1 - s0) * i) / (SAMPLES - 1));
      const fov = LENS[take.type], tanH = Math.tan((fov * Math.PI) / 360), tanV = tanH / ASPECT;
      if (take.over) {
        // Over his shoulder: behind him, on the side his body goes back to
        // over the take (the knock throws him into the camera), else the side's.
        const a = Events.positionAt(solved, take.over, s0), b = Events.positionAt(solved, take.over, s1);
        let back = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...back);
        if (n < 0.2) { back = [-look[0], -look[1]]; n = 1; }
        const him = middle(Stage.bounds(solved, take.over, s0)), sub = middle(boxAt(take.subject, s0));
        // As far back as fits him and the subject, but within his fall's reach.
        const b0 = boxAt(take.subject, s1), w = Math.max(b0.x1 - b0.x0, b0.z1 - b0.z0), h = b0.y1 - b0.y0;
        const fit = Math.max(w / (2 * tanH * FILL[take.type]), h / (2 * tanV * FILL[take.type]));
        const away = Math.max(OVER_SHOULDER.back, Math.min(OVER_SHOULDER.reach, fit));
        const pos = [a[0] + (back[0] / n) * away, OVER_SHOULDER.y, a[1] + (back[1] / n) * away];
        const mid = middle(b0);
        return { pos, aim: [mid[0], Math.max(mid[1], 0.5), mid[2]], fov, still: true };
      }
      // The distance that fits the subjects at every sample, and the span's middle.
      let dist = 0, mid = [0, 0, 0];
      for (const t of ts) {
        const b = boxAt(take.subject, t), c = middle(b);
        mid = mid.map((v, k) => v + c[k] / ts.length);
        // The box's corners across the view (along the line) and in depth.
        const xs = [b.x0, b.x1].flatMap((x) => [b.z0, b.z1].map((z) => x * along[0] + z * along[1]));
        const ds = [b.x0, b.x1].flatMap((x) => [b.z0, b.z1].map((z) => x * look[0] + z * look[1]));
        const across = Math.max(...xs) - Math.min(...xs), deep = Math.max(...ds) - Math.min(...ds), high = b.y1 - b.y0;
        dist = Math.max(dist, Math.max(across / (2 * tanH * FILL[take.type]), high / (2 * tanV * FILL[take.type])) + deep / 2);
      }
      // The first rig, from nearest the ideal, that sees every subject at
      // every sample (Stage.shown: walls, houses, the front door and the
      // windows): a step nearer, higher, or along the line.
      const y = take.height === "high" ? 3.5 : EYE;
      let best = null;
      for (const k of [1, 0.85, 0.7, 0.55]) for (const up of [0, 0.8, 1.8, 3.2]) for (const side of [0, -2, 2, -4, 4]) {
        if (best && best.worst >= SEEN) break;
        const pos = [mid[0] - look[0] * dist * k + along[0] * side, y + up, mid[2] - look[1] * dist * k + along[1] * side];
        const cam = Camera.make({ pos, at: mid, fov }, 960, 540);
        let worst = 1;
        for (const t of ts) for (const n of present(take.subject, t)) worst = Math.min(worst, Stage.shown(cam, solved, n, t).share);
        if (!best || worst > best.worst + 1e-9) best = { pos, worst };
        if (worst >= SEEN) break;
      }
      return { pos: best.pos, aim: mid, fov, still: take.movement === "still" };
    }

    // The camera of `take` at movie second m, inside the span the editor
    // gives it ([m0, m1] movie seconds): { pos, at, fov }.
    const rigs = new Map();
    function cameraOf(take, m, m0, m1) {
      const key = `${take.id} ${m0}`;
      const storyAt = (x) => clock.clockAt(Math.max(m0, Math.min(m1 - 1e-6, x))).story;
      if (!rigs.has(key)) rigs.set(key, rig(take, storyAt(m0), storyAt(m1)));
      const r = rigs.get(key);
      let pos = r.pos, at = r.aim;
      if (!r.still) {
        let sum = [0, 0, 0];
        for (let i = 0; i < SAMPLES; i++) {
          const c = middle(boxAt(take.subject, storyAt(m - PAN_LAG + (2 * PAN_LAG * i) / (SAMPLES - 1))));
          sum = sum.map((v, k) => v + c[k] / SAMPLES);
        }
        at = sum;
      }
      if (take.shake) {
        const hit = clock.shownAt(Events.timeAt(solved, take.shake.on)), a = (m - hit) / SHAKE_FOR;
        if (a >= 0 && a < 1) {
          const k = SHAKE * (1 - a) * (1 - a), w = 2 * Math.PI * SHAKE_HZ * (m - hit);
          pos = [pos[0] + k * Math.sin(w), pos[1] + k * Math.cos(w * 1.3), pos[2]];
          at = [at[0] + 2 * k * Math.sin(w * 0.9), at[1] + 2 * k * Math.cos(w * 1.1), at[2]];
        }
      }
      return { pos, at, fov: r.fov };
    }
    return { cameraOf };
  }

  return { make, LENS, FILL, SHAKE_FOR };
})();
