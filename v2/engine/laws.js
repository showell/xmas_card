// Closed-form motion. Every law is `law(args, tempo) -> { length, marks,
// at(u) }`: `length` in story seconds, `marks` the named moments it
// publishes (story seconds from its start: `#pull2`, `#bang`, `@hall`,
// `@front door`), and `at(u)` the motion at u from 0 to 1, a formula of u
// alone, so any frame is computed on its own and the same u gives the same
// answer every time. Points are [x, z] floor metres.
//
// `tempo` divides every length. The solver passes the robot's mood tempo
// (or 1 for a `fixed` written length) and each other character's own tempo;
// props move at tempo 1.
//
// A law that moves its mover in straight pieces (the path laws, a fall, a
// seq of them, any of them cut short) also gives `track`, the exact
// polyline its `pos` runs along (a FloorPlan.path), `distanceAt(u)`, metres
// along it at u, and `crossings`, each opening or place box the track
// crosses: { name, machine, time }. The checks test the track itself
// against walls and doors, never samples of it.
"use strict";

const Laws = (() => {
  const smooth = (u) => u * u * (3 - 2 * u);
  const easeIn = (u) => u * u;
  const clamp01 = (u) => Math.max(0, Math.min(1, u));

  // Base speeds of the path laws, metres per story second at tempo 1, and
  // the stride each gait's foot phase counts.
  const GAITS = {
    walk: { speed: 1.1, stride: 0.7 },
    trot: { speed: 1.6, stride: 0.9 },
    run: { speed: 2.6, stride: 1.4 },
    gallop: { speed: 4.0, stride: 2.0 },
    drag: { speed: 0.7, stride: 0.5 },
    carry: { speed: 1.0, stride: 0.6 },
    // Scenes 3 to 8: on tiptoe, not trusting the tree (3.28).
    tiptoe: { speed: 0.5, stride: 0.3 },
  };
  // A hang: reach, hook, let go, step back (HANG seconds at tempo 1), the
  // hook at HOOK_SHARE of it.
  const HANG = 1.1, HOOK_SHARE = 0.6;
  // The cat's climb, metres of height per second at tempo 1.
  const CLIMB_SPEED = 0.8;
  // A leap: LEAP_BASE seconds plus a second for every LEAP_SPEED metres.
  const LEAP_BASE = 0.3, LEAP_SPEED = 5.0;
  // A roll: the starting speed (metres per second); it slows evenly to a stop.
  const ROLL_SPEED = 1.2;
  // The tree's length from base to tip, bagged or open (bag spot's base and
  // tip are 2.0 m apart).
  const TREE_LENGTH = 2.0;
  // A tug's one pull (a strain and a give), and a snap's jump.
  const PULL = 0.55, JUMP = 0.1;
  // How far a snap's creep gets before the jump, as a fraction of the way.
  const CREEP_SHARE = 0.15;
  // A fall's tipping ends (the impact) at this share of its length.
  const IMPACT = 0.55;
  // The spring: 1 - e^(-k u) cos(w u); e^-6 is 0.25%, settled within 2%.
  const SPRING_K = 6, SPRING_W = 3 * Math.PI;

  // A written length: nothing moves but the pose, which the event's `does`
  // tag gives (poses.js, later).
  function written({ length }, tempo) {
    if (!(length >= 0)) throw new Error(`a written length must be a number of seconds, got ${length}`);
    const L = length / tempo;
    return { length: L, marks: {}, at: (u) => ({ u: clamp01(u) }) };
  }

  // The truck pulling in: a written length; world.js's `inTruck` places the
  // truck and the robot from u (lane 3a, through the adapter's CARD).
  function drive({ length }, tempo) {
    const law = written({ length }, tempo);
    return { ...law, at: (u) => ({ u: clamp01(u), parked: u >= 1 }) };
  }

  // A path law: a point moving at the gait's speed along `path` (points),
  // its facing, and the foot phase. `names[i]` names point i (a mark), and
  // the law publishes `@name` as it passes it and `@opening` for each
  // opening it crosses (a second pass is `@name 2`), and lists the
  // crossings in order as `crossings`: [{ name, time }]. `backward` turns
  // the facing round.
  //
  // `meets: { at: [x, z], name, within }` stops the path where it first
  // comes within `within` metres of a point (a character lying still: his
  // heel meets the dog, 3.12), and publishes `@name` there.
  function pathLaw(gait) {
    return ({ path, names = [], backward = false, meets = null }, tempo) => {
      const G = GAITS[gait];
      let P = FloorPlan.path(path);
      if (meets) P = untilNear(P, meets);
      const L = P.length / (G.speed * tempo);
      const marks = {}, at = (d) => (P.length > 0 ? (d / P.length) * L : 0);
      if (meets) {
        names = names.slice(0, P.points.length);
        names[P.points.length - 1] = meets.name;
      }
      const mark = (name, t) => {
        let key = `@${name}`;
        for (let k = 2; key in marks && marks[key] !== t; k++) key = `@${name} ${k}`;
        marks[key] = t;
      };
      names.forEach((n, i) => { if (n && i > 0) mark(n, at(P.at[i])); });
      const crossings = FloorPlan.crossings(P).map((c) => ({ name: c.name, machine: c.machine, time: at(c.distance) }));
      for (const c of crossings) mark(c.name, c.time);
      const atU = (u) => {
        const d = clamp01(u) * P.length, p = FloorPlan.pointAt(P, d);
        return { pos: [p.x, p.z], facing: backward ? p.facing + Math.PI : p.facing, phase: (d / G.stride) % 1, distance: d };
      };
      return { length: L, marks, crossings, at: atU, path: P, track: P, distanceAt: (u) => clamp01(u) * P.length, end: P.points[P.points.length - 1] };
    };
  }

  // The path up to where it first comes within `within` metres of `at`: on
  // each straight piece, the smaller root of |A + t (B - A) - C| = within.
  function untilNear(P, { at: C, within, name }) {
    const pts = P.points;
    if (Math.hypot(pts[0][0] - C[0], pts[0][1] - C[1]) <= within) throw new Error(`starts within ${within} m of ${name}`);
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i], dx = B[0] - A[0], dz = B[1] - A[1], fx = A[0] - C[0], fz = A[1] - C[1];
      const a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - within * within, disc = b * b - 4 * a * c;
      if (a === 0 || disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t >= 0 && t <= 1) return FloorPlan.path([...pts.slice(0, i), [A[0] + dx * t, A[1] + dz * t]]);
    }
    throw new Error(`never comes within ${within} m of ${name}`);
  }

  // A leap: a straight flight over the floor from one point to the next
  // (exactly two), its height a parabola from `up` (where it takes off) to
  // `down` (where it lands) with `rise` metres above the straight line at
  // the middle. It publishes `@` marks and crossings as a path law does,
  // and says `airborne`: it clears furniture (never walls or doors).
  function leap({ path, names = [], up = 0, down = 0, rise = 0.3 }, tempo) {
    if (path.length !== 2) throw new Error(`a leap goes from one point to one point, got ${path.length} points`);
    const P = FloorPlan.path(path), L = (LEAP_BASE + P.length / LEAP_SPEED) / tempo;
    const marks = {};
    if (names[1]) marks[`@${names[1]}`] = L;
    const crossings = FloorPlan.crossings(P).map((c) => ({ name: c.name, machine: c.machine, time: (c.distance / (P.length || 1)) * L }));
    for (const c of crossings) if (!(`@${c.name}` in marks)) marks[`@${c.name}`] = c.time;
    const at = (u) => {
      const v = clamp01(u), p = FloorPlan.pointAt(P, v * P.length);
      return { pos: [p.x, p.z], facing: p.facing, height: up + (down - up) * v + 4 * rise * v * (1 - v) };
    };
    return { length: L, marks, crossings, at, path: P, track: P, distanceAt: (u) => clamp01(u) * P.length, end: path[1], airborne: true };
  }

  // A roll: along a path, starting at ROLL_SPEED and slowing evenly to a
  // stop at its end (distance L (1 - (1 - u)^2)); a prop's, so no tempo of
  // a character's (the solver passes 1).
  function roll({ path, names = [] }, tempo) {
    const P = FloorPlan.path(path), L = (2 * P.length) / (ROLL_SPEED * tempo);
    const dist = (u) => { const v = clamp01(u); return P.length * (1 - (1 - v) * (1 - v)); };
    const marks = {};
    if (names[path.length - 1]) marks[`@${names[path.length - 1]}`] = L;
    const at = (u) => { const p = FloorPlan.pointAt(P, dist(u)); return { pos: [p.x, p.z], facing: p.facing, spin: dist(u) / 0.04 }; };
    return { length: L, marks, at, path: P, end: path[path.length - 1] };
  }

  // Hanging ornaments: `n` hangs, each a reach, a hook and a step back
  // (HANG seconds), with `between` seconds (a sigh) before every hang but
  // the first. `slowing` (0 to 1) makes each hang slower than the last: the
  // k-th hang, and the sigh before it, run at tempo x slowing^(k-1) (5.5's
  // long re-hang). `#hangk` is the k-th hang's start (the reach into the
  // box), `#hookk` the moment it hooks on. Nothing moves on the floor.
  function hang({ n = 1, between = 0, slowing = 1 }, tempo) {
    if (!(Number.isInteger(n) && n > 0)) throw new Error(`hang: n is a whole number of hangs, got ${n}`);
    if (!(between >= 0)) throw new Error(`hang: between is seconds, got ${between}`);
    if (!(slowing > 0 && slowing <= 1)) throw new Error(`hang: slowing is a tempo factor over 0 and at most 1, got ${slowing}`);
    const ones = [], gaps = [], starts = [], marks = {};
    let s = 0;
    for (let k = 1; k <= n; k++) {
      const t = tempo * Math.pow(slowing, k - 1), gap = k > 1 ? between / t : 0, one = HANG / t;
      s += gap;
      ones.push(one); gaps.push(gap); starts.push(s);
      marks[`#hang${k}`] = s;
      marks[`#hook${k}`] = s + HOOK_SHARE * one;
      s += one;
    }
    const L = s;
    // Hang k runs from starts[k-1] for ones[k-1]; the sigh after it is the
    // next hang's gap.
    const at = (u) => {
      const t = clamp01(u) * L;
      let k = n;
      while (k > 1 && t < starts[k - 1] - gaps[k - 1]) k--;
      const local = t - starts[k - 1], one = ones[k - 1];
      if (local < 0) return { hang: k - 1, phase: 1, hooked: true, between: (local + gaps[k - 1]) / gaps[k - 1] };
      return { hang: k, phase: Math.min(1, local / one), hooked: local >= HOOK_SHARE * one };
    };
    return { length: L, marks, at };
  }

  // The cat climbing in the tree: from `from` metres up to `to`, eased, at
  // CLIMB_SPEED; he stays over one floor point, so nothing moves on the floor.
  function climb({ from = 0, to }, tempo) {
    if (!(to >= 0 && from >= 0) || to === from) throw new Error(`climb: from and to are two different heights, got ${from} and ${to}`);
    const L = Math.abs(to - from) / (CLIMB_SPEED * tempo);
    return { length: L, marks: {}, at: (u) => ({ height: from + (to - from) * smooth(clamp01(u)) }) };
  }

  // Dragging or carrying the tree: as a path law, plus the tree's base and
  // tip. The robot holds `holds` ("base", "tip" or "middle"); the tree lies
  // `ahead` of him along the path or `behind` him. The tree is a straight
  // stick of TREE_LENGTH along the chord of the path over its length, so it
  // keeps its length round corners.
  function treeLaw(gait) {
    const move = pathLaw(gait);
    return (args, tempo) => {
      const { holds, tree } = args;
      if (!["base", "tip", "middle"].includes(holds)) throw new Error(`${gait}: holds is base, tip or middle, got ${holds}`);
      if (!["ahead", "behind"].includes(tree)) throw new Error(`${gait}: tree is ahead or behind, got ${tree}`);
      const law = move(args, tempo), T = TREE_LENGTH;
      const at = (u) => {
        const m = law.at(u), d = m.distance;
        const [d0, d1] = holds === "middle" ? [d - T / 2, d + T / 2] : tree === "ahead" ? [d, d + T] : [d - T, d];
        const a = FloorPlan.pointAt(law.path, d0), b = FloorPlan.pointAt(law.path, d1);
        const cl = Math.hypot(b.x - a.x, b.z - a.z), dir = cl > 0 ? [(b.x - a.x) / cl, (b.z - a.z) / cl] : [Math.sin(m.facing), Math.cos(m.facing)];
        // `dir` points along the path's direction of travel.
        const [x, z] = m.pos;
        let near, far;
        if (holds === "middle") { near = [x - dir[0] * T / 2, z - dir[1] * T / 2]; far = [x + dir[0] * T / 2, z + dir[1] * T / 2]; }
        else if (tree === "ahead") { near = [x, z]; far = [x + dir[0] * T, z + dir[1] * T]; }
        else { near = [x, z]; far = [x - dir[0] * T, z - dir[1] * T]; }
        // A carried tree goes base first (its base ahead); a dragged one has
        // the held end at his hands.
        const [base, tip] = holds === "middle" ? [far, near] : holds === "base" ? [near, far] : [far, near];
        return { ...m, base, tip };
      };
      return { ...law, at };
    };
  }

  // An angle easing from `from` to `to` over a written length; `#bang` at
  // its end (a door hitting its stop).
  function swing({ from = 0, to = 1, length }, tempo) {
    const L = length / tempo;
    return { length: L, marks: { "#bang": L }, at: (u) => ({ angle: from + (to - from) * smooth(clamp01(u)) }) };
  }

  // A spring: 1 - e^(-k u) cos(w u), times `amount` (1 for the tree
  // opening; metres for a spring back).
  function spring({ length = 0.9, amount = 1 }, tempo) {
    const L = length / tempo;
    return { length: L, marks: {}, at: (u) => { const v = clamp01(u); return { value: amount * (1 - Math.exp(-SPRING_K * v) * Math.cos(SPRING_W * v)) }; } };
  }

  // A body tipping over about its feet: the tip angle (0 upright to pi/2
  // flat) by the impact, a small bounce after it, and a slide of `back`
  // metres along `dir` (a unit [x, z]) from `from`. `lift` is the bounce's
  // height; the body's lowest point is never below the ground.
  function fall({ length = 0.6, back = 0, dir = [0, 0], from = [0, 0] }, tempo) {
    const L = length / tempo;
    const end = [from[0] + dir[0] * back, from[1] + dir[1] * back];
    const at = (u) => {
      const v = clamp01(u), s = smooth(v) * back;
      const angle = (Math.PI / 2) * easeIn(Math.min(v / IMPACT, 1));
      const lift = v > IMPACT ? 0.06 * Math.sin((Math.PI * (v - IMPACT)) / (1 - IMPACT)) : 0;
      return { pos: [from[0] + dir[0] * s, from[1] + dir[1] * s], angle, lift };
    };
    // The slide is straight, so its track is one piece; a crossing at d
    // metres is at the u where smooth(u) x back = d (smooth rises, so a
    // bisection finds it).
    const track = FloorPlan.path([from, end]), marks = { "#impact": L * IMPACT };
    const uAt = (d) => { let lo = 0, hi = 1; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (smooth(mid) * back < d) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const crossings = back > 0 ? FloorPlan.crossings(track).map((c) => ({ name: c.name, machine: c.machine, time: uAt(c.distance) * L })) : [];
    for (const c of crossings) marks[`@${c.name}`] = c.time;
    return { length: L, marks, crossings, at, end, track, distanceAt: (u) => smooth(clamp01(u)) * back };
  }

  // `n` pulls that don't move the thing: each a strain and a give. `#pullk`
  // at the k-th pull's peak strain.
  function tug({ n }, tempo) {
    if (!(Number.isInteger(n) && n > 0)) throw new Error(`tug: n is a whole number of pulls, got ${n}`);
    const one = PULL / tempo, L = n * one, marks = {};
    for (let k = 1; k <= n; k++) marks[`#pull${k}`] = (k - 0.5) * one;
    const at = (u) => {
      const v = clamp01(u), w = Math.sin(Math.PI * n * v);
      return { pull: Math.min(n, Math.floor(v * n) + 1), strain: w * w };
    };
    return { length: L, marks, at };
  }

  // A creep (accelerating, to CREEP_SHARE of the way over `creep` seconds)
  // and then a jump to the target in JUMP seconds (three frames).
  function snap({ creep = 0 }, tempo) {
    const C = creep / tempo, L = C + JUMP;
    const at = (u) => {
      const t = clamp01(u) * L;
      if (t <= C) return { value: C > 0 ? CREEP_SHARE * easeIn(t / C) : 0 };
      return { value: CREEP_SHARE + (1 - CREEP_SHARE) * ((t - C) / JUMP) };
    };
    return { length: L, marks: { "#jump": C }, at };
  }

  // Something kept up for as long as `until` says (a head following him, a
  // wag through a pat): it has no length of its own.
  function ongoing() {
    return { length: Infinity, marks: {}, at: (u) => ({ u: clamp01(u) }) };
  }

  // Several laws one after another, each already built: lengths add, each
  // part's marks are shifted by the parts before it (a mark published twice
  // fails), and at(u) is the current part's, with its index. `from`, if
  // given, is where the mover stands at the start: a part that doesn't move
  // him (a written length) holds him where the part before left him.
  function seq(parts, from = null) {
    let t = 0, cursor = from;
    const starts = [], places = [], marks = {}, crossings = [];
    for (const p of parts) {
      if (p.airborne) throw new Error("a leap goes in its own event, not in a seq");
      starts.push(t);
      places.push(cursor);
      for (const c of p.crossings || []) crossings.push({ name: c.name, time: t + c.time });
      for (const [k, v] of Object.entries(p.marks)) {
        if (k in marks) throw new Error(`two parts publish ${k}`);
        marks[k] = t + v;
      }
      t += p.length;
      if (p.end) cursor = p.end;
    }
    const L = t;
    const partAt = (u) => {
      const time = clamp01(u) * L;
      let i = 0;
      while (i < parts.length - 1 && time >= starts[i] + parts[i].length) i++;
      return { i, local: parts[i].length > 0 ? (time - starts[i]) / parts[i].length : 1 };
    };
    const at = (u) => {
      const { i, local } = partAt(u);
      const out = { part: i, ...parts[i].at(local) };
      if (!out.pos && places[i]) out.pos = places[i];
      return out;
    };
    const out = { length: L, marks, crossings, at, end: cursor || undefined, parts };
    // The track: the moving parts' tracks end to end (each starts where the
    // last stopped).
    if (parts.some((p) => p.track)) {
      const points = [], before = [];
      let run = 0;
      for (const p of parts) {
        before.push(run);
        if (!p.track) continue;
        for (const q of p.track.points) { const prev = points[points.length - 1]; if (!prev || prev[0] !== q[0] || prev[1] !== q[1]) points.push(q); }
        run += p.track.length;
      }
      if (points.length < 2) points.push(points[0]);
      out.track = FloorPlan.path(points);
      out.distanceAt = (u) => { const { i, local } = partAt(u); return before[i] + (parts[i].distanceAt ? parts[i].distanceAt(local) : 0); };
    }
    return out;
  }

  // A law cut short at `length` (by `until`): the same motion, its u scaled,
  // and only the marks it reaches.
  // A cut a hair past the end (float rounding of start + length - start)
  // is the end.
  const ROUNDING = 1e-9;
  function truncate(law, length) {
    if (length > law.length && length - law.length <= ROUNDING) length = law.length;
    if (length > law.length) throw new Error(`cut at ${length.toFixed(3)} s, past its own end at ${law.length.toFixed(3)} s`);
    const marks = {};
    for (const [k, v] of Object.entries(law.marks)) if (v <= length) marks[k] = v;
    const scale = Number.isFinite(law.length) ? length / law.length : 1;
    const at = Number.isFinite(law.length) ? (u) => law.at(clamp01(u) * scale) : law.at;
    const out = { ...law, length, marks, at };
    if (law.crossings) out.crossings = law.crossings.filter((c) => c.time <= length);
    if (law.parts) out.parts = undefined;
    if (law.end) out.end = (at(1).pos || law.end);
    if (law.track && Number.isFinite(law.length)) {
      // The track up to where the cut stops.
      const d = law.distanceAt(scale), T = law.track, points = [T.points[0]];
      for (let i = 1; i < T.points.length && T.at[i] < d; i++) points.push(T.points[i]);
      const p = FloorPlan.pointAt(T, d);
      points.push([p.x, p.z]);
      out.track = FloorPlan.path(points);
      out.distanceAt = (u) => law.distanceAt(clamp01(u) * scale);
    }
    return out;
  }

  const LAWS = {
    written, drive, swing, spring, fall, tug, snap, ongoing, hang, climb,
    walk: pathLaw("walk"), trot: pathLaw("trot"), run: pathLaw("run"), gallop: pathLaw("gallop"), tiptoe: pathLaw("tiptoe"),
    drag: treeLaw("drag"), carry: treeLaw("carry"), leap, roll,
  };
  // The laws whose args include a `path`.
  const PATH_LAWS = ["walk", "trot", "run", "gallop", "tiptoe", "drag", "carry", "leap", "roll"];

  return { ...LAWS, LAWS, PATH_LAWS, GAITS, TREE_LENGTH, HANG, HOOK_SHARE, CLIMB_SPEED, seq, truncate };
})();
