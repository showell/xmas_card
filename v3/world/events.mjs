// Events, timed: the story is a list of events, and solveStory works out
// every event's story seconds and every machine's state at any moment.
//
//   { name, actor,
//     at: 0 | after: "E" | with: "E" | with: "E#mark",   exactly one anchor
//     plus?: "a beat",              a named pause (laws.mjs), never seconds
//     law?: "swing", args?: {...},  the motion (laws.mjs); "instant" if none
//     of?: "E",                     a consequence of event E (G8)
//     emits?: { sound?: "S", smell?: "S", at?: "start" | "end" | "#mark" },   at its end by default (G13)
//     facing?: "mark",              the actor turns to face a mark of the plan, from its start
//     gesture?: "G", face?: "F",    by name, for world(t); drawing them comes later
//     moves?: ["M: a -> b", { move: "M: a -> b", at: "start" | "end" | "#mark" }] }
//
// Only the first event says `at`, and it says 0: every other time follows
// from anchors and laws. `after: E` is E's end, `with: E` its start, and
// `with: "E#mark"` the moment E's law publishes that mark. A move takes
// effect at its event's end unless it says otherwise. `after` an instant
// event (no length) is refused: it would silently be `with`.
//
// Only a character is an event's actor (G8). A move physics carries on (the
// sproing after his snip; any prop move by static, gravity or spring, which
// is refused in the act itself) is a consequence event, `of` the causing event:
// the causing character is its actor, and it is anchored on its cause or on
// another event of the same act. An act is an event with all its
// consequences, and ties (`on`, `forcedBy`) are made within one act.
//
// Moves at the same moment are simultaneous: every guard but a tie reads
// the world as it stood just before that moment. Every error here is the
// director's: the story's events are the director's blocking.
//
// Walking (with a floor plan). A path law's args are `{ to: [marks] }`: the
// path runs from where the actor stands (the end of their last path, or
// their first place's mark) through those marks. A place move of an actor
// is made only by walking: in that actor's path event, timed at the path's
// crossing into the new place's room (or at its end, within one room). A
// path crosses no wall, and crosses an opening with a door only while the
// door is in one of its open states. A door moves only by a character's
// swing, made from one of the rooms its opening joins (G7). A prop the
// walker holds at a crossing has a width then, and fits the opening.
//
// Perception (G13, with a floor plan). An event may emit a sound or a smell,
// from its actor's room. `heard: S` holds for the acting character if a
// sound S reached their room (plan.reaches) at its moment, and the event
// making the guarded move starts at least a reaction beat after it (laws.mjs:
// anchor it `plus: "a reaction beat"`). `smelled: S` holds once a smell S
// that reaches the character's room has wafted there: the distance between
// the rooms' centres at the one drift speed (laws.mjs). A `when` or a
// quantifier never reads a machine whose owner stands in a room out of the
// acting character's sight (plan.inSight): only sound and smell cross.
//
//   solveStory(world, events, floorPlan?) -> the solved story: events, changes, stateAt
//   checkFinalStates(world, solved) -> throws unless every machine with a
//                                      final state ends in it (G3)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { BRANCH_HEIGHT_METRES, buildLaw, MOOD_TEMPO_FACTORS, PATH_LAWS, REACTION_BEAT_SECONDS, TEMPO_LAWS, waftSeconds, withTempo } from "./laws.mjs";
import { distance } from "./geometry.mjs";
import { simulateReactions } from "./reactions.mjs";
import { actorPose, restingPoint } from "./snapshot.mjs";
import { initialStates, moveKey, parseMoveRef, PERCEPTION_FORMS, PHYSICS_MEANS, propsHeldBy } from "./machines.mjs";

const ROLE = "director";
const EVENT_FIELDS = ["name", "actor", "at", "after", "with", "plus", "law", "args", "of", "emits", "facing", "gesture", "face", "moves"];
const EPSILON_SECONDS = 1e-9;
const MOVE_FIELDS = ["move", "at"];
const ANCHORS = ["at", "after", "with"];

// "E#mark" -> { event: "E", mark: "#mark" }; "E" -> { event: "E", mark: null }.
function parseAnchorRef(text) {
  const i = text.indexOf("#");
  return i < 0 ? { event: text, mark: null } : { event: text.slice(0, i), mark: text.slice(i) };
}

// The format: fields, names, actors, anchors, pauses and consequences.
function lint(world, events) {
  if (!Array.isArray(events) || events.length === 0) fail(ROLE, "the story is a non-empty list of events");
  const byName = new Map();
  events.forEach((e, i) => {
    if (e === null || typeof e !== "object") fail(ROLE, `event ${i + 1} is an object, got ${JSON.stringify(e)}`);
    if (typeof e.name !== "string" || !e.name.trim() || e.name.includes("#")) fail(ROLE, `event ${i + 1}: its name is non-empty text with no "#", got ${JSON.stringify(e.name)}`);
    if (byName.has(e.name)) fail(ROLE, `event "${e.name}" is named twice`);
    byName.set(e.name, e);
  });
  for (const [i, e] of events.entries()) {
    const label = `event "${e.name}"`;
    refuseUnknownFields(ROLE, label, e, EVENT_FIELDS);
    const actorKind = world.inventory.kindOf(e.actor);
    if (actorKind !== "actors") fail(ROLE, `${label}: its actor ${JSON.stringify(e.actor)} is ${actorKind ? `one of the ${actorKind}` : "not in the inventory"}; only a character is an event's actor`);
    const anchors = ANCHORS.filter((k) => k in e);
    if (anchors.length !== 1) fail(ROLE, `${label}: has ${anchors.length === 0 ? "no anchor" : `${anchors.length} anchors (${anchors.join(", ")})`}; it needs exactly one of at, after, with`);
    if ("at" in e) {
      if (i !== 0) fail(ROLE, `${label}: says "at"; only the first event does, and every other time follows from anchors and laws`);
      if (e.at !== 0) fail(ROLE, `${label}: the first event is at 0, got ${JSON.stringify(e.at)}`);
      if ("plus" in e) fail(ROLE, `${label}: the first event has no plus`);
    } else {
      const kind = anchors[0], text = e[kind];
      if (typeof text !== "string") fail(ROLE, `${label}: its "${kind}" names an event, got ${JSON.stringify(text)}`);
      const ref = parseAnchorRef(text);
      if (!byName.has(ref.event)) fail(ROLE, `${label}: its "${kind}" names "${ref.event}", which isn't an event`);
      if (ref.event === e.name) fail(ROLE, `${label}: is anchored on itself`);
      if (kind === "after" && ref.mark) fail(ROLE, `${label}: is after a mark ("${text}"); a mark is a moment, so write with`);
    }
    if ("plus" in e && typeof e.plus !== "string") fail(ROLE, `${label}: plus is a named pause, never written seconds, got ${JSON.stringify(e.plus)}`);
    if ("of" in e) {
      const cause = byName.get(e.of);
      if (!cause) fail(ROLE, `${label}: is "of" "${e.of}", which isn't an event`);
      if (cause === e) fail(ROLE, `${label}: is a consequence of itself`);
      if (cause.actor !== e.actor) fail(ROLE, `${label}: is a consequence of "${e.of}", so its actor is ${cause.actor}, the causing character, not ${e.actor}`);
    }
    if (e.moves !== undefined && !Array.isArray(e.moves)) fail(ROLE, `${label}: moves is a list`);
    for (const field of ["facing", "gesture", "face"]) {
      if (field in e && (typeof e[field] !== "string" || !e[field].trim())) fail(ROLE, `${label}: its ${field} is a name, non-empty text, got ${JSON.stringify(e[field])}`);
    }
    if ("emits" in e) {
      const emits = e.emits;
      if (emits === null || typeof emits !== "object" || Array.isArray(emits)) fail(ROLE, `${label}: emits is { sound?, smell?, at? }, got ${JSON.stringify(emits)}`);
      refuseUnknownFields(ROLE, `${label}, its emits`, emits, ["sound", "smell", "at"]);
      if (!("sound" in emits) && !("smell" in emits)) fail(ROLE, `${label}: emits a sound, a smell or both`);
      for (const kind of ["sound", "smell"]) {
        if (kind in emits && (typeof emits[kind] !== "string" || !emits[kind].trim() || emits[kind] !== emits[kind].trim())) fail(ROLE, `${label}: its ${kind} is a name, trimmed non-empty text, got ${JSON.stringify(emits[kind])}`);
      }
    }
  }
  return byName;
}

// The act an event belongs to: the event its `of` chain starts from.
function actOf(byName, e, seen = new Set()) {
  if (!("of" in e)) return e.name;
  if (seen.has(e.name)) fail(ROLE, `event "${e.name}" is in a consequence cycle: ${[...seen, e.name].join(" -> ")}`);
  seen.add(e.name);
  return actOf(byName, byName.get(e.of), seen);
}

// Whether `ancestor` is on the anchor chain of `e` (or is `e`): then `e`
// starts no earlier than `ancestor` does.
function anchoredOn(byName, e, ancestor) {
  for (let at = e; ; ) {
    if (at.name === ancestor) return true;
    if ("at" in at) return false;
    at = byName.get(parseAnchorRef(at.after ?? at.with).event);
  }
}

// Every event's start, end and marks, from its anchor and its law. An
// actor's own acting and walking laws go at the tempo of the actor's mood
// as it stood just before the event's start (characters.md, "Mood sets his
// tempo"; laws.mjs MOOD_TEMPO_FACTORS); a consequence is physics, at no
// one's tempo.
function solveTimes(world, byName, resolvedArgs) {
  const solved = new Map(), open = new Set();
  // The actor's mood just before `seconds`, for event `name`. Only events
  // not anchored on it can move the mood before it starts.
  const moodBefore = (tempoMachine, seconds, name, chain) => {
    const moodMoves = [];
    for (const other of byName.values()) {
      if (anchoredOn(byName, other, name)) continue;
      for (const entry of other.moves ?? []) {
        const written = typeof entry === "string" ? { move: entry } : entry;
        if (typeof written?.move !== "string") continue;
        const move = parseMoveRef(ROLE, `event "${other.name}"`, written.move);
        if (move.machine !== tempoMachine.name) continue;
        const t = solve(other.name, [...chain, `${name} (its tempo)`]);
        const when = written.at ?? "end";
        const at = when === "start" ? t.startSeconds : when === "end" ? t.endSeconds : t.startSeconds + (t.law.marks[when] ?? NaN);
        moodMoves.push({ seconds: at, to: move.to });
      }
    }
    let mood = tempoMachine.initial;
    for (const m of moodMoves.sort((a, b) => a.seconds - b.seconds)) if (m.seconds < seconds) mood = m.to;
    return mood;
  };
  const solve = (name, chain) => {
    if (solved.has(name)) return solved.get(name);
    if (open.has(name)) fail(ROLE, `event "${name}" is in an anchor cycle: ${[...chain, name].join(" -> ")}`);
    open.add(name);
    const e = byName.get(name), label = `event "${name}"`;
    let anchorSeconds = 0;
    if (!("at" in e)) {
      const kind = "after" in e ? "after" : "with", ref = parseAnchorRef(e[kind]);
      const other = solve(ref.event, [...chain, name]);
      if (kind === "after") {
        // After an instant is the instant itself: the two would be
        // simultaneous without saying so.
        if (other.law.lengthSeconds === 0) fail(ROLE, `${label}: is after "${ref.event}", whose law is instant (no length), so the two would be simultaneous; write with for simultaneous, or give "${ref.event}" a law with a length`);
        anchorSeconds = other.endSeconds;
      }
      else if (!ref.mark) anchorSeconds = other.startSeconds;
      else {
        if (!(ref.mark in other.law.marks)) fail(ROLE, `${label}: is with "${e[kind]}", but ${ref.event}'s law publishes ${Object.keys(other.law.marks).join(", ") || "no marks"}`);
        anchorSeconds = other.startSeconds + other.law.marks[ref.mark];
      }
    }
    let pauseSeconds = 0;
    if ("plus" in e) {
      try { pauseSeconds = buildLaw("pause", { pause: e.plus }).lengthSeconds; } catch (err) { fail(ROLE, `${label}: its plus: ${err.message}`); }
    }
    const startSeconds = anchorSeconds + pauseSeconds;
    const lawName = e.law ?? "instant";
    const tempoMachine = world.tempoMachineOf.get(e.actor);
    const mood = tempoMachine && TEMPO_LAWS.includes(lawName) && !("of" in e) ? moodBefore(tempoMachine, startSeconds, name, chain) : null;
    let law;
    try { law = withTempo(buildLaw(lawName, resolvedArgs.get(name) ?? e.args ?? {}), mood === null ? 1 : MOOD_TEMPO_FACTORS[mood]); } catch (err) { fail(ROLE, `${label}: ${err.message}`); }
    const out = { name, event: e, law, mood, startSeconds, endSeconds: startSeconds + law.lengthSeconds };
    open.delete(name);
    solved.set(name, out);
    return out;
  };
  for (const name of byName.keys()) solve(name, []);
  return solved;
}

// A consequence is anchored on its cause or another event of its act.
function checkConsequenceAnchors(byName, acts) {
  for (const e of byName.values()) {
    if (!("of" in e)) continue;
    const ref = parseAnchorRef(e.after ?? e.with);
    if (acts.get(ref.event) !== acts.get(e.name)) fail(ROLE, `event "${e.name}": is a consequence of "${e.of}", but it is anchored on "${ref.event}", outside that act`);
  }
}

// The paths: each path event's args resolved from its marks, from where
// its actor stands: the end of its last path, or where its last shy left it
// (`shyEnds`, from the shy simulation: solveStory solves again once it is
// known), or its first place's mark. Without a floor plan, nothing may walk
// or have a place.
function resolvePaths(world, plan, byName, shyEnds = new Map()) {
  const resolved = new Map();
  if (plan === null) {
    for (const m of world.machines.values()) for (const [from, outs] of m.table) for (const [to, { guards }] of outs) {
      const perceiving = guards.find((g) => PERCEPTION_FORMS.includes(g.form));
      if (perceiving) fail("set and props", `machine ${m.name}, move ${from} -> ${to} has a "${perceiving.form}" guard, so the story needs a floor plan (its rooms carry sound and smell)`);
    }
    for (const m of world.machines.values()) if (m.places !== null || m.openStates !== null) fail("set and props", `machine ${m.name} has ${m.places !== null ? "places" : "openStates"}, so the story needs a floor plan`);
    for (const e of byName.values()) if (PATH_LAWS.includes(e.law)) fail("set and props", `event "${e.name}" walks a path, so the story needs a floor plan`);
    for (const e of byName.values()) if (e.law === "tumble" || e.law === "shy") fail("set and props", `event "${e.name}" moves on the floor (law "${e.law}"), so the story needs a floor plan`);
    return resolved;
  }
  for (const e of byName.values()) {
    if ("facing" in e && !plan.marks.has(e.facing)) fail(ROLE, `event "${e.name}": faces "${e.facing}", which isn't a mark of the floor plan`);
    if ("facing" in e && !world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} faces a mark but has no place machine`);
  }
  // A tumble's args name marks and a branch: { from: mark, height: "high branches", toward: mark }.
  // It is physics, so it is a consequence in the causing character's act.
  for (const e of byName.values()) {
    if (e.law === "shy") {
      if (!world.groups.has(e.args?.awayFrom)) fail(ROLE, `event "${e.name}": shies away from ${JSON.stringify(e.args?.awayFrom)}, which isn't a group`);
      if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} shies but has no place machine`);
    }
    if (e.law !== "tumble") continue;
    const label = `event "${e.name}"`, args = e.args ?? {};
    if (!("of" in e)) fail(ROLE, `${label}: a tumble is physics, so it is a consequence ("of") of the act that starts it`);
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["from", "height", "toward"]);
    for (const k of ["from", "toward"]) if (!plan.marks.has(args[k])) fail(ROLE, `${label}: its tumble's ${k} names ${JSON.stringify(args[k])}, which isn't a mark of the floor plan`);
    if (!(args.height in BRANCH_HEIGHT_METRES)) fail(ROLE, `${label}: its tumble falls from a branch (${Object.keys(BRANCH_HEIGHT_METRES).join(", ")}), got ${JSON.stringify(args.height)}`);
    resolved.set(e.name, { from: plan.marks.get(args.from), heightMetres: BRANCH_HEIGHT_METRES[args.height], toward: plan.marks.get(args.toward) });
  }
  const standsAt = new Map();
  for (const [actor, m] of world.placeMachineOf) standsAt.set(actor, plan.marks.get(m.places.get(m.initial)));
  for (const e of byName.values()) {
    if (e.law === "shy" && shyEnds.has(e.name)) standsAt.set(e.actor, shyEnds.get(e.name));
    if (!PATH_LAWS.includes(e.law)) continue;
    const label = `event "${e.name}"`;
    if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `${label}: ${e.actor} walks a path but has no place machine`);
    const args = e.args ?? {};
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["to"]);
    if (!Array.isArray(args.to) || args.to.length === 0) fail(ROLE, `${label}: a path's args are { to: [marks] }`);
    const points = args.to.map((mark) => {
      if (!plan.marks.has(mark)) fail(ROLE, `${label}: its path names "${mark}", which isn't a mark of the floor plan`);
      return plan.marks.get(mark);
    });
    resolved.set(e.name, { path: [standsAt.get(e.actor), ...points] });
    standsAt.set(e.actor, points[points.length - 1]);
  }
  return resolved;
}

// A path event's crossings of openings, timed: { opening, seconds, into }.
function timedCrossings(plan, solvedEvent) {
  const { law, startSeconds } = solvedEvent;
  let room = plan.roomAt(law.path.points[0]);
  return plan.openingCrossings(law.path).map(({ opening, metres }) => {
    const into = opening.rooms.find((r) => r !== room);
    const out = { opening, seconds: startSeconds + (metres / law.path.lengthMetres) * law.lengthSeconds, from: room, into };
    room = into;
    return out;
  });
}

// Every move of every event, parsed and timed, in time order.
function timedMoves(world, plan, times, acts) {
  const moves = [];
  let order = 0;
  for (const solvedEvent of times.values()) {
    const { name, event, law, startSeconds, endSeconds } = solvedEvent;
    const label = `event "${name}"`;
    const isPath = PATH_LAWS.includes(event.law);
    const crossings = isPath ? timedCrossings(plan, solvedEvent) : [];
    let crossingsUsed = 0;
    for (const entry of event.moves ?? []) {
      const written = typeof entry === "string" ? { move: entry } : entry;
      if (written === null || typeof written !== "object") fail(ROLE, `${label}: a move is text or { move, at }, got ${JSON.stringify(entry)}`);
      refuseUnknownFields(ROLE, `${label}, a move`, written, MOVE_FIELDS);
      const move = parseMoveRef(ROLE, label, written.move);
      const machine = world.machines.get(move.machine);
      let when = written.at ?? "end";
      let seconds;
      if (machine?.places != null && machine.ownerKind === "actors" && machine.states.has(move.from) && machine.states.has(move.to)) {
        if (!isPath) fail(ROLE, `${label}: ${written.move} is a place move, made only by walking a path; nobody teleports`);
        if (written.at !== undefined) fail(ROLE, `${label}: ${written.move} is a place move, timed by its path; it names no "at"`);
        const fromRoom = plan.roomOfPlace(machine, move.from), toRoom = plan.roomOfPlace(machine, move.to);
        if (fromRoom !== toRoom) {
          const crossing = crossings[crossingsUsed++];
          if (!crossing || crossing.from !== fromRoom || crossing.into !== toRoom) fail(ROLE, `${label}: ${written.move} goes from the ${fromRoom} to the ${toRoom}, but its path's ${crossing ? `next crossing is from the ${crossing.from} into the ${crossing.into}` : "crossings are all used"}`);
          when = null;
          seconds = crossing.seconds;
        }
      }
      if (when === null) { /* timed by its crossing */ }
      else if (when === "start") seconds = startSeconds;
      else if (when === "end") seconds = endSeconds;
      else if (typeof when === "string" && when in law.marks) seconds = startSeconds + law.marks[when];
      else fail(ROLE, `${label}: ${written.move} is at ${JSON.stringify(when)}; a move is at "start", "end" or a mark of its law (${Object.keys(law.marks).join(", ") || "none"})`);
      if (!world.machines.has(move.machine)) fail(ROLE, `${label}: ${written.move} names "${move.machine}", which isn't a machine`);
      moves.push({ ...move, key: moveKey(move.machine, move.from, move.to), seconds, event, label, act: acts.get(name), order: order++ });
    }
    if (crossingsUsed < crossings.length) {
      const c = crossings[crossingsUsed];
      fail(ROLE, `${label}: its path crosses the ${c.opening.name} from the ${c.from} into the ${c.into}, but ${event.actor}'s place doesn't move with it`);
    }
  }
  return moves.sort((a, b) => a.seconds - b.seconds || a.order - b.order);
}

// Every sound and smell the events emit, timed: { kind, name, seconds, event }.
function timedEmissions(times) {
  const out = [];
  for (const { name, event, law, startSeconds, endSeconds } of times.values()) {
    if (!event.emits) continue;
    const at = event.emits.at ?? "end";
    let seconds;
    if (at === "start") seconds = startSeconds;
    else if (at === "end") seconds = endSeconds;
    else if (typeof at === "string" && at in law.marks) seconds = startSeconds + law.marks[at];
    else fail(ROLE, `event "${name}": emits at ${JSON.stringify(at)}; an emission is at "start", "end" or a mark of its law (${Object.keys(law.marks).join(", ") || "none"})`);
    for (const kind of ["sound", "smell"]) if (kind in event.emits) out.push({ kind, name: event.emits[kind], seconds, event });
  }
  return out.sort((a, b) => a.seconds - b.seconds);
}

function guardFails(guard, states, world) {
  if (guard.form === "when") {
    const state = states.get(guard.machine);
    return guard.states.includes(state) ? null : `needs ${guard.machine} in ${guard.states.join(" | ")}, but it is "${state}"`;
  }
  const members = world.groups.get(guard.group);
  const inSet = members.filter((m) => guard.states.includes(states.get(m)));
  const ok = guard.form === "all" ? inSet.length === members.length : guard.form === "none" ? inSet.length === 0 : inSet.length > 0;
  if (ok) return null;
  const outside = members.filter((m) => !inSet.includes(m));
  const detail = guard.form === "all" ? `${outside.join(", ")} ${outside.length === 1 ? "isn't" : "aren't"}` : guard.form === "none" ? `${inSet.join(", ")} ${inSet.length === 1 ? "is" : "are"}` : "none is";
  return `needs ${guard.form} of ${guard.group} in ${guard.states.join(" | ")}, but ${detail}`;
}

const isTie = (guard) => guard.form === "on" || guard.form === "forcedBy";

// The shies an actor's later path starts from, in the story's order.
function shiesBeforePaths(byName) {
  const lastShyOf = new Map(), out = new Set();
  for (const e of byName.values()) {
    if (e.law === "shy") lastShyOf.set(e.actor, e.name);
    else if (PATH_LAWS.includes(e.law)) {
      if (lastShyOf.has(e.actor)) out.add(lastShyOf.get(e.actor));
      lastShyOf.delete(e.actor);
    }
  }
  return out;
}

// A path after a shy starts where the shy simulation left its actor, which
// is known only once the story is solved: so solve, read those ends, and
// solve again from them until they stand still (one more pass, unless an
// anchor ties the shy to a later path).
const SHY_SETTLE_PASSES = 4;
export function solveStory(world, events, plan = null) {
  const byName = lint(world, events);
  const acts = new Map([...byName.values()].map((e) => [e.name, actOf(byName, e)]));
  const followed = shiesBeforePaths(byName);
  let shyEnds = new Map();
  for (let pass = 1; ; pass++) {
    const solved = solveOnce(world, plan, byName, acts, shyEnds);
    const ends = new Map([...solved.reactions].filter(([name]) => followed.has(name)).map(([name, table]) => [name, table.points[table.points.length - 1]]));
    const settled = [...ends].every(([name, p]) => shyEnds.get(name)?.every((v, i) => v === p[i]));
    if (settled) return solved;
    if (pass === SHY_SETTLE_PASSES) fail(ROLE, `the paths after ${[...ends.keys()].join(", ")} don't settle in ${SHY_SETTLE_PASSES} passes: each shy's end moves the path after it, and that path moves the shy; anchor the path after the shy`);
    shyEnds = ends;
  }
}

function solveOnce(world, plan, byName, acts, shyEnds) {
  const resolvedArgs = resolvePaths(world, plan, byName, shyEnds);
  const times = solveTimes(world, byName, resolvedArgs);
  checkConsequenceAnchors(byName, acts);
  const moves = timedMoves(world, plan, times, acts);
  const emissions = timedEmissions(times);

  // Replay the moves in time order, a moment at a time.
  let states = initialStates(world);
  const changes = new Map([...world.machines.keys()].map((m) => [m, []]));
  // A machine's state at `seconds` from the moves replayed so far: every
  // moment before the one being checked.
  const stateSoFar = (machine, seconds) => {
    let state = world.machines.get(machine).initial;
    for (const c of changes.get(machine)) if (c.seconds <= seconds) state = c.to;
    return state;
  };
  const roomOfActor = (actor, seconds) => {
    const pm = world.placeMachineOf.get(actor);
    return pm ? plan.roomOfPlace(pm, stateSoFar(pm.name, seconds)) : null;
  };
  // The rooms an object stands in at `seconds` (a door, both of its
  // opening's), from `states`; a resting prop, where its tumble stopped.
  const roomsOf = (object, states, seconds) => {
    if (world.inventory.kindOf(object) === "actors") {
      const pm = world.placeMachineOf.get(object);
      return pm ? [plan.roomOfPlace(pm, states.get(pm.name))] : [];
    }
    const pm = world.propPlaceMachineOf.get(object);
    if (!pm) return [];
    if (pm.openStates !== null) { const hung = plan.doorPlace(pm); return hung.opening ? hung.opening.rooms : [hung.enclosure.room]; }
    const place = pm.places.get(states.get(pm.name));
    if (place.resting) {
      const rest = restingPoint(world, times, object, seconds);
      if (!rest) fail("set and props", `${object} is "${states.get(pm.name)}", resting where it stopped, but no tumble has carried it`);
      return [plan.roomAt(rest)];
    }
    if (place.inside !== undefined) return [plan.enclosures.get(place.inside).room];
    return typeof place === "string" ? [plan.roomAt(plan.marks.get(place))] : roomsOf(place.heldBy, states, seconds);
  };
  // A `when` or a quantifier reads only what the acting character could see.
  const outOfSight = (guard, m, states) => {
    if (plan === null) return null;
    const here = roomsOf(m.event.actor, states, m.seconds)[0];
    if (!here) return null;
    for (const name of guard.form === "when" ? [guard.machine] : world.groups.get(guard.group)) {
      const owner = world.machines.get(name).owner;
      if (owner === m.event.actor) continue;
      const there = roomsOf(owner, states, m.seconds);
      if (there.length > 0 && there.every((r) => !plan.inSight(here, r))) return `reads ${name}, but ${owner} is in the ${there.join(" or the ")}, out of sight of ${m.event.actor} in the ${here}; between rooms out of sight only sound and smell cross (heard, smelled)`;
    }
    return null;
  };
  const perceptionFails = (guard, m) => {
    const kind = guard.form === "heard" ? "sound" : "smell", actor = m.event.actor, S = `"${guard.name}"`;
    const emitted = emissions.filter((x) => x.kind === kind && x.name === guard.name && x.seconds <= m.seconds);
    if (kind === "sound") {
      const heard = emitted.filter((x) => { const from = roomOfActor(x.event.actor, x.seconds), to = roomOfActor(actor, x.seconds); return from && to && plan.reaches("sound", from, to); });
      if (heard.length === 0) return `needs heard ${S}, but ${actor} heard no ${S} before it${emitted.length > 0 ? ` (it was made in the ${roomOfActor(emitted[0].event.actor, emitted[0].seconds)}, out of ${actor}'s hearing)` : ""}`;
      const start = times.get(m.event.name).startSeconds, last = heard[heard.length - 1];
      if (!heard.some((x) => x.seconds + REACTION_BEAT_SECONDS <= start + EPSILON_SECONDS)) return `needs heard ${S}: its event starts ${(start - last.seconds).toFixed(3)} s after the sound at ${last.seconds.toFixed(3)} s, but ${actor} takes a reaction beat (${REACTION_BEAT_SECONDS} s) to switch gears before acting on a sound; anchor it plus "a reaction beat"`;
      return null;
    }
    const to = roomOfActor(actor, m.seconds);
    const reaching = emitted.map((x) => ({ ...x, from: roomOfActor(x.event.actor, x.seconds) })).filter((x) => x.from && to && plan.reaches("smell", x.from, to));
    if (reaching.length === 0) return `needs smelled ${S}, but no ${S} reaches ${actor} in the ${to}`;
    const waft = (x) => waftSeconds(distance(plan.centreOf(x.from), plan.centreOf(to)));
    if (!reaching.some((x) => x.seconds + waft(x) <= m.seconds + EPSILON_SECONDS)) {
      const last = reaching[reaching.length - 1];
      return `needs smelled ${S}: it comes ${(m.seconds - last.seconds).toFixed(3)} s after the smell at ${last.seconds.toFixed(3)} s, before it wafts from the ${last.from} to the ${to} (${waft(last).toFixed(3)} s at the drift speed)`;
    }
    return null;
  };
  const statesBefore = [];            // per move: the states just before its moment
  for (let i = 0; i < moves.length;) {
    let j = i;
    while (j < moves.length && moves[j].seconds === moves[i].seconds) j++;
    const moment = moves.slice(i, j), movedNow = new Set();
    for (const m of moment) {
      const machine = world.machines.get(m.machine);
      if (movedNow.has(m.machine)) fail(ROLE, `${m.label}: moves ${m.machine} at ${m.seconds.toFixed(3)} s, when another move of it happens too; a machine makes one move at a moment`);
      movedNow.add(m.machine);
      const current = states.get(m.machine);
      if (current !== m.from) fail(ROLE, `${m.label}: ${m.key}, but ${m.machine} is "${current}"`);
      const entry = machine.table.get(m.from)?.get(m.to);
      if (!entry) fail(ROLE, `${m.label}: ${m.key} isn't a move of ${m.machine}`);
      if (machine.ownerKind === "actors") {
        if (m.event.actor !== machine.owner) fail(ROLE, `${m.label}: ${m.key} is a move of ${machine.owner}'s own machine, made only by ${machine.owner}'s events, not ${m.event.actor}'s`);
      } else if (!entry.movers.includes(m.event.actor)) {
        fail(ROLE, `${m.label}: ${m.key} is moved only by ${entry.movers.join(" or ")}, not ${m.event.actor}`);
      }
      // Physics means only in consequences: a move physics carries on sits
      // in a consequence event of the causing character's act, never in the act.
      if (entry.means !== null && PHYSICS_MEANS.includes(entry.means.kind) && !("of" in m.event)) fail(ROLE, `${m.label}: ${m.key} is by ${entry.means.text}, physics, so it sits in a consequence event ("of") of ${m.event.actor}'s act, never in the act itself`);
      const unreached = plan === null ? null : reachFails(world, plan, machine, m, states);
      if (unreached) fail(ROLE, `${m.label}: ${m.key} ${unreached}`);
      for (const guard of entry.guards) {
        if (isTie(guard)) continue;
        if (PERCEPTION_FORMS.includes(guard.form)) {
          const unperceived = perceptionFails(guard, m);
          if (unperceived) fail(ROLE, `${m.label}: ${m.key} ${unperceived}`);
          continue;
        }
        const unseen = outOfSight(guard, m, states);
        if (unseen) fail(machine.role, `${m.label}: ${m.key}'s "${guard.form}" guard ${unseen}`);
        const wrong = guardFails(guard, states, world);
        if (wrong) fail(ROLE, `${m.label}: ${m.key} ${wrong}`);
      }
    }
    // Hands are finite (G11): the moves by hands at this moment need that
    // many free hands of their mover, not counting the props they move.
    const handsAsked = new Map();
    for (const m of moment) {
      const machine = world.machines.get(m.machine);
      if (machine.ownerKind === "actors") continue;
      const { means } = machine.table.get(m.from).get(m.to);
      if (means.kind !== "hands") continue;
      const ask = handsAsked.get(m.event.actor) ?? { need: 0, props: new Set(), keys: [], label: m.label };
      ask.need += means.hands; ask.props.add(machine.owner); ask.keys.push(m.key);
      handsAsked.set(m.event.actor, ask);
    }
    for (const [actor, ask] of handsAsked) {
      const holding = propsHeldBy(world, (name) => states.get(name), actor).filter((h) => !ask.props.has(h.prop));
      const free = world.inventory.meansOf(actor).hands - holding.reduce((n, h) => n + h.hands, 0);
      if (ask.need > free) fail(ROLE, `${ask.label}: ${ask.keys.join(" and ")} ${ask.keys.length === 1 ? "is" : "are"} by ${ask.need} hand${ask.need === 1 ? "" : "s"}, but ${actor} has ${free} free (${holding.map((h) => `${h.prop} in ${h.hands}`).join(", ") || "none held"})`);
    }
    for (let k = i; k < j; k++) statesBefore[k] = states;
    states = new Map(states);
    for (const m of moment) {
      states.set(m.machine, m.to);
      changes.get(m.machine).push({ seconds: m.seconds, from: m.from, to: m.to, event: m.event.name });
    }
    i = j;
  }

  // Ties, within an act (G5). `on` and `forcedBy`: the tied move is made in
  // the same act, and a forced move no earlier than its forcing move. `forcedBy`, the other way: every machine standing where a
  // forced move starts, at the forcing move's moment, makes it in that act,
  // at that moment or later.
  const movesOfAct = (act) => moves.filter((m) => m.act === act);
  moves.forEach((m, index) => {
    const entry = world.machines.get(m.machine).table.get(m.from).get(m.to);
    for (const guard of entry.guards.filter(isTie)) {
      const key = moveKey(guard.machine, guard.from, guard.to);
      const tied = movesOfAct(m.act).filter((o) => o.key === key);
      if (tied.length === 0) fail(ROLE, `${m.label}: ${m.key} ${guard.form === "on" ? "happens only on" : "is forced by"} ${key}, which its act doesn't make`);
      if (guard.form === "forcedBy" && !tied.some((o) => o.seconds <= m.seconds)) fail(ROLE, `${m.label}: ${m.key} is forced by ${key}, which comes later; a forced move comes at or after its forcing move`);
    }
    const forced = (world.movesForcedBy.get(m.key) ?? []).filter((t) => statesBefore[index].get(t.machine) === t.from);
    for (const machine of new Set(forced.map((t) => t.machine))) {
      const options = forced.filter((t) => t.machine === machine).map((t) => moveKey(t.machine, t.from, t.to));
      if (!movesOfAct(m.act).some((o) => options.includes(o.key) && o.seconds >= m.seconds)) fail(ROLE, `${m.label}: ${m.key} forces ${options.join(" or ")}, which its act doesn't make`);
    }
  });

  const endSeconds = Math.max(...[...times.values()].map((t) => t.endSeconds));
  // A machine's state at story second `seconds`: a move at that very moment
  // has happened.
  const stateAt = (machine, seconds) => {
    if (!world.machines.has(machine)) throw new Error(`stateAt: "${machine}" isn't a machine`);
    let state = world.machines.get(machine).initial;
    for (const c of changes.get(machine)) if (c.seconds <= seconds) state = c.to;
    return state;
  };
  if (plan !== null) checkWalking(world, plan, times, stateAt);
  // A tumble stays in its room: no ornament rolls through a wall.
  for (const t of times.values()) if (t.event.law === "tumble" && plan.roomAt(t.law.restPoint) !== plan.roomAt(t.law.at(0).point)) {
    fail(ROLE, `event "${t.name}": its ornament rolls to [${t.law.restPoint.map((v) => v.toFixed(2)).join(", ")}], out of the ${plan.roomAt(t.law.at(0).point)}; aim the swat at a mark nearer`);
  }
  const solved = { world, plan, events: times, changes, emissions, endSeconds, stateAt, finalStates: states };
  // The reactions that aren't closed form are simulated once, here, and stored.
  solved.reactions = plan === null ? new Map() : simulateReactions(solved, (actor, t, tables) => actorPose(solved, actor, t, tables));
  return Object.freeze(solved);
}

// Reach through solids: a move that takes a prop out of an enclosure, or
// puts it in, needs the enclosure's door in one of its open states just
// before the move's moment. She can't reach through the shut oven door.
function reachFails(world, plan, machine, m, states) {
  if (machine.places === null) return null;
  const from = machine.places.get(m.from), to = machine.places.get(m.to);
  const insideOf = (place) => (place !== null && typeof place === "object" ? place.inside ?? null : null);
  const a = insideOf(from), b = insideOf(to);
  if (a === b) return null;
  for (const fixture of [a, b]) {
    if (fixture === null) continue;
    const door = plan.enclosures.get(fixture).door, state = states.get(door.name);
    if (!door.openStates.has(state)) return `reaches into the ${fixture}, but ${door.name} is "${state}"; nobody reaches through a shut door`;
  }
  return null;
}

// Carried size through openings: every prop the walker holds at a crossing
// has a width in its state then (machines.mjs, `widths`), and it fits the
// opening's span. The opened tree is wider than the front door, so it jams.
function checkCarriedFits(world, label, actor, crossing, stateAt) {
  const { opening, seconds } = crossing;
  const openingMetres = opening.b - opening.a;
  for (const { prop } of propsHeldBy(world, (name) => stateAt(name, seconds), actor)) {
    const wm = world.widthMachineOf.get(prop);
    if (!wm) fail("set and props", `${label}: ${actor} carries ${prop} through the ${opening.name}, but ${prop} has no width; give one of its machines widths`);
    const state = stateAt(wm.name, seconds), metres = wm.widths.get(state);
    if (metres > openingMetres) fail(ROLE, `${label}: ${actor} carries ${prop} through the ${opening.name} at ${seconds.toFixed(3)} s, but ${prop} is ${metres} m wide (${wm.name}: ${state}) and the ${opening.name} is ${openingMetres} m wide; it jams`);
  }
}

// The floor plan's rules on the solved story: one path (or shy) at a time per actor,
// no wall crossed, carried props fit the openings they pass, doors open
// where crossed, and doors swung from beside them. (A path's rooms match its actor's place by construction: every
// crossing carries a place move, and every place move a crossing.)
function checkWalking(world, plan, times, stateAt) {
  const lastPathOf = new Map();
  for (const t of times.values()) {
    if (!PATH_LAWS.includes(t.event.law) && t.event.law !== "shy") continue;
    const last = lastPathOf.get(t.event.actor);
    if (last && t.startSeconds < last.endSeconds) fail(ROLE, `event "${t.name}": starts at ${t.startSeconds.toFixed(3)} s, before ${t.event.actor}'s ${last.event.law === "shy" ? "shy" : "path"} "${last.name}" ends at ${last.endSeconds.toFixed(3)} s; an actor walks one path at a time, in the story's order`);
    lastPathOf.set(t.event.actor, t);
  }
  for (const t of times.values()) {
    const { name, event, law, startSeconds } = t, label = `event "${name}"`;
    if (PATH_LAWS.includes(event.law)) {
      const walls = plan.wallsCrossed(law.path);
      if (walls.length > 0) fail(ROLE, `${label}: its path crosses the ${walls[0].room}'s wall at ${walls[0].x !== undefined ? `x ${walls[0].x}` : `z ${walls[0].z}`}`);
      for (const c of timedCrossings(plan, t)) {
        checkCarriedFits(world, label, event.actor, c, stateAt);
        if (c.opening.door === null) continue;
        const state = stateAt(c.opening.door.name, c.seconds);
        if (!c.opening.door.openStates.has(state)) fail(ROLE, `${label}: crosses the ${c.opening.name} at ${c.seconds.toFixed(3)} s, while ${c.opening.door.name} is "${state}"`);
      }
    }
    const doors = (event.moves ?? []).map((m) => parseMoveRef(ROLE, label, typeof m === "string" ? m : m.move).machine).filter((m) => world.machines.get(m).openStates !== null);
    for (const door of doors) {
      if (event.law !== "swing") fail(ROLE, `${label}: moves the door ${door}, which moves only by a character's swing (law "swing")`);
      const hung = plan.doorPlace(world.machines.get(door));
      const beside = hung.opening ? { name: hung.opening.name, rooms: hung.opening.rooms } : { name: hung.enclosure.fixture, rooms: [hung.enclosure.room] };
      const placeMachine = world.placeMachineOf.get(event.actor);
      const room = placeMachine ? plan.roomOfPlace(placeMachine, stateAt(placeMachine.name, startSeconds)) : null;
      if (!beside.rooms.includes(room)) fail(ROLE, `${label}: ${event.actor} swings ${door} from ${room ? `the ${room}` : "nowhere on the plan"}, not from beside the ${beside.name} (the ${beside.rooms.join(" or the ")})`);
    }
  }
}

export function checkFinalStates(world, solved) {
  const wrong = [];
  for (const machine of world.machines.values()) {
    const end = solved.finalStates.get(machine.name);
    if (machine.final !== null && end !== machine.final) wrong.push(`${machine.name} ends "${end}", not its final "${machine.final}"`);
  }
  if (wrong.length > 0) fail(ROLE, `the story ends with ${wrong.length} machine${wrong.length === 1 ? "" : "s"} outside ${wrong.length === 1 ? "its" : "their"} final state: ${wrong.join("; ")}`);
}
