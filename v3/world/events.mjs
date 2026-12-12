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
// the world as it stood just before that moment. A moment is named by its
// anchor chain (momentOf), never found by comparing floats. Every error here is the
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
// The dog's good deed (characters.md, the dog 5; queries.mjs). His shy lasts
// until the last ornament of its group comes to rest. A `fetch` event,
// `args: { among: group, furthestFrom: mark }`, walks him from where the shy
// left him to the member of the group resting furthest from the mark, and
// back to the mark; a `set down` event sets it down there, where he stands;
// a `lie down` event, `args: { near: mark }`, walks him to
// the nearest spot where he lies on no prop (the audit checks it against
// every prop). A fetch or set-down event names no ornament: its moves name
// the group, and stand for the member the query chose; a move into or out of
// a mouth is made only by those two events, so the query can't be bypassed.
// A mouth holds one prop at a time, and an actor's `propMovesAtMost`
// (inventory.mjs) is checked over the whole story.
//
// Every story is solved on a floor plan: there is no physics-free world.
// solveStory ends by running the physics audit (audit.mjs) and refuses a
// story that fails it.
//
//   solveStory(world, events, floorPlan) -> the solved story: events, changes, stateAt, choices
//   checkFinalStates(world, solved) -> throws unless every machine with a
//                                      final state ends in it (G3)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { buildLaw, MARK_PATH_LAWS, MOOD_TEMPO_FACTORS, PATH_LAWS, REACTION_BEAT_SECONDS, TEMPO_LAWS, waftSeconds, withTempo } from "./laws.mjs";
import { distance } from "./geometry.mjs";
import { furthestResting, lyingSpot } from "./queries.mjs";
import { simulateReactions } from "./reactions.mjs";
import { checkAudit } from "./audit.mjs";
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

// The dog stops retreating when the last ornament of his shy's group comes
// to rest (characters.md, the dog 5): the latest end of the group's tumbles.
function shyUntil(world, byName, e, startSeconds, solveEvent) {
  const label = `event "${e.name}"`, group = e.args?.awayFrom;
  const members = world.groups.get(group) ?? [];
  let last = null;
  for (const other of byName.values()) {
    if (other.law !== "tumble") continue;
    const moved = (other.moves ?? []).some((entry) => { const w = typeof entry === "string" ? entry : entry?.move; return typeof w === "string" && members.includes(parseMoveRef(ROLE, `event "${other.name}"`, w).machine); });
    if (moved) last = Math.max(last ?? -Infinity, solveEvent(other.name).endSeconds);
  }
  if (last === null) fail(ROLE, `${label}: shies from "${group}" until the last of it comes to rest, but none of it tumbles`);
  if (!(last > startSeconds)) fail(ROLE, `${label}: starts at ${startSeconds.toFixed(3)} s, when the last of "${group}" has already come to rest (${last.toFixed(3)} s); he shies only while they move`);
  return last;
}

// The moves of event `e` on `chosen`: those naming it, or a group holding it.
function movesOnChoice(world, e, chosen) {
  return (e.moves ?? []).map((entry) => (typeof entry === "string" ? { move: entry } : entry)).filter((w) => typeof w?.move === "string")
    .map((w) => parseMoveRef(ROLE, `event "${e.name}"`, w.move)).filter((mv) => mv.machine === chosen || world.groups.get(mv.machine)?.includes(chosen));
}

// The events with each query's choice put in: in a fetch or set-down event,
// a move that names a group stands for the member its query chose.
function withChoices(world, byName, choices) {
  if (choices.size === 0) return byName;
  const out = new Map();
  for (const [name, e] of byName) {
    const chosen = choices.get(name);
    if (!chosen) { out.set(name, e); continue; }
    const moves = (e.moves ?? []).map((entry) => {
      const written = typeof entry === "string" ? { move: entry } : entry;
      if (typeof written?.move !== "string") return entry;
      const mv = parseMoveRef(ROLE, `event "${name}"`, written.move);
      const members = world.groups.get(mv.machine);
      if (!members) fail(ROLE, `event "${name}": ${written.move} names ${mv.machine} outright, but a ${e.law} event's moves name the group and stand for the member its query chose`);
      if (!members.includes(chosen)) fail(ROLE, `event "${name}": ${written.move} names the group "${mv.machine}", but the query chose ${chosen}, which isn't in it`);
      return { ...written, move: moveKey(chosen, mv.from, mv.to) };
    });
    out.set(name, { ...e, moves });
  }
  return out;
}

// The fetch waits for the last rest (characters.md, the dog 5): it starts
// no earlier than the moment the last tumble of its group comes to rest,
// each rest point carrying its time (its tumble's end).
function checkFetchAfterRest(world, times) {
  for (const f of times.values()) {
    if (f.event.law !== "fetch") continue;
    const members = world.groups.get(f.event.args?.among) ?? [];
    const rests = [...times.values()].filter((t) => t.event.law === "tumble" && movesOnChoiceAny(world, t.event, members)).map((t) => ({ name: t.name, seconds: t.endSeconds }));
    const last = rests.sort((a, b) => a.seconds - b.seconds).pop();
    if (last && f.startSeconds < last.seconds) fail(ROLE, `event "${f.name}": fetches from "${f.event.args.among}" at ${f.startSeconds.toFixed(3)} s, but "${last.name}" comes to rest only at ${last.seconds.toFixed(3)} s; he fetches once the last has come to rest`);
  }
}
const movesOnChoiceAny = (world, e, members) => members.some((m) => movesOnChoice(world, e, m).length > 0);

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
// known), or its first place's mark. The dog's deed is resolved here too, in
// the story's order, from where the tumbles leave the ornaments (their rest
// points, time-free) and where he sets the fetched one down: `choices`, event
// name -> the machine its query chose. Without a floor plan, nothing may walk
// or have a place.
function resolvePaths(world, plan, byName, shyEnds = new Map()) {
  const resolved = new Map(), choices = new Map();
  for (const e of byName.values()) {
    if ("facing" in e && !plan.marks.has(e.facing)) fail(ROLE, `event "${e.name}": faces "${e.facing}", which isn't a mark of the floor plan`);
    if ("facing" in e && !world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} faces a mark but has no place machine`);
  }
  // A tumble's args name a mark it is knocked toward: { toward: mark }. It
  // is physics, so it is a consequence in the causing character's act. It
  // starts where its prop is: its one move leaves a state placed at a mark,
  // and that mark (with its height: the branch's) is where it falls from; the
  // move puts the prop at rest. The audit checks the law's path starts there.
  for (const e of byName.values()) {
    if (e.law === "shy") {
      refuseUnknownFields(ROLE, `event "${e.name}", its args`, e.args ?? {}, ["awayFrom"]);
      if (!world.groups.has(e.args?.awayFrom)) fail(ROLE, `event "${e.name}": shies away from ${JSON.stringify(e.args?.awayFrom)}, which isn't a group`);
      if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `event "${e.name}": ${e.actor} shies but has no place machine`);
    }
    if (e.law !== "tumble") continue;
    const label = `event "${e.name}"`, args = e.args ?? {};
    if (!("of" in e)) fail(ROLE, `${label}: a tumble is physics, so it is a consequence ("of") of the act that starts it`);
    if ("from" in args) fail(ROLE, `${label}: names a "from", but a tumble starts where its prop is: the mark of the state its move leaves`);
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["toward"]);
    if (!plan.marks.has(args.toward)) fail(ROLE, `${label}: its tumble's toward names ${JSON.stringify(args.toward)}, which isn't a mark of the floor plan`);
    const written = (e.moves ?? []).map((entry) => (typeof entry === "string" ? entry : entry?.move)).filter((w) => typeof w === "string");
    if (written.length !== 1) fail(ROLE, `${label}: a tumble carries one prop, by one move to rest, got ${written.length} moves`);
    const mv = parseMoveRef(ROLE, label, written[0]), pm = world.machines.get(mv.machine);
    const leaves = pm?.places?.get(mv.from), lands = pm?.places?.get(mv.to);
    if (!pm || pm.ownerKind !== "props" || world.propPlaceMachineOf.get(pm.owner) !== pm || typeof leaves !== "string" || lands?.resting !== true) {
      fail(ROLE, `${label}: ${written[0]} isn't a prop's place move from a mark to rest ({ resting: true }); a tumble carries a prop from where it is to where it stops`);
    }
    const from = plan.marks.get(leaves), toward = plan.marks.get(args.toward);
    resolved.set(e.name, { from: [from[0], from[1]], heightMetres: from[2] ?? 0, toward: [toward[0], toward[1]] });
  }
  // Where each tumbled machine comes to rest: its last tumble's rest point.
  const restOf = new Map();
  for (const e of byName.values()) {
    if (e.law !== "tumble") continue;
    let point;
    try { point = buildLaw("tumble", resolved.get(e.name)).restPoint; } catch (err) { fail(ROLE, `event "${e.name}": ${err.message}`); }
    for (const entry of e.moves ?? []) {
      const w = typeof entry === "string" ? entry : entry?.move;
      if (typeof w !== "string") continue;
      const machine = parseMoveRef(ROLE, `event "${e.name}"`, w).machine;
      if (world.machines.has(machine)) restOf.set(machine, point);
    }
  }
  const groupOf = (label, group, what) => { const members = world.groups.get(group); if (!members) fail(ROLE, `${label}: ${what} ${JSON.stringify(group)}, which isn't a group`); return members; };
  const markOf = (label, mark, what) => { if (!plan.marks.has(mark)) fail(ROLE, `${label}: ${what} ${JSON.stringify(mark)}, which isn't a mark of the floor plan`); return plan.marks.get(mark); };
  const radiusOf = (machine) => { const wm = world.widthMachineOf.get(world.machines.get(machine).owner); return wm ? Math.max(...wm.widths.values()) / 2 : 0; };
  const fetchedBy = new Map(), taken = new Set(), placedAt = new Map();
  const standsAt = new Map();
  for (const [actor, m] of world.placeMachineOf) standsAt.set(actor, plan.marks.get(m.places.get(m.initial)));
  for (const e of byName.values()) {
    if (e.law === "shy" && shyEnds.has(e.name)) standsAt.set(e.actor, shyEnds.get(e.name));
    if (!PATH_LAWS.includes(e.law) && e.law !== "set down") continue;
    const label = `event "${e.name}"`;
    if (!world.placeMachineOf.has(e.actor)) fail(ROLE, `${label}: ${e.actor} walks a path but has no place machine`);
    const args = e.args ?? {};
    if (e.law === "fetch") {
      // The knocked ornament resting furthest from the mark, once the last
      // has come to rest; a tie goes to the first in the group's order.
      refuseUnknownFields(ROLE, `${label}, its args`, args, ["among", "furthestFrom"]);
      const members = groupOf(label, args.among, "fetches from");
      const from = markOf(label, args.furthestFrom, "fetches furthest from");
      const chosen = furthestResting(members.filter((m) => restOf.has(m) && !taken.has(m)).map((m) => ({ machine: m, point: restOf.get(m) })), from);
      if (!chosen) fail(ROLE, `${label}: fetches from "${args.among}", but none of it rests on the floor to fetch`);
      taken.add(chosen.machine); fetchedBy.set(e.actor, chosen.machine); choices.set(e.name, chosen.machine);
      resolved.set(e.name, { path: [standsAt.get(e.actor), chosen.point, from] });
      standsAt.set(e.actor, from);
      continue;
    }
    if (e.law === "set down") {
      // He sets it down where he stands: its set-down state's mark is there.
      const chosen = fetchedBy.get(e.actor);
      if (!chosen) fail(ROLE, `${label}: ${e.actor} sets down what he fetched, but no fetch of his comes before it`);
      choices.set(e.name, chosen);
      const machine = world.machines.get(chosen), here = standsAt.get(e.actor);
      for (const mv of movesOnChoice(world, e, chosen)) {
        const place = machine.places?.get(mv.to);
        if (typeof place !== "string") continue;
        const at = plan.marks.get(place);
        if (distance(at, here) > 1e-9) fail(ROLE, `${label}: sets ${chosen} down at "${place}" [${at.join(", ")}], but ${e.actor} stands at [${here.map((v) => v.toFixed(2)).join(", ")}]; a prop set down from a mouth lands where he stands`);
        placedAt.set(chosen, at);
      }
      fetchedBy.delete(e.actor);
      continue;
    }
    if (e.law === "lie down") {
      // The nearest spot to the mark where he lies on nothing (queries.mjs):
      // clear of every prop a tumble or his mouth left on the floor, never
      // a list the story chooses. The audit checks the spot against every prop.
      refuseUnknownFields(ROLE, `${label}, its args`, args, ["near"]);
      const near = markOf(label, args.near, "lies down near");
      const roomName = plan.roomAt(near);
      const fixtures = [...plan.fixturePlaces].filter(([, box]) => box.room === roomName).map(([name, box]) => ({ name, box }));
      const ornaments = [...restOf.keys()].filter((m) => !taken.has(m) || placedAt.has(m)).map((m) => ({ machine: m, point: placedAt.get(m) ?? restOf.get(m), radius: radiusOf(m) }));
      const spot = lyingSpot({ near, room: plan.rooms.get(roomName), fixtures, ornaments });
      if (!spot) fail(ROLE, `${label}: finds no spot near "${args.near}" where ${e.actor} lies on no prop`);
      resolved.set(e.name, { path: [standsAt.get(e.actor), spot] });
      standsAt.set(e.actor, spot);
      continue;
    }
    if (!MARK_PATH_LAWS.includes(e.law)) continue;
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["to"]);
    if (!Array.isArray(args.to) || args.to.length === 0) fail(ROLE, `${label}: a path's args are { to: [marks] }`);
    const points = args.to.map((mark) => {
      if (!plan.marks.has(mark)) fail(ROLE, `${label}: its path names "${mark}", which isn't a mark of the floor plan`);
      return plan.marks.get(mark);
    });
    resolved.set(e.name, { path: [standsAt.get(e.actor), ...points] });
    standsAt.set(e.actor, points[points.length - 1]);
  }
  return { resolved, choices };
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

// Simultaneity is exact by construction, never by float equality: every
// moment a move can fall at is named by the anchor chain it comes from, and
// two moves are simultaneous only if their moments have the same name. An
// event's start is its anchor's moment (with: E is E's start, with: E#m is
// E's mark, after: E is E's end) unless a pause (`plus`) makes it a moment
// of its own; an end is its own moment unless its law has no length (then
// its start); a mark at a law's 0 or its length is its start or end. A
// crossing is a moment of its own. So float noise can never split moves
// the story anchors together. Two differently named moments that fall within
// EPSILON_SECONDS of each other (a coincidence of lengths: two chains of
// beats landing on one second) are one moment too, read conservatively:
// every guard at it reads the world as it stood before both.
function momentOf(times, name, at) {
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
// A copy of the caller's data, frozen through: nothing the caller changes
// after solving reaches the solved story or world(t).
function frozenCopy(value) {
  if (value === null || typeof value !== "object") return value;
  const copy = Array.isArray(value) ? value.map(frozenCopy) : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, frozenCopy(v)]));
  return Object.freeze(copy);
}
export function solveStory(world, events, plan) {
  if (plan === undefined || plan === null) fail("set and props", "a story is solved on a floor plan: every object has a place, and there is no physics-free world; build one with buildFloorPlan");
  const byName = lint(world, frozenCopy(events));
  const acts = new Map([...byName.values()].map((e) => [e.name, actOf(byName, e)]));
  const followed = shiesBeforePaths(byName);
  let shyEnds = new Map();
  for (let pass = 1; ; pass++) {
    const solved = solveOnce(world, plan, byName, acts, shyEnds);
    const ends = new Map([...solved.reactions].filter(([name]) => followed.has(name)).map(([name, table]) => [name, table.points[table.points.length - 1]]));
    const settled = [...ends].every(([name, p]) => shyEnds.get(name)?.every((v, i) => v === p[i]));
    if (settled) { checkAudit(solved); return solved; }
    // A shy's end moves only the paths after it, and those can't move the
    // shy (it reads only the tumbles), so the second pass always settles.
    if (pass === SHY_SETTLE_PASSES) throw new Error(`internal assertion: the paths after ${[...ends.keys()].join(", ")} didn't settle in ${SHY_SETTLE_PASSES} passes`);
    shyEnds = ends;
  }
}

function solveOnce(world, plan, writtenByName, acts, shyEnds) {
  const { resolved: resolvedArgs, choices } = resolvePaths(world, plan, writtenByName, shyEnds);
  const byName = withChoices(world, writtenByName, choices);
  const times = solveTimes(world, byName, resolvedArgs);
  checkConsequenceAnchors(byName, acts);
  checkFetchAfterRest(world, times);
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
    if (place.resting) return [plan.roomAt(restingPoint(world, times, object, seconds, states.get(pm.name)))];
    if (place.inside !== undefined) return [plan.enclosures.get(place.inside).room];
    return typeof place === "string" ? [plan.roomAt(plan.marks.get(place))] : roomsOf(place.heldBy ?? place.wornBy, states, seconds);
  };
  // A `when` or a quantifier reads only what the acting character could see.
  const outOfSight = (guard, m, states) => {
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
    while (j < moves.length && (moves[j].moment === moves[i].moment || moves[j].seconds - moves[i].seconds <= EPSILON_SECONDS)) j++;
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
      // A consequence carries only physics: its prop moves are by physics
      // means, and its actor's own machines move as his body's reactions
      // (thrown back by the sproing). A hand, foot, paw or mouth is an act.
      if (entry.means !== null && !PHYSICS_MEANS.includes(entry.means.kind) && "of" in m.event) fail(ROLE, `${m.label}: ${m.key} is by ${entry.means.text}, an act, but "${m.event.name}" is a consequence of "${m.event.of}", which carries only physics; make it an event of its own`);
      // The dog's mouth acts only through his deed's queries: a move into or
      // out of a mouth is made only by a fetch or a set-down event.
      if (entry.means?.kind === "mouth" && m.event.law !== "fetch" && m.event.law !== "set down") fail(ROLE, `${m.label}: ${m.key} is by mouth, so it is made only by a fetch or a set-down event, whose query chooses the prop; "${m.event.name}" is a ${m.event.law ?? "instant"} event`);
      const unreached = reachFails(world, plan, machine, m, states);
      if (unreached) fail(ROLE, `${m.label}: ${m.key} ${unreached}`);
      for (const guard of entry.guards) {
        if (isTie(guard)) continue;
        if (PERCEPTION_FORMS.includes(guard.form)) {
          const unperceived = perceptionFails(guard, m);
          if (unperceived) fail(ROLE, `${m.label}: ${m.key} ${unperceived}`);
          continue;
        }
        const unseen = outOfSight(guard, m, states);
        // The guard is the machine's, but who stands where when it is read is the blocking: the director's.
        if (unseen) fail(ROLE, `${m.label}: ${m.key}'s "${guard.form}" guard ${unseen}`);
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
      if (ask.need > free) fail(ROLE, `${ask.label}: ${ask.keys.join(" and ")} ${ask.keys.length === 1 ? "is" : "are"} by ${ask.need} hand${ask.need === 1 ? "" : "s"}, but ${actor} has ${free} free (${holding.filter((h) => !h.mouth).map((h) => `${h.prop} in ${h.hands}`).join(", ") || "none held"})`);
    }
    // A mouth holds one prop: a move into a mouth needs it empty.
    for (const m of moment) {
      const machine = world.machines.get(m.machine), place = machine.places?.get(m.to);
      if (place === null || typeof place !== "object" || place.mouth !== true) continue;
      const inMouth = propsHeldBy(world, (name) => states.get(name), place.heldBy).filter((h) => h.mouth && h.prop !== machine.owner);
      if (inMouth.length > 0) fail(ROLE, `${m.label}: ${m.key} takes ${machine.owner} into ${place.heldBy}'s mouth, but it already holds ${inMouth[0].prop}; a mouth holds one prop`);
    }
    for (let k = i; k < j; k++) { statesBefore[k] = states; moves[k].before = states; moves[k].momentIndex = i; }
    states = new Map(states);
    for (const m of moment) {
      states.set(m.machine, m.to);
      changes.get(m.machine).push({ seconds: m.seconds, from: m.from, to: m.to, event: m.event.name });
    }
    // What each actor holds after the moment is the audit's (e), at every sample.
    i = j;
  }

  // Ties (G5). `on`: the tied move is made in the same event (he carries
  // the tree in on his own crossing). `forcedBy`: in the same act, at the
  // same moment (a fall comes with the sproing that causes it, never before
  // or after); and the other way, every machine standing where a forced move
  // starts, at the forcing move's moment, makes it in that act, at that moment.
  const movesOfAct = (act) => moves.filter((m) => m.act === act);
  const when = (o) => `${o.seconds.toFixed(3)} s`;
  moves.forEach((m, index) => {
    const entry = world.machines.get(m.machine).table.get(m.from).get(m.to);
    for (const guard of entry.guards.filter(isTie)) {
      const key = moveKey(guard.machine, guard.from, guard.to);
      const tied = movesOfAct(m.act).filter((o) => o.key === key);
      if (tied.length === 0) fail(ROLE, `${m.label}: ${m.key} ${guard.form === "on" ? "happens only on" : "is forced by"} ${key}, which its act doesn't make`);
      if (guard.form === "on" && !tied.some((o) => o.event.name === m.event.name)) fail(ROLE, `${m.label}: ${m.key} happens only on ${key}, which "${tied[0].event.name}" makes, not this event; an on-tied move is made in the same event as its tie`);
      if (guard.form === "forcedBy" && !tied.some((o) => o.momentIndex === m.momentIndex)) fail(ROLE, `${m.label}: ${m.key} at ${when(m)} is forced by ${key}, which its act makes at ${when(tied[0])}; a forced move comes at the same moment as its forcing move`);
    }
    const forced = (world.movesForcedBy.get(m.key) ?? []).filter((t) => statesBefore[index].get(t.machine) === t.from);
    for (const machine of new Set(forced.map((t) => t.machine))) {
      const options = forced.filter((t) => t.machine === machine).map((t) => moveKey(t.machine, t.from, t.to));
      if (!movesOfAct(m.act).some((o) => options.includes(o.key) && o.momentIndex === m.momentIndex)) fail(ROLE, `${m.label}: ${m.key} forces ${options.join(" or ")}, which its act doesn't make at that moment`);
    }
  });

  // An actor's cap on the prop moves it makes (inventory.mjs), over the
  // whole story, counting moves: the dog's fetch and set-down, two.
  for (const actor of world.inventory.actorsWithPropLimits) {
    const most = world.inventory.propMovesAtMost(actor);
    const made = moves.filter((m) => m.event.actor === actor && world.machines.get(m.machine).ownerKind === "props");
    if (made.length > most) fail(ROLE, `${actor} makes ${made.length} prop move${made.length === 1 ? "" : "s"} in the story (${made.map((m) => `${m.key} in "${m.event.name}"`).join("; ")}), but makes at most ${most}`);
  }

  const endSeconds = Math.max(...[...times.values()].map((t) => t.endSeconds));
  // A machine's state at story second `seconds`: a move at that very moment
  // has happened.
  const stateAt = (machine, seconds) => {
    if (!world.machines.has(machine)) throw new Error(`stateAt: "${machine}" isn't a machine`);
    let state = world.machines.get(machine).initial;
    for (const c of changes.get(machine)) if (c.seconds <= seconds) state = c.to;
    return state;
  };
  // The state just before a moment, as guards read it: a move at that very
  // moment hasn't happened yet.
  const stateBefore = (machine, seconds) => {
    let state = world.machines.get(machine).initial;
    for (const c of changes.get(machine)) if (c.seconds < seconds - EPSILON_SECONDS) state = c.to;
    return state;
  };
  checkWalking(world, plan, times, stateBefore);
  // A tumble stays in its room: no ornament rolls through a wall, and none
  // into a fixture (fixtures are solid).
  for (const t of times.values()) if (t.event.law === "tumble") {
    const start = t.law.at(0).point, rest = t.law.restPoint;
    const solids = plan.solidsEntered([start, rest]);
    if (solids.length > 0) fail(ROLE, `event "${t.name}": its ornament rolls to [${rest.map((v) => v.toFixed(2)).join(", ")}], into the ${solids[0]}; fixtures are solid, so aim the swat clear of it`);
    if (plan.roomAt(rest) !== plan.roomAt(start)) fail(ROLE, `event "${t.name}": its ornament rolls to [${rest.map((v) => v.toFixed(2)).join(", ")}], out of the ${plan.roomAt(start)}; aim the swat at a mark nearer`);
  }
  for (const m of moves) Object.freeze(m);
  const radiusOf = (prop) => { const wm = world.widthMachineOf.get(prop); return wm ? Math.max(...wm.widths.values()) / 2 : 0; };
  const solved = { world, plan, events: times, changes, emissions, endSeconds, stateAt, stateBefore, finalStates: states, choices, moves: Object.freeze(moves), radiusOf,
    parseMove: (ev, entry) => parseMoveRef(ROLE, `event "${ev.name}"`, typeof entry === "string" ? entry : entry.move), actOf: (name) => acts.get(name) };
  // The reactions that aren't closed form are simulated once, here, and stored.
  solved.reactions = simulateReactions(solved, (actor, t, tables) => actorPose(solved, actor, t, tables));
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
function checkCarriedFits(world, label, actor, crossing, stateBefore) {
  const { opening, seconds } = crossing;
  const openingMetres = opening.b - opening.a;
  for (const { prop } of propsHeldBy(world, (name) => stateBefore(name, seconds), actor)) {
    const wm = world.widthMachineOf.get(prop);
    if (!wm) fail("set and props", `${label}: ${actor} carries ${prop} through the ${opening.name}, but ${prop} has no width; give one of its machines widths`);
    const state = stateBefore(wm.name, seconds), metres = wm.widths.get(state);
    if (metres > openingMetres) fail(ROLE, `${label}: ${actor} carries ${prop} through the ${opening.name} at ${seconds.toFixed(3)} s, but ${prop} is ${metres} m wide (${wm.name}: ${state}) and the ${opening.name} is ${openingMetres} m wide; it jams`);
  }
}

// The floor plan's rules on the solved story: one path (or shy) at a time per actor,
// no wall crossed, no fixture entered, carried props fit the openings they
// pass, doors open where crossed, and doors swung from beside them. Each
// reads the world as it stood just before its moment, like a guard
// (`stateBefore`): a door swung shut at the very moment of a crossing is
// already in his way. (A path's rooms match its actor's place by construction: every
// crossing carries a place move, and every place move a crossing.)
function checkWalking(world, plan, times, stateBefore) {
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
      const solids = plan.solidsEntered(law.path.points);
      if (solids.length > 0) fail(ROLE, `${label}: its path runs through the ${solids[0]}; fixtures are solid, so walk around it`);
      for (const c of timedCrossings(plan, t)) {
        checkCarriedFits(world, label, event.actor, c, stateBefore);
        if (c.opening.door === null) continue;
        const state = stateBefore(c.opening.door.name, c.seconds);
        if (!c.opening.door.openStates.has(state)) fail(ROLE, `${label}: crosses the ${c.opening.name} at ${c.seconds.toFixed(3)} s, while ${c.opening.door.name} is "${state}"`);
      }
    }
    const doors = (event.moves ?? []).map((m) => parseMoveRef(ROLE, label, typeof m === "string" ? m : m.move).machine).filter((m) => world.machines.get(m).openStates !== null);
    for (const door of doors) {
      if (event.law !== "swing") fail(ROLE, `${label}: moves the door ${door}, which moves only by a character's swing (law "swing")`);
      const hung = plan.doorPlace(world.machines.get(door));
      const beside = hung.opening ? { name: hung.opening.name, rooms: hung.opening.rooms } : { name: hung.enclosure.fixture, rooms: [hung.enclosure.room] };
      const placeMachine = world.placeMachineOf.get(event.actor);
      const room = placeMachine ? plan.roomOfPlace(placeMachine, stateBefore(placeMachine.name, startSeconds)) : null;
      if (!beside.rooms.includes(room)) fail(ROLE, `${label}: ${event.actor} swings ${door} from ${room ? `the ${room}` : "nowhere on the plan"}, not from beside the ${beside.name} (the ${beside.rooms.join(" or the ")})`);
    }
  }
}

export function checkFinalStates(world, solved) {
  const wrong = [];
  for (const machine of world.machines.values()) {
    const end = solved.finalStates.get(machine.name);
    if (machine.final !== null && !machine.final.includes(end)) wrong.push(`${machine.name} ends "${end}", not ${machine.final.length === 1 ? "its final" : "one of its finals"} "${machine.final.join(" | ")}"`);
  }
  if (wrong.length > 0) fail(ROLE, `the story ends with ${wrong.length} machine${wrong.length === 1 ? "" : "s"} outside ${wrong.length === 1 ? "its" : "their"} final state: ${wrong.join("; ")}`);
}
