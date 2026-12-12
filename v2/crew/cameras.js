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
// Size by shot type (rebuild-plan.md, b): the characters a take frames
// must read. An establishing shot fits its subjects and sets no size. A
// wide keeps every subject whole, but never so far that a character
// subject stands under READ.wide of the frame's height: when its props and
// its characters can't both be held at that, the crew moves in for the
// characters and reports the take to the director (roles.md: a staging
// question, not a camera fix). A two-shot sizes its characters (the props
// it names are kept in view, not sized). A medium or a close-up fills the
// frame's height with its subjects.
//
// A close-up written `over` a character (the first sproing's knock) puts the
// camera where the cameraman stands: STAND metres past where the character's
// move over the take ends, along it, at the cameraman's eye (STAND_Y), aimed
// at the take's subject (high enough to see the ground past him). The character falls toward the lens and lands short
// of it; his body is the take's declared foreground, which may crop at the
// frame's edge (the checks hold the subject, not the foreground).
"use strict";

const Cameras = (() => {
  const LENS = { establishing: 40, wide: 45, "two-shot": 40, medium: 40, "close-up": 40, over: 58 };
  // The share of the frame (width or height, whichever binds) the subjects fill.
  const FILL = { establishing: 0.85, wide: 0.7, "two-shot": 0.6, medium: 0.8, "close-up": 0.75 };
  // The least standing height on screen (a share of the frame's height) of
  // every character subject, by type, with a margin over the size check's.
  const READ = { wide: 0.26, "two-shot": 0.45 };
  const STAND = 2.8, STAND_Y = 3.0;
  const EYE = 1.35, PAN_LAG = 0.8, SAMPLES = 9, ASPECT = 16 / 9;
  const SHAKE = 0.12, SHAKE_FOR = 1.1, SHAKE_HZ = 11;
  // Every subject must show at least this share in the rig the crew picks.
  const SEEN = 0.8;

  function make(shotPlan, solved, clock) {
    // The takes the crew can't frame as asked, each { take, message }, for the director.
    const problems = [];
    const isCharacter = (n) => !!Story.characters[n];
    // The subjects' boxes, as one box, at story second t.
    // A subject is a name, or { what, from } (on from an anchor the director names).
    const nameOf = (s) => (typeof s === "string" ? s : s.what);
    const present = (subject, t) => subject.filter((s) => typeof s === "string"
      || ((!s.from || t >= Events.timeAt(solved, s.from) - 1e-9) && (!s.until || t < Events.timeAt(solved, s.until) + 1e-9))).map(nameOf);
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
      const fov = LENS[take.over ? "over" : take.type], tanH = Math.tan((fov * Math.PI) / 360), tanV = tanH / ASPECT;
      if (take.over) {
        // Where the cameraman stands: past the end of his move over the take,
        // along it (he falls toward the lens); with no move, behind him from the subject.
        const a = Events.positionAt(solved, take.over, s0), b = Events.positionAt(solved, take.over, s1);
        const sub = middle(boxAt(take.subject, s1));
        let back = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...back);
        if (n < 0.2) { back = [a[0] - sub[0], a[1] - sub[2]]; n = Math.hypot(...back) || 1; }
        const pos = [b[0] + (back[0] / n) * STAND, STAND_Y, b[1] + (back[1] / n) * STAND];
        return { pos, aim: [sub[0], Math.max(sub[1], 0.4), sub[2]], fov, still: true };
      }
      // The distance that fits a box at `fill` of the frame.
      const fitOf = (b, fill) => {
        // The box's corners across the view (along the line) and in depth.
        const xs = [b.x0, b.x1].flatMap((x) => [b.z0, b.z1].map((z) => x * along[0] + z * along[1]));
        const ds = [b.x0, b.x1].flatMap((x) => [b.z0, b.z1].map((z) => x * look[0] + z * look[1]));
        const across = Math.max(...xs) - Math.min(...xs), deep = Math.max(...ds) - Math.min(...ds), high = b.y1 - b.y0;
        return Math.max(across / (2 * tanH * fill), high / (2 * tanV * fill)) + deep / 2;
      };
      // The characters among the subjects, and the farthest a camera may be
      // for the tallest of them to read (a pet beside a person reads with him).
      const people = take.subject.filter((s) => isCharacter(typeof s === "string" ? s : s.what));
      const tallest = (n) => { const S = Stage.SIZES[n]; return typeof S.h === "number" ? S.h : S.h.standing; };
      const readAt = READ[take.type] && people.length ? Math.max(...people.map((s) => tallest(typeof s === "string" ? s : s.what)).map((h) => h / (2 * tanV * READ[take.type]))) : Infinity;
      // The distance that fits the subjects at every sample (a two-shot sizes
      // its characters only), and the span's middle.
      let dist = 0, mid = [0, 0, 0];
      for (const t of ts) {
        const b = boxAt(take.subject, t), c = middle(b);
        mid = mid.map((v, k) => v + c[k] / ts.length);
        const sized = take.type === "two-shot" && people.length ? boxAt(people, t) : b;
        dist = Math.max(dist, fitOf(sized, FILL[take.type]));
      }
      if (dist > readAt + 1e-9) {
        if (take.type === "wide") problems.push({ take: take.id, message: `can't hold ${take.subject.map((s) => (typeof s === "string" ? s : s.what)).join(", ")} whole with ${people.map((s) => (typeof s === "string" ? s : s.what)).join(", ")} at ${Math.round(READ.wide * 100)}% of the frame's height (it needs ${dist.toFixed(1)} m; they read within ${readAt.toFixed(1)} m): a staging question` });
        dist = readAt;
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
    return { cameraOf, problems };
  }

  return { make, LENS, FILL, READ, SHAKE_FOR };
})();
