// The story's format: fields, names, actors, anchors, pauses and
// consequences, and the anchor chains read from it (events.mjs, "Events,
// timed"). Every error here is the director's: the events are his blocking.
//
//   lint(world, events) -> Map(name -> event)
//   actOf(byName, e) -> the act an event belongs to
//   anchoredOn(byName, e, ancestor) -> whether e's anchor chain passes ancestor
//   checkConsequenceAnchors(byName, acts) -> a consequence is anchored inside its act

import { fail, refuseUnknownFields } from "./errors.mjs";

const ROLE = "director";
const EVENT_FIELDS = ["name", "actor", "at", "after", "with", "plus", "law", "args", "of", "emits", "facing", "gesture", "face", "moves"];
const ANCHORS = ["at", "after", "with"];

// "E#mark" -> { event: "E", mark: "#mark" }; "E" -> { event: "E", mark: null }.
export function parseAnchorRef(text) {
  const i = text.indexOf("#");
  return i < 0 ? { event: text, mark: null } : { event: text.slice(0, i), mark: text.slice(i) };
}

// The format: fields, names, actors, anchors, pauses and consequences.
export function lint(world, events) {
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
export function actOf(byName, e, seen = new Set()) {
  if (!("of" in e)) return e.name;
  if (seen.has(e.name)) fail(ROLE, `event "${e.name}" is in a consequence cycle: ${[...seen, e.name].join(" -> ")}`);
  seen.add(e.name);
  return actOf(byName, byName.get(e.of), seen);
}

// Whether `ancestor` is on the anchor chain of `e` (or is `e`): then `e`
// starts no earlier than `ancestor` does.
export function anchoredOn(byName, e, ancestor) {
  for (let at = e; ; ) {
    if (at.name === ancestor) return true;
    if ("at" in at) return false;
    at = byName.get(parseAnchorRef(at.after ?? at.with).event);
  }
}

// A consequence is anchored on its cause or another event of its act.
export function checkConsequenceAnchors(byName, acts) {
  for (const e of byName.values()) {
    if (!("of" in e)) continue;
    const ref = parseAnchorRef(e.after ?? e.with);
    if (acts.get(ref.event) !== acts.get(e.name)) fail(ROLE, `event "${e.name}": is a consequence of "${e.of}", but it is anchored on "${ref.event}", outside that act`);
  }
}
