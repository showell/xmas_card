// The lane-1 checks over the solved story: anchors, hand timing, layers,
// moves (and their guards), kinds and reasons, doors, walls, continuity,
// problems and holds (engine-design.md section 3). Errors fail; warnings
// print. Every message names the event and what's wrong.
//
//   node v2/tools/check.mjs
import { fileURLToPath } from "node:url";
import { load } from "./load.mjs";

// Two floor positions this close (metres) are the same place.
const EPS = 1e-9;

// Runs every check over the loaded globals. Returns { errors, warnings },
// each a list of "check: id message" strings.
export function check(g, { cut = [] } = {}) {
  const { Events, Clock, Machines, FloorPlan, Story } = g;
  const errors = [], warnings = [];
  const error = (check, id, msg) => errors.push(`${check}: ${id} ${msg}`);
  const warn = (check, id, msg) => warnings.push(`${check}: ${id} ${msg}`);

  // anchors: the format and the anchors, before anything is timed.
  const gathered = Events.applyCut(Events.gather(Story), cut);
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
  for (const [who, list] of bodies) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.start < b.end && b.start < a.end) error("layers", b.id, `is a body event of ${who} overlapping ${a.id} (${a.start.toFixed(2)} to ${a.end.toFixed(2)})`);
    }
  }

  // kinds: one kind per actor event; a choice's trait is the actor's; a
  // reply answers another actor's earlier event; a consequence is of its
  // actor's own earlier event or a prop's; a prop event is a consequence.
  for (const e of events) {
    const declared = ["reason", "answers", "of"].filter((k) => e[k] != null);
    const ch = Story.characters[e.actor];
    if (!ch) {
      if (declared.length !== 1 || declared[0] !== "of") { error("kinds", e.id, `is a prop's event, so it must be a consequence (of), not ${declared.join(" and ") || "nothing"}`); continue; }
    } else if (declared.length !== 1) { error("kinds", e.id, declared.length ? `declares ${declared.length} kinds (${declared.join(", ")}); it needs exactly one` : "declares no kind (reason, answers or of)"); continue; }
    if (e.reason != null) {
      const m = /^([a-z]+): \S/.exec(e.reason);
      if (!m) error("kinds", e.id, `has reason "${e.reason}"; a reason is "<trait>: <a few words>"`);
      else if (!ch.traits.includes(m[1])) error("kinds", e.id, `gives the reason "${m[1]}", which isn't one of ${e.actor}'s traits (${ch.traits.join(", ")})`);
    }
    const ref = e.answers != null ? e.answers : e.of;
    if (ref == null) continue;
    const other = byId.get(ref), what = e.answers != null ? "answers" : "is of";
    if (!other) { error("kinds", e.id, `${what} an unknown event "${ref}"`); continue; }
    if (other.start > e.start) error("kinds", e.id, `${what} ${ref}, which starts later`);
    if (e.answers != null && other.actor === e.actor) error("kinds", e.id, `answers ${ref}, its own actor's event; a reply answers another actor`);
    if (e.of != null && ch && other.actor !== e.actor && Story.characters[other.actor]) error("kinds", e.id, `is of ${ref}, another character's event; that is a reply (answers)`);
  }

  // moves: each machine's changes in time order; each from is the state
  // then; each move allowed for this event, its guard holding.
  const owns = (name, owner) => Story.problems[name] != null && Story.problems[name].owner === owner;
  const isSetback = (x, owner) => (x.problem != null && owns(x.problem, owner)) || (x.attempts != null && owns(x.attempts, owner) && x.solves !== x.attempts);
  // At a setback: the event is one, or its `of` chain reaches one.
  const isSetbackFor = (e, owner) => {
    for (let x = e, seen = new Set(); x && !seen.has(x.id); seen.add(x.id), x = x.of != null ? byId.get(x.of) : null)
      if (isSetback(x, owner)) return true;
    return false;
  };
  for (const [name, list] of solved.changes) {
    const m = solved.machines.get(name);
    let state = m.initial;
    for (const mv of list) {
      const e = byId.get(mv.id);
      if (mv.from !== state) { error("moves", e.id, `moves ${name} from "${mv.from}", but it is "${state}" then`); state = mv.to; continue; }
      const owner = m.by ? m.by.actors[0] : null;
      const answered = e.answers != null ? byId.get(e.answers) : null;
      const wrong = Machines.check(m, mv.from, mv.to, {
        event: e, time: mv.time, stateAt: (mm, t) => Events.stateAt(solved, mm, t),
        answeredActor: answered ? answered.actor : null, setback: owner ? isSetbackFor(e, owner) : false,
      });
      if (wrong) error("moves", e.id, wrong);
      state = mv.to;
    }
  }

  // The path parts of an event's law, each with the part of it travelled.
  const pathsOf = (e) => (e.motion.parts ? e.motion.parts : [e.motion]).filter((l) => l.path).map((l) => travelled(FloorPlan, l));

  // doors: a path crosses a door only while it is open; a door swings only
  // as a consequence of an event of an actor standing at it.
  for (const e of events) {
    for (const [key, t] of Object.entries(e.marks)) {
      if (!key.startsWith("@")) continue;
      const o = FloorPlan.openings.find((x) => x.name === key.slice(1));
      if (!o || !o.machine) continue;
      const s = Events.stateAt(solved, o.machine, t);
      if (s !== "open") error("doors", e.id, `crosses the ${o.name} at ${t.toFixed(2)} while it is ${s}`);
    }
    const door = Object.keys(FloorPlan.reach).find((d) => d === e.actor);
    if (door) {
      const cause = byId.get(e.of), R = FloorPlan.reach[door];
      const p = cause && Story.characters[cause.actor] ? Events.positionAt(solved, cause.actor, e.start) : null;
      if (!p) error("doors", e.id, `swings the ${door} with no character's event as its cause (of ${e.of})`);
      else if (p[0] < R.x0 || p[0] > R.x1 || p[1] < R.z0 || p[1] > R.z1) error("doors", e.id, `swings the ${door}, but ${cause.actor} (${e.of}) is at ${fmt(p)}, not at the door`);
    }
  }

  // walls: a path never passes through a wall, furniture or an obstacle.
  for (const e of events) for (const P of pathsOf(e)) for (const b of FloorPlan.blocked(P)) error("walls", e.id, `passes through ${b.what} (segment ${b.segment} of ${fmtPath(P)})`);

  // continuity: a path written with a `from` starts where its actor is;
  // a path that ends in another room changes its actor's place to it.
  for (const e of events) {
    if (!e.mover || !e.motion.end) continue;
    if (e.from != null) {
      const written = e.motion.path ? e.motion.path.points[0] : null;
      if (written && Math.hypot(written[0] - e.position[0], written[1] - e.position[1]) > EPS)
        error("continuity", e.id, `starts at ${e.from} (${fmt(written)}), but ${e.mover} is at ${fmt(e.position)}`);
    }
    const pm = Story.placeMachines[e.mover];
    if (!pm) continue;
    const room = FloorPlan.roomAt(e.to), want = Story.placeNames[room];
    const before = Events.stateAt(solved, pm, e.start - EPS), after = Events.stateAt(solved, pm, e.end);
    if (!want) error("continuity", e.id, `ends in the ${room}, which no place machine names`);
    else if (after !== want) error("continuity", e.id, `ends ${want === "outdoors" ? "outdoors" : want}, but ${pm} is "${after}"${after === before ? " (no place change)" : ""}`);
  }

  // problems: each raised one declared, solved later, and what it says
  // stays true does, from the solve to its until.
  const raised = new Map(), solvedBy = new Map();
  for (const e of [...events].sort((a, b) => a.start - b.start)) {
    if (e.problem != null) {
      if (!Story.problems[e.problem]) error("problems", e.id, `raises "${e.problem}", which isn't declared`);
      else raised.set(e.problem, e);
    }
    if (e.attempts != null) {
      if (!Story.problems[e.attempts]) error("problems", e.id, `attempts "${e.attempts}", which isn't declared`);
      else if (!raised.has(e.attempts)) error("problems", e.id, `attempts "${e.attempts}", which no earlier event raises`);
    }
    if (e.solves != null) {
      const p = raised.get(e.solves);
      if (!p) error("problems", e.id, `solves "${e.solves}", which no earlier event raises`);
      else solvedBy.set(e.solves, e);
    }
  }
  for (const [name, decl] of Object.entries(Story.problems)) {
    const p = raised.get(name), s = solvedBy.get(name);
    if (!p) { error("problems", "-", `"${name}" is declared but no event raises it`); continue; }
    if (!s) { error("problems", p.id, `raises "${name}", which is never solved`); continue; }
    const until = decl.until === "the end" ? solved.end : Events.timeAt(solved, decl.until);
    const ok = (state) => (decl.stays.is != null ? state === decl.stays.is : state !== decl.stays.not);
    const times = [s.end, ...solved.changes.get(decl.stays.machine).map((c) => c.time).filter((t) => t > s.end && t <= until)];
    for (const t of times) {
      const st = Events.stateAt(solved, decl.stays.machine, t);
      if (!ok(st)) {
        const by = solved.changes.get(decl.stays.machine).filter((c) => c.time === t).map((c) => c.id).join(", ") || s.id;
        error("problems", by, `breaks "${name}" (solved by ${s.id}): ${decl.stays.machine} is "${st}" at ${t.toFixed(2)}, before its until at ${until.toFixed(2)}`);
        break;
      }
    }
  }

  // holds: resolved from their anchors, they don't overlap.
  const holds = [];
  for (const n of Object.keys(Story.scenes)) holds.push(...(Story.scenes[n].holds || []));
  try {
    for (const o of Clock.overlaps(Clock.resolve(holds, solved)))
      error("holds", Clock.describe(o.b.anchor), `starts at ${o.b.at.toFixed(2)}, inside the hold at ${Clock.describe(o.a.anchor)} (${o.a.at.toFixed(2)} to ${(o.a.skip ? o.a.at + o.a.skip : o.a.at + o.a.rate * o.a.for).toFixed(2)})`);
  } catch (x) { error("holds", "-", x.message); }

  return { errors, warnings, solved };
}

// The part of a path law's path actually travelled (a law cut short by
// `until` stops partway).
function travelled(FloorPlan, law) {
  const end = law.at(1).distance, P = law.path;
  if (end >= P.length - EPS) return P;
  const pts = [P.points[0]];
  for (let i = 1; i < P.points.length && P.at[i] < end; i++) pts.push(P.points[i]);
  const p = FloorPlan.pointAt(P, end);
  pts.push([p.x, p.z]);
  return FloorPlan.path(pts);
}

const fmt = (p) => `${p[0].toFixed(2)}, ${p[1].toFixed(2)}`;
const fmtPath = (P) => P.points.map(fmt).join(" -> ");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, warnings } = check(load());
  for (const w of warnings) console.log(`warning ${w}`);
  for (const e of errors) console.log(`ERROR ${e}`);
  console.log(`check: ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
