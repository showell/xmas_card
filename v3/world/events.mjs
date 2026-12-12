// Events, timed: the story is a list of events, and solveStory works out
// every event's story seconds and every machine's state at any moment.
//
//   { name, actor,
//     at: 0 | after: "E" | with: "E" | with: "E#mark",   exactly one anchor
//     plus?: "a beat",              a named pause (laws.mjs), never seconds
//     law?: "swing", args?: {...},  the motion (laws.mjs); "instant" if none
//     of?: "E",                     a consequence of event E (G8)
//     moves?: ["M: a -> b", { move: "M: a -> b", at: "start" | "end" | "#mark" }] }
//
// Only the first event says `at`, and it says 0: every other time follows
// from anchors and laws. `after: E` is E's end, `with: E` its start, and
// `with: "E#mark"` the moment E's law publishes that mark. A move takes
// effect at its event's end unless it says otherwise.
//
// Only a character is an event's actor (G8). A move physics carries on (the
// sproing after his snip) is a consequence event, `of` the causing event:
// the causing character is its actor, and it is anchored on its cause or on
// another event of the same act. An act is an event with all its
// consequences, and ties (`on`, `forcedBy`) are made within one act.
//
// Moves at the same moment are simultaneous: every guard but a tie reads
// the world as it stood just before that moment. Every error here is the
// director's: the story's events are the director's blocking.
//
//   solveStory(world, events) -> the solved story: events, changes, stateAt
//   checkFinalStates(world, solved) -> throws unless every machine with a
//                                      final state ends in it (G3)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { buildLaw } from "./laws.mjs";
import { initialStates, moveKey, parseMoveRef } from "./machines.mjs";

const ROLE = "director";
const EVENT_FIELDS = ["name", "actor", "at", "after", "with", "plus", "law", "args", "of", "moves"];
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

// Every event's start, end and marks, from its anchor and its law.
function solveTimes(byName) {
  const solved = new Map(), open = new Set();
  const solve = (name, chain) => {
    if (solved.has(name)) return solved.get(name);
    if (open.has(name)) fail(ROLE, `event "${name}" is in an anchor cycle: ${[...chain, name].join(" -> ")}`);
    open.add(name);
    const e = byName.get(name), label = `event "${name}"`;
    let law;
    try { law = buildLaw(e.law ?? "instant", e.args ?? {}); } catch (err) { fail(ROLE, `${label}: ${err.message}`); }
    let anchorSeconds = 0;
    if (!("at" in e)) {
      const kind = "after" in e ? "after" : "with", ref = parseAnchorRef(e[kind]);
      const other = solve(ref.event, [...chain, name]);
      if (kind === "after") anchorSeconds = other.endSeconds;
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
    const out = { name, event: e, law, startSeconds, endSeconds: startSeconds + law.lengthSeconds };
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

// Every move of every event, parsed and timed, in time order.
function timedMoves(world, times, acts) {
  const moves = [];
  let order = 0;
  for (const { name, event, law, startSeconds, endSeconds } of times.values()) {
    const label = `event "${name}"`;
    for (const entry of event.moves ?? []) {
      const written = typeof entry === "string" ? { move: entry } : entry;
      if (written === null || typeof written !== "object") fail(ROLE, `${label}: a move is text or { move, at }, got ${JSON.stringify(entry)}`);
      refuseUnknownFields(ROLE, `${label}, a move`, written, MOVE_FIELDS);
      const move = parseMoveRef(ROLE, label, written.move);
      const when = written.at ?? "end";
      let seconds;
      if (when === "start") seconds = startSeconds;
      else if (when === "end") seconds = endSeconds;
      else if (typeof when === "string" && when in law.marks) seconds = startSeconds + law.marks[when];
      else fail(ROLE, `${label}: ${written.move} is at ${JSON.stringify(when)}; a move is at "start", "end" or a mark of its law (${Object.keys(law.marks).join(", ") || "none"})`);
      if (!world.machines.has(move.machine)) fail(ROLE, `${label}: ${written.move} names "${move.machine}", which isn't a machine`);
      moves.push({ ...move, key: moveKey(move.machine, move.from, move.to), seconds, event, label, act: acts.get(name), order: order++ });
    }
  }
  return moves.sort((a, b) => a.seconds - b.seconds || a.order - b.order);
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

export function solveStory(world, events) {
  const byName = lint(world, events);
  const acts = new Map([...byName.values()].map((e) => [e.name, actOf(byName, e)]));
  const times = solveTimes(byName);
  checkConsequenceAnchors(byName, acts);
  const moves = timedMoves(world, times, acts);

  // Replay the moves in time order, a moment at a time.
  let states = initialStates(world);
  const changes = new Map([...world.machines.keys()].map((m) => [m, []]));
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
      for (const guard of entry.guards) {
        if (isTie(guard)) continue;
        const wrong = guardFails(guard, states, world);
        if (wrong) fail(ROLE, `${m.label}: ${m.key} ${wrong}`);
      }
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
  return Object.freeze({ events: times, changes, endSeconds, stateAt, finalStates: states });
}

export function checkFinalStates(world, solved) {
  const wrong = [];
  for (const machine of world.machines.values()) {
    const end = solved.finalStates.get(machine.name);
    if (machine.final !== null && end !== machine.final) wrong.push(`${machine.name} ends "${end}", not its final "${machine.final}"`);
  }
  if (wrong.length > 0) fail(ROLE, `the story ends with ${wrong.length} machine${wrong.length === 1 ? "" : "s"} outside ${wrong.length === 1 ? "its" : "their"} final state: ${wrong.join("; ")}`);
}
