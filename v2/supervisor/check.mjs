// The lane-1 checks over the solved story: anchors, hand timing, layers,
// kinds and reasons (with causes inside the anchor chain), moves (and
// their guards), doors, walls, continuity (places included), problems and
// holds (engine-design.md section 3); and, for scenes 3 to 8, carry-over,
// cover (the cat's swipes on kitchen noises), words and smiles; the
// lettering list, flights after startles and the face lists; then the
// camera checks (camera_checks.mjs) and, with the drawing scripts loaded,
// the art checks (art_checks.mjs). Errors fail; warnings print. Every
// message names the event and what's wrong.
//
//   node v2/supervisor/check.mjs      (once whole, and once with each optional group cut)
import { fileURLToPath } from "node:url";
import { load } from "../tools/load.mjs";
import { checkCamera } from "../tools/camera_checks.mjs";
import { checkArt } from "../tools/art_checks.mjs";

// Two floor positions this close (metres) are the same place.
const EPS = 1e-9;
// A carried or dragged tree's base and tip are sampled so neither moves
// more than TRACK_STEP metres between samples (a piece stops halving at
// MIN_PIECE of u). A body's own track is exact, never sampled.
const TRACK_STEP = 0.02, MIN_PIECE = 1e-6;
// Places are held to regions this close either side of a crossing or a
// change (on the line itself, a point belongs to the room world.js gives
// it, not to either side).
const BESIDE = 1e-6;
// A doorway: the opening's span, this far (metres) either side of its
// line (the wall's depth); a body counts as in it within BODY of that;
// a swing is sampled every DOORWAY_STEP story seconds.
const DOORWAY = 0.15, BODY = 0.2, DOORWAY_STEP = 0.02;
// A startle is on its cause within STARTLE_CUE story seconds, and shows for
// at least STARTLE_FIRST before the flight.
const STARTLE_CUE = 0.2, STARTLE_FIRST = 0.5;

// Runs every check over the loaded globals. Returns { errors, warnings,
// solved }, each message "check: id what's wrong".
// `camera: false` runs the lane-1 checks alone (their tests edit the story's
// timing, which moves it under the shots).
export function check(g, { cut = [], camera = true, art = true } = {}) {
  const { Events, Clock, Machines, FloorPlan, Story } = g;
  const errors = [], warnings = [];
  const error = (check, id, msg) => errors.push(`${check}: ${id} ${msg}`);
  const warn = (check, id, msg) => warnings.push(`${check}: ${id} ${msg}`);

  // anchors: the format and the anchors, before anything is timed.
  let gathered;
  try { gathered = Events.applyCut(Events.gather(Story), cut); }
  catch (x) { const [id, ...rest] = x.message.split(": "); error("anchors", id, rest.join(": ")); return { errors, warnings }; }
  for (const e of Events.lint(gathered, Story)) error("anchors", e.id, e.message);
  if (errors.length) return { errors, warnings };
  let solved;
  try { solved = Events.solve(Story, { cut }); }
  catch (x) { error("solve", x.message.split(" ")[0], x.message.slice(x.message.indexOf(" ") + 1)); return { errors, warnings }; }
  const { byId } = solved, events = solved.events;

  // hand timing: a plus over 0.5 s warns.
  for (const e of events) if ((e.plus || 0) > Events.HAND_TIMING) warn("hand timing", e.id, `waits ${e.plus} s by hand after its anchor`);

  // layers: one body event per actor at a time.
  const bodies = new Map();
  for (const e of events) {
    if ((e.layer || "body") !== "body") continue;
    const who = e.mover || e.actor;
    if (!bodies.has(who)) bodies.set(who, []);
    bodies.get(who).push(e);
  }
  for (const [who, list] of bodies) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.start < b.end && b.start < a.end) error("layers", b.id, `is a body event of ${who} overlapping ${a.id} (${a.start.toFixed(2)} to ${a.end.toFixed(2)})`);
  }

  // kinds: one kind per actor event; a choice's trait is the actor's; a
  // reply answers another actor's event; a consequence is of its actor's
  // own event or a prop's; a prop event is a consequence. The cause is in
  // the event's own anchor chain and ended within the window before it.
  const chainOf = (e) => {
    const ids = new Set();
    for (let x = e; x; ) {
      const a = Events.anchorOf(x);
      if (!a.ref) break;
      const id = Events.parseRef(a.ref).id;
      if (ids.has(id)) break;
      ids.add(id);
      x = byId.get(id);
    }
    return ids;
  };
  for (const e of events) {
    const declared = ["reason", "answers", "of", "because"].filter((k) => e[k] != null);
    const ch = Story.characters[e.actor];
    if (!ch) {
      if (declared.length !== 1 || !["of", "because"].includes(declared[0])) { error("kinds", e.id, `is a prop's event, so it must be a consequence (of or because), not ${declared.join(" and ") || "nothing"}`); continue; }
    } else if (declared.length !== 1) { error("kinds", e.id, declared.length ? `declares ${declared.length} kinds (${declared.join(", ")}); it needs exactly one` : "declares no kind (reason, answers, of or because)"); continue; }
    if (e.because != null) {
      // A consequence of a state held at the event's start ("front door: open").
      let held = null;
      try { held = Machines.parseChange(e.because); } catch (x) { /* reported below */ }
      if (!held || held.states.length !== 1) error("kinds", e.id, `is because "${e.because}"; a held state is "<machine>: <state>"`);
      else if (!solved.machines.has(held.machine)) error("kinds", e.id, `is because "${e.because}", but there is no machine "${held.machine}"`);
      else {
        const now = Events.stateAt(solved, held.machine, e.start);
        if (now !== held.states[0]) error("kinds", e.id, `is because "${e.because}", but ${held.machine} is "${now}" at its start (${e.start.toFixed(2)})`);
      }
      if (ch && !Story.involuntary.includes(e.does)) error("kinds", e.id, `is a consequence (because ${e.because}), so it must be an involuntary act (does: ${Story.involuntary.join(", ")}), not ${e.does == null ? "nothing" : `"${e.does}"`}; a choice needs a reason`);
      continue;
    }
    if (e.reason != null) {
      const m = /^([a-z]+): \S/.exec(e.reason);
      if (!m) error("kinds", e.id, `has reason "${e.reason}"; a reason is "<trait>: <a few words>"`);
      else if (!ch.traits.includes(m[1])) error("kinds", e.id, `gives the reason "${m[1]}", which isn't one of ${e.actor}'s traits (${ch.traits.join(", ")})`);
      continue;
    }
    const ref = e.answers != null ? e.answers : e.of, what = e.answers != null ? "answers" : "is of";
    const cause = byId.get(ref);
    if (!cause) { error("kinds", e.id, `${what} an unknown event "${ref}"`); continue; }
    if (e.answers != null && cause.actor === e.actor) error("kinds", e.id, `answers ${ref}, its own actor's event; a reply answers another actor`);
    if (e.of != null && ch && cause.actor !== e.actor && Story.characters[cause.actor]) error("kinds", e.id, `is of ${ref}, another character's event; that is a reply (answers)`);
    if (e.of != null && ch && !Story.involuntary.includes(e.does)) error("kinds", e.id, `is a consequence (of ${ref}), so it must be an involuntary act (does: ${Story.involuntary.join(", ")}), not ${e.does == null ? "nothing" : `"${e.does}"`}; a choice needs a reason`);
    if (cause.start > e.start) error("kinds", e.id, `${what} ${ref}, which starts later`);
    else if (!chainOf(e).has(ref)) error("kinds", e.id, `${what} ${ref}, which isn't in its anchor chain (${[...chainOf(e)].join(" <- ") || "none"})`);
    else if (cause.end < e.start - Events.CAUSE_WINDOW) error("kinds", e.id, `${what} ${ref}, which ended ${(e.start - cause.end).toFixed(2)} s before it starts (more than ${Events.CAUSE_WINDOW} s)`);
  }

  // moves: each machine's changes in time order; each from is the state
  // then; each move allowed for this event, its guard holding.
  const owns = (name, owner) => Story.problems[name] != null && Story.problems[name].owner === owner;
  const isSetback = (x, owner) => (x.problem != null && owns(x.problem, owner)) || (x.attempts != null && owns(x.attempts, owner) && x.solves !== x.attempts);
  // At a setback: the event is one, or its `of` chain reaches one that
  // ended within the cause window of the event's start (the whole walk is
  // bounded, not each link). Returns null if so, else why not.
  const notAtSetback = (e, owner) => {
    for (let x = e, seen = new Set(); x && !seen.has(x.id); seen.add(x.id), x = x.of != null ? byId.get(x.of) : null) {
      if (!isSetback(x, owner)) continue;
      if (x === e || x.end >= e.start - Events.CAUSE_WINDOW) return null;
      return `its setback, ${x.id}, ended ${(e.start - x.end).toFixed(2)} s before it starts, more than ${Events.CAUSE_WINDOW} s`;
    }
    return "no setback in its of chain";
  };
  for (const [name, list] of solved.changes) {
    const m = solved.machines.get(name);
    let state = m.initial;
    for (const mv of list) {
      const e = byId.get(mv.id);
      if (mv.from !== state) { error("moves", e.id, `moves ${name} from "${mv.from}", but it is "${state}" then`); state = mv.to; continue; }
      const owner = m.by ? m.by.actors[0] : null, answered = e.answers != null ? byId.get(e.answers) : null;
      const whyNotSetback = owner ? notAtSetback(e, owner) : "the machine has no owner";
      const wrong = Machines.check(m, mv.from, mv.to, {
        event: e, time: mv.time, stateAt: (mm, t) => Events.stateAt(solved, mm, t),
        answeredActor: answered ? answered.actor : null, setback: whyNotSetback === null,
      });
      if (wrong) error("moves", e.id, /needs at a setback/.test(wrong) ? `${wrong}: ${whyNotSetback}` : wrong);
      state = mv.to;
    }
  }

  // The tracks an event moves. Its mover's body runs along its law's
  // `track`, straight pieces, tested exactly. A carried or dragged tree's
  // base and tip curve round corners, so they are sampled: points at u from
  // 0 to 1, each piece halved until neither end moves more than TRACK_STEP.
  const sampledEnd = (e, end) => {
    const pt = (u) => e.motion.at(u)[end], us = [0], pts = [pt(0)];
    const split = (u0, p0, u1, p1) => {
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > TRACK_STEP && u1 - u0 > MIN_PIECE) {
        const um = (u0 + u1) / 2, pm = pt(um);
        split(u0, p0, um, pm); split(um, pm, u1, p1);
      } else { us.push(u1); pts.push(p1); }
    };
    const n = Math.max(1, Math.ceil(e.motion.track.length / TRACK_STEP));
    for (let i = 1; i <= n; i++) split((i - 1) / n, pts[pts.length - 1], i / n, pt(i / n));
    return { what: `the tree's ${end}`, us, pts };
  };
  const bodyTrack = (e) => (e.mover && e.motion.track ? e.motion.track : null);
  const treeEnds = (e) => (bodyTrack(e) && e.motion.at(0).base ? ["base", "tip"].map((end) => sampledEnd(e, end)) : []);
  const timeAtU = (e, u) => e.start + u * (e.end - e.start);

  // doors: a door's swing has its own anchor as its cause, an event of a
  // character allowed to open doors, standing at it, that acts on that door
  // with a door act toward the state the swing ends in. An act on a door
  // has a swing as its consequence. Every track crosses a door only while
  // it is open and no swing of it is under way.
  // A door is an opening's panel (the front door) or a door with no opening
  // (the fridge's, the oven's), whose machine has its name.
  const doorMachineOf = (name) => { const o = FloorPlan.openings.find((x) => x.name === name); return o ? o.machine : FloorPlan.reach[name] ? name : null; };
  const swingsOf = new Map();
  for (const e of events) if (FloorPlan.reach[e.actor]) {
    const m = doorMachineOf(e.actor);
    if (!swingsOf.has(m)) swingsOf.set(m, []);
    swingsOf.get(m).push(e);
  }
  for (const e of events) {
    if (e.acts != null) {
      if (!FloorPlan.reach[e.acts]) error("doors", e.id, `acts on "${e.acts}", which isn't a door (${Object.keys(FloorPlan.reach).join(", ")})`);
      else if (!(e.does in Story.doorActs)) error("doors", e.id, `acts on the ${e.acts} but does "${e.does}", which isn't a door act (${Object.keys(Story.doorActs).join(", ")})`);
      else if (!events.some((d) => d.actor === e.acts && d.of === e.id)) error("doors", e.id, `${e.does} the ${e.acts}, but no swing of it is a consequence of ${e.id}`);
    }
    const R = FloorPlan.reach[e.actor];
    if (!R) continue;
    if (e.after == null || e.of !== e.after || (e.plus || 0) !== 0) { error("doors", e.id, `swings the ${e.actor}; its cause must be its own anchor (after: X, of: X, no plus), not of ${e.of} ${e.after != null ? "after " + e.after : "with " + e.with}${e.plus ? " +" + e.plus : ""}`); continue; }
    const cause = byId.get(e.of), to = (e.moves.find((mv) => mv.machine === doorMachineOf(e.actor)) || {}).to;
    if (cause.acts !== e.actor) error("doors", e.id, `swings the ${e.actor} because of ${e.of}, which doesn't act on it (it needs acts: "${e.actor}" and a door act: ${Object.keys(Story.doorActs).join(", ")})`);
    else if (!(cause.does in Story.doorActs)) error("doors", e.id, `swings the ${e.actor} because of ${e.of}, which does "${cause.does}", not a door act (${Object.keys(Story.doorActs).join(", ")})`);
    else if (Story.doorActs[cause.does] !== to) error("doors", e.id, `swings the ${e.actor} ${to}, but ${e.of} ${cause.does} it, which makes it ${Story.doorActs[cause.does]}`);
    else if (!Story.doorOpeners.includes(cause.actor)) error("doors", e.id, `swings the ${e.actor} because of ${cause.actor} (${e.of}), who doesn't open doors (only ${Story.doorOpeners.join(", ")})`);
    else {
      const p = Events.positionAt(solved, cause.actor, e.start);
      if (p[0] < R.x0 || p[0] > R.x1 || p[1] < R.z0 || p[1] > R.z1) error("doors", e.id, `swings the ${e.actor}, but ${cause.actor} (${e.of}) is at ${fmt(p)}, not at the door`);
    }
  }
  // Whether a track may cross door machine `m` at t: null if so, else why not.
  const doorBars = (m, t) => {
    const sw = (swingsOf.get(m) || []).find((d) => d.start < t && t < d.end);
    if (sw) return `while it swings (${sw.id}, ${sw.start.toFixed(2)} to ${sw.end.toFixed(2)})`;
    const s = Events.stateAt(solved, m, t);
    return s === "open" ? null : `while it is ${s}`;
  };
  for (const e of events) {
    if (!bodyTrack(e)) continue;
    const reported = new Set();
    for (const c of e.motion.crossings || []) {
      if (!c.machine || reported.has(c.name)) continue;
      const t = e.start + c.time, why = doorBars(c.machine, t);
      if (why) { reported.add(c.name); error("doors", e.id, `takes ${e.mover} through the ${c.name} at ${t.toFixed(2)} ${why}`); }
    }
    for (const tr of treeEnds(e)) {
      const reported = new Set();
      for (let i = 1; i < tr.pts.length; i++) {
        const A = tr.pts[i - 1], B = tr.pts[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (L === 0) continue;
        for (const c of FloorPlan.crossings(FloorPlan.path([A, B]))) {
          if (!c.machine || reported.has(c.name)) continue;
          const t = timeAtU(e, tr.us[i - 1] + (tr.us[i] - tr.us[i - 1]) * (c.distance / L)), why = doorBars(c.machine, t);
          if (why) { reported.add(c.name); error("doors", e.id, `takes ${tr.what} through the ${c.name} at ${t.toFixed(2)} ${why}`); }
        }
      }
    }
  }

  // doorways: no door swings while anything is in its doorway: a
  // character's body (within BODY of the strip) or the tree, carried,
  // dragged or lying where its last move left it, standing still or
  // moving. The doorway is the opening's span, DOORWAY either side of its
  // line; sampled every DOORWAY_STEP story seconds over each swing, ends
  // included.
  const treeMoves = events.filter((e) => e.end > e.start && e.motion.at(0).base).sort((a, b) => a.start - b.start);
  const treeAt = (t) => {
    let last = null;
    for (const e of treeMoves) if (e.start <= t) last = e;
    if (!last) return null;
    const a = last.motion.at(Math.min(1, (t - last.start) / (last.end - last.start)));
    return [a.base, a.tip];
  };
  const segmentHitsBox = (A, B, b) => {
    let t0 = 0, t1 = 1;
    const d = [B[0] - A[0], B[1] - A[1]], lo = [b.x0, b.z0], hi = [b.x1, b.z1];
    for (let k = 0; k < 2; k++) {
      if (d[k] === 0) { if (A[k] < lo[k] || A[k] > hi[k]) return false; continue; }
      let ta = (lo[k] - A[k]) / d[k], tb = (hi[k] - A[k]) / d[k];
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
    return true;
  };
  for (const e of events) {
    const o = FloorPlan.openings.find((x) => x.machine && x.name === e.actor);
    if (!o) continue;
    const strip = o.z != null ? { x0: o.a, x1: o.b, z0: o.z - DOORWAY, z1: o.z + DOORWAY } : { x0: o.x - DOORWAY, x1: o.x + DOORWAY, z0: o.a, z1: o.b };
    const body = { x0: strip.x0 - BODY, x1: strip.x1 + BODY, z0: strip.z0 - BODY, z1: strip.z1 + BODY };
    const n = Math.max(1, Math.ceil((e.end - e.start) / DOORWAY_STEP));
    let found = null;
    for (let i = 0; i <= n && !found; i++) {
      const t = e.start + ((e.end - e.start) * i) / n;
      for (const who of Object.keys(Story.characters)) {
        const p = Events.positionAt(solved, who, t);
        if (p[0] >= body.x0 && p[0] <= body.x1 && p[1] >= body.z0 && p[1] <= body.z1) { found = `${who} is in its doorway at ${fmt(p)} at ${t.toFixed(2)}`; break; }
      }
      const tr = !found && treeAt(t);
      if (tr && segmentHitsBox(tr[0], tr[1], strip)) found = `the tree (base ${fmt(tr[0])}, tip ${fmt(tr[1])}) is in its doorway at ${t.toFixed(2)}`;
    }
    if (found) error("doorways", e.id, `swings the ${e.actor} while ${found}`);
  }

  // walls: no track passes through a wall, furniture or an obstacle. A
  // leap (`airborne`) clears furniture, never a wall.
  for (const e of events) {
    if (!bodyTrack(e)) continue;
    for (const tr of [{ what: e.mover, pts: e.motion.track.points }, ...treeEnds(e)]) {
      const seen = new Set();
      for (const b of FloorPlan.blocked(FloorPlan.path(tr.pts))) {
        if (seen.has(b.what) || (e.motion.airborne && !b.wall)) continue;
        seen.add(b.what);
        error("walls", e.id, `takes ${tr.what} through ${b.what} (near ${fmt(tr.pts[b.segment - 1])})`);
      }
    }
  }

  // continuity: a path written with a `from` starts where its actor is;
  // every place machine agrees with the region its character stands in.
  // A place machine's state changes only at its changes, and the region
  // only where a track crosses an opening or a place box (every moving law
  // reports its crossings exactly), so it is enough to look at the start,
  // and either side of each change and each crossing.
  for (const e of events) {
    if (e.from == null || !e.mover || !e.motion.path) continue;
    const written = e.motion.path.points[0];
    if (Math.hypot(written[0] - e.position[0], written[1] - e.position[1]) > EPS)
      error("continuity", e.id, `starts at ${e.from} (${fmt(written)}), but ${e.mover} is at ${fmt(e.position)}`);
  }
  const regionNames = new Set(["outdoors", ...FloorPlan.rooms.map((r) => r.name), ...Object.keys(FloorPlan.placeBoxes)]);
  const where = (region) => (region === "outdoors" ? "outdoors" : region.startsWith("the ") ? `in ${region}` : `in the ${region}`);
  for (const [who, pm] of Object.entries(Story.placeMachines)) {
    const regions = Story.placeRegions[pm], machine = solved.machines.get(pm);
    const bad = machine.states.filter((s) => !regionNames.has(regions[s]));
    if (bad.length) { error("continuity", "-", `${pm}'s states ${bad.map((s) => `"${s}"`).join(", ")} name no region (a room, outdoors or a place box)`); continue; }
    const boxes = Object.values(regions).filter((r) => r in FloorPlan.placeBoxes);
    const times = [{ t: 0, id: "-" }];
    for (const e of events) {
      if (e.mover !== who) continue;
      for (const c of e.motion.crossings || []) times.push({ t: e.start + c.time - BESIDE, id: e.id }, { t: e.start + c.time + BESIDE, id: e.id });
    }
    for (const mv of solved.changes.get(pm)) times.push({ t: mv.time - BESIDE, id: mv.id }, { t: mv.time + BESIDE, id: mv.id });
    const reported = new Set();
    for (const { t, id } of times.sort((a, b) => a.t - b.t)) {
      if (t < 0 || reported.has(id)) continue;
      const state = Events.stateAt(solved, pm, t), got = FloorPlan.regionAt(Events.positionAt(solved, who, t), boxes);
      if (regions[state] !== got) { reported.add(id); error("continuity", id, `has ${who} ${where(got)} at ${t.toFixed(2)}, but ${pm} is "${state}" (${where(regions[state])})`); }
    }
  }

  // problems: each raise declared; each solve after a raise; every raise
  // solved; what a solve says stays true does, from the solve to its until
  // (or the next raise of the same problem). Attempts name a raised problem.
  const raises = new Map(), solves = new Map();
  for (const e of [...events].sort((a, b) => a.start - b.start)) {
    if (e.problem != null) {
      if (!Story.problems[e.problem]) error("problems", e.id, `raises "${e.problem}", which isn't declared`);
      else { if (!raises.has(e.problem)) raises.set(e.problem, []); raises.get(e.problem).push(e); }
    }
    if (e.attempts != null) {
      if (!Story.problems[e.attempts]) error("problems", e.id, `attempts "${e.attempts}", which isn't declared`);
      else if (!raises.has(e.attempts)) error("problems", e.id, `attempts "${e.attempts}", which no earlier event raises`);
    }
    if (e.solves != null) {
      if (!raises.has(e.solves)) error("problems", e.id, `solves "${e.solves}", which no earlier event raises`);
      else { if (!solves.has(e.solves)) solves.set(e.solves, []); solves.get(e.solves).push(e); }
    }
  }
  for (const [name, decl] of Object.entries(Story.problems)) {
    const rs = raises.get(name) || [], ss = solves.get(name) || [];
    // A problem of a scene not converted yet (the rebuild plays only some) is left alone.
    if (!rs.length && Story.staging && !Object.keys(Story.staging).some((n) => (Story.scenes[n].events || []).some((e) => e.problem === name))) continue;
    if (!rs.length) { error("problems", "-", `"${name}" is declared but no event raises it`); continue; }
    for (const r of rs) if (!ss.some((s) => s.start >= r.start && !rs.some((r2) => r2.start > r.start && r2.start <= s.start)))
      error("problems", r.id, `raises "${name}", which is never solved`);
    let until = solved.end;
    try { if (decl.until !== "the end") until = Events.timeAt(solved, decl.until); }
    catch (x) { if (!Story.staging) throw x; } // its until is in a scene not converted yet: to the end of what plays
    const ok = (state) => (decl.stays.is != null ? state === decl.stays.is : state !== decl.stays.not);
    for (const s of ss) {
      const next = rs.find((r) => r.start > s.start), stop = next ? Math.min(until, next.start) : until;
      const times = [s.end, ...solved.changes.get(decl.stays.machine).map((c) => c.time).filter((t) => t > s.end && t <= stop)];
      for (const t of times) {
        const st = Events.stateAt(solved, decl.stays.machine, t);
        if (!ok(st)) {
          const by = solved.changes.get(decl.stays.machine).filter((c) => c.time === t).map((c) => c.id).join(", ") || s.id;
          error("problems", by, `breaks "${name}" (solved by ${s.id}): ${decl.stays.machine} is "${st}" at ${t.toFixed(2)}, at or before its until at ${stop.toFixed(2)}`);
          break;
        }
      }
    }
  }

  // carry-over: every scene after the first declares, in `starts`, the
  // state of each machine its events change; that is the state the scenes
  // before it left the machine in, and no earlier scene changes it again
  // after this scene first has (`whenCut` on a scene overrides its starts).
  const sceneNums = Object.keys(Story.scenes).map(Number).sort((a, b) => a - b);
  for (const n of sceneNums.slice(1)) {
    const sc = Story.scenes[n];
    if (!sc.starts) { error("carry-over", `scene ${n}`, "declares no starts (the state of each machine it changes)"); continue; }
    const starts = { ...sc.starts };
    for (const g of cut) Object.assign(starts, ((sc.whenCut || {})[g] || {}).starts || {});
    const mine = new Set();
    for (const e of events) if (e.scene === n) for (const mv of e.moves) mine.add(mv.machine);
    for (const name of mine) if (!(name in starts)) error("carry-over", `scene ${n}`, `changes ${name} but doesn't declare its start`);
    for (const [name, state] of Object.entries(starts)) {
      if (!solved.machines.has(name)) { error("carry-over", `scene ${n}`, `declares a start for "${name}", which isn't a machine`); continue; }
      const list = solved.changes.get(name);
      const before = list.filter((c) => byId.get(c.id).scene < n), first = list.find((c) => byId.get(c.id).scene === n);
      const left = before.length ? before[before.length - 1].to : solved.initial[name];
      if (left !== state) error("carry-over", `scene ${n}`, `starts ${name} "${state}", but the scenes before it leave it "${left}"${before.length ? ` (${before[before.length - 1].id})` : ""}`);
      const late = first && before.find((c) => c.time > first.time || (c.time === first.time && c.seq > first.seq));
      if (late) error("carry-over", late.id, `changes ${name} at ${late.time.toFixed(2)}, after scene ${n} has (${first.id} at ${first.time.toFixed(2)})`);
    }
  }

  // words: the card says one line aloud; the full smile (`does: "smiles"`)
  // only at Story.faces.full, once he is content.
  const speakers = events.filter((e) => e.says != null);
  if (speakers.length > 1) for (const e of speakers.slice(1)) error("words", e.id, `says "${e.says}", but the card's one spoken line is ${speakers[0].id}'s`);
  // (A list entry of a scene not loaded, as in the lane-1 tests, is left alone.)
  const loaded = (id) => Story.scenes[id.split(".")[0]] != null;
  const known = new Set(Events.gather(Story).map((x) => x.id));
  for (const kind of ["mild", "cross"]) for (const id of Object.keys(Story.faces[kind])) if (loaded(id) && !known.has(id)) warn("faces", id, `is on Story.faces.${kind}, but there is no such event`);

  // lettering: the one list of words on screen (story/lettering.js). Each
  // entry names an event (or one cut with its group), a key in it, a kind
  // and why it earns its place; one cry at most; every spoken line listed.
  const keyAt = (e, at) => (at === "start" ? e.start : at === "end" ? e.end : typeof at === "number" ? e.start + at * (e.end - e.start) : e.marks[at]);
  for (const l of Story.lettering) {
    if (!loaded(l.id)) continue;
    const e = byId.get(l.id), name = `"${l.text}"`;
    if (!e) { if (!known.has(l.id)) warn("lettering", l.id, `letters ${name}, but there is no such event`); continue; }
    if (keyAt(e, l.at) == null) error("lettering", l.id, `letters ${name} at "${l.at}", which isn't a key of the event (start, end, a share, or one of its marks: ${Object.keys(e.marks).join(", ") || "none"})`);
    if (!Story.letteringKinds.includes(l.kind)) error("lettering", l.id, `letters ${name} as "${l.kind}", not one of ${Story.letteringKinds.join(", ")}`);
    if (!l.why || !l.text) error("lettering", l.id, `letters ${name} with no ${l.text ? "why" : "text"}: each entry says why it earns its place`);
    if (l.kind === "speech" && e.says !== l.text) error("lettering", l.id, `letters ${name} as speech, but the event says ${e.says == null ? "nothing" : `"${e.says}"`}`);
  }
  for (const e of speakers) if (!Story.lettering.some((l) => l.id === e.id && l.kind === "speech" && l.text === e.says)) error("lettering", e.id, `says "${e.says}", which isn't on Story.lettering`);

  // startle: a pet's flight state (Story.flights) is reached only from
  // "startled", entered by an event timed with its cause (with it, or one
  // of its marks, within STARTLE_CUE) at least STARTLE_FIRST before the flight.
  for (const [machine, flight] of Object.entries(Story.flights)) for (const mv of solved.changes.get(machine) || []) {
    if (mv.to !== flight) continue;
    const e = byId.get(mv.id);
    if (mv.from !== "startled") { error("startle", e.id, `takes ${machine} to "${flight}" from "${mv.from}": a flight comes only from a shown startle ("startled")`); continue; }
    const into = (solved.changes.get(machine) || []).filter((c) => c.to === "startled" && c.time <= mv.time).pop(), s = into && byId.get(into.id);
    if (!s) { error("startle", e.id, `flees from "startled", but no event startles ${e.actor}`); continue; }
    const cause = s.answers != null ? s.answers : s.of, ref = s.with != null ? Events.parseRef(s.with) : null;
    if (!ref || ref.id !== cause || (s.plus || 0) > STARTLE_CUE) error("startle", s.id, `startles ${e.actor}, but not on its cause: it must be with ${cause} (or a mark of it), within ${STARTLE_CUE} s`);
    if (e.start - s.start < STARTLE_FIRST - 1e-9) error("startle", e.id, `flees ${(e.start - s.start).toFixed(2)} s after the startle (${s.id}); at least ${STARTLE_FIRST} s of startle first`);
  }

  // holds: resolved from their anchors, they don't overlap.
  const holds = [];
  if (Story.staging) holds.push(...g.EditList.holds(Story));
  else for (const n of Object.keys(Story.scenes)) holds.push(...(Story.scenes[n].holds || []));
  try {
    for (const o of Clock.overlaps(Clock.resolve(Clock.kept(holds, cut), solved)))
      error("holds", Clock.describe(o.b.anchor), `starts at ${o.b.at.toFixed(2)}, inside the hold at ${Clock.describe(o.a.anchor)} (${o.a.at.toFixed(2)} to ${(o.a.skip ? o.a.at + o.a.skip : o.a.at + o.a.rate * o.a.for).toFixed(2)})`);
  } catch (x) { error("holds", "-", x.message); }

  // The camera checks (camera_checks.mjs), on a story that solved clean;
  // the art checks (art_checks.mjs) when the drawing scripts are loaded.
  if (Story.staging) for (const p of g.Controller.lint(Story)) error(p.rule, p.beat, p.message);
  const clean = !errors.length;
  if (camera && clean) checkCamera(g, { cut }, error, warn);
  if (art && g.Poses && clean) checkArt(g, { cut }, error, warn);

  return { errors, warnings, solved };
}

const fmt = (p) => `${p[0].toFixed(2)}, ${p[1].toFixed(2)}`;

// The optional groups the scenes declare, for the cut runs.
export function optionalGroups(g) {
  return [...new Set(g.Events.gather(g.Story).filter((e) => e.optional).map((e) => e.optional))];
}

// The role that owns each rule (roles.md, the script supervisor's
// principle 9), and the roles in pipeline order, for the ranking.
export const OWNERS = {
  anchors: "director", solve: "director", kinds: "director", moves: "director", problems: "director", "carry-over": "director",
  layers: "director", "hand timing": "director", line: "director", covered: "director", blocking: "director", "two seconds": "director",
  plan: "director", shake: "director", coverage: "director", staging: "director",
  doors: "set", doorways: "set", walls: "set", continuity: "set", adapter: "set",
  overlap: "actors", faces: "actors", gaze: "actors", startle: "actors", gait: "actors",
  shows: "crew", framing: "crew", size: "crew", "camera moves": "crew", "camera place": "crew", shots: "crew",
  holds: "editor", cuts: "editor",
  words: "sound", lettering: "sound",
};
export const ROLES = ["director", "set", "actors", "crew", "editor", "sound"];
// A message "rule: id what's wrong" as "ROLE rule: id what's wrong".
export function routed(msg) {
  const rule = msg.slice(0, msg.indexOf(":")), role = OWNERS[rule];
  if (!role) throw new Error(`the rule "${rule}" has no owning role (supervisor/check.mjs OWNERS)`);
  return { role, text: `${role.toUpperCase()} ${msg}` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, warnings } = check(load({ page: true }));
  const rank = (list) => list.map(routed).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  for (const w of rank(warnings)) console.log(`warning ${w.text}`);
  for (const e of rank(errors)) console.log(`ERROR ${e.text}`);
  console.log(`check: ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
