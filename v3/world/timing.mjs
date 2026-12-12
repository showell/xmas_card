// Timing: every event's start, end and marks from its anchor and its law,
// at its actor's tempo; every moment named by its anchor chain; and every
// move of every event, parsed and timed, in time order.
//
//   solveTimes(world, byName, resolvedArgs) -> Map(name -> { name, event, law, mood, startSeconds, endSeconds })
//   momentOf(times, name, at) -> the moment's name
//   timedMoves(world, plan, times, acts) -> the moves, timed, in time order

import { fail, refuseUnknownFields } from "./errors.mjs";
import { buildLaw, MOOD_TEMPO_FACTORS, PATH_LAWS, TEMPO_LAWS, withTempo } from "./laws.mjs";
import { anchoredOn, parseAnchorRef } from "./lint.mjs";
import { moveKey, parseMoveRef } from "./machines.mjs";
import { shyUntil } from "./reactions.mjs";
import { timedCrossings } from "./walking.mjs";

const ROLE = "director";
const MOVE_FIELDS = ["move", "at"];
// Every event's start, end and marks, from its anchor and its law. An
// actor's own acting and walking laws go at the tempo of the actor's mood
// as it stood just before the event's start (characters.md, "Mood sets his
// tempo"; laws.mjs MOOD_TEMPO_FACTORS); a consequence is physics, at no
// one's tempo.
export function solveTimes(world, byName, resolvedArgs) {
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
    let args = resolvedArgs.get(name) ?? e.args ?? {};
    if (lawName === "shy") args = { ...args, untilSeconds: shyUntil(world, byName, e, startSeconds, (other) => solve(other, [...chain, name])) - startSeconds };
    let law;
    try { law = withTempo(buildLaw(lawName, args), mood === null ? 1 : MOOD_TEMPO_FACTORS[mood]); } catch (err) { fail(ROLE, `${label}: ${err.message}`); }
    const out = { name, event: e, law, mood, startSeconds, endSeconds: startSeconds + law.lengthSeconds };
    open.delete(name);
    solved.set(name, out);
    return out;
  };
  for (const name of byName.keys()) solve(name, []);
  return solved;
}

// Simultaneity is exact by construction, never by float equality: every
// moment a move can fall at is named by the anchor chain it comes from, and
// two moves are simultaneous only if their moments have the same name. An
// event's start is its anchor's moment (with: E is E's start, with: E#m is
// E's mark, after: E is E's end) unless a pause (`plus`) makes it a moment
// of its own; an end is its own moment unless its law has no length (then
// its start); a mark at a law's 0 or its length is its start or end. A
// crossing is a moment of its own. So float noise can never split moves
// the story anchors together. Two differently named moments that fall within
// EPSILON_SECONDS (events.mjs) of each other (a coincidence of lengths: two chains of
// beats landing on one second) are one moment too, read conservatively:
// every guard at it reads the world as it stood before both.
export function momentOf(times, name, at) {
  const t = times.get(name), e = t.event;
  if (at === "end") return t.law.lengthSeconds === 0 ? momentOf(times, name, "start") : `${name}:end`;
  if (at !== "start") {
    const offset = t.law.marks[at];
    if (offset === 0) return momentOf(times, name, "start");
    if (offset === t.law.lengthSeconds) return momentOf(times, name, "end");
    return `${name}${at}`;
  }
  if ("at" in e || "plus" in e) return `${name}:start`;
  if ("after" in e) return momentOf(times, e.after, "end");
  const ref = parseAnchorRef(e.with);
  return momentOf(times, ref.event, ref.mark ?? "start");
}

// Every move of every event, parsed and timed, in time order.
export function timedMoves(world, plan, times, acts) {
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
      const moment = when === null ? `${name}~crossing ${crossingsUsed}` : momentOf(times, name, when);
      if (when === null) { /* timed by its crossing */ }
      else if (when === "start") seconds = startSeconds;
      else if (when === "end") seconds = endSeconds;
      else if (typeof when === "string" && when in law.marks) seconds = startSeconds + law.marks[when];
      else fail(ROLE, `${label}: ${written.move} is at ${JSON.stringify(when)}; a move is at "start", "end" or a mark of its law (${Object.keys(law.marks).join(", ") || "none"})`);
      if (!world.machines.has(move.machine)) fail(ROLE, `${label}: ${written.move} names "${move.machine}", which isn't a machine`);
      moves.push({ ...move, key: moveKey(move.machine, move.from, move.to), seconds, moment, event, label, act: acts.get(name), order: order++ });
    }
    if (crossingsUsed < crossings.length) {
      const c = crossings[crossingsUsed];
      fail(ROLE, `${label}: its path crosses the ${c.opening.name} from the ${c.from} into the ${c.into}, but ${event.actor}'s place doesn't move with it`);
    }
  }
  // A named moment's moves have one and the same seconds (each is computed
  // from the same anchor), so they sort together.
  return moves.sort((a, b) => a.seconds - b.seconds || (a.moment === b.moment ? 0 : a.moment < b.moment ? -1 : 1) || a.order - b.order);
}

