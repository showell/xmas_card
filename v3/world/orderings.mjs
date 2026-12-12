// The script supervisor's orderings on the shared story clock (G14, G15,
// G16). Across rooms out of sight no guard may say "before" (machines.md
// 5.1), so an order the story still needs is pacing, checked over the
// solved story instead of guarded:
//
//   orderings: [{ before: "G: a -> b" | ["M: a -> b", ...], after: "M: c -> d", why: "..." }]
//
// A name is a machine or a group (each of its members' a -> b). The
// `before` moves make a window, from the first of them to the last; no
// `after` move may fall inside it or at its last moment, and one must come
// after it. An `after` move before the window doesn't count (the robot
// crosses from the hall to the living room early in the card, and again
// on his walk back). So "the last high hang comes before the call" is
//
//   { before: "high ones: in his hand -> hung high", after: "wife doing: cooking -> calling him",
//     why: "he hangs the eleventh, and only then does the turkey call come (R5)" }
//
//   checkOrderings(solved, orderings) -> throws unless every ordering holds

import { fail, refuseUnknownFields } from "./errors.mjs";
import { moveKey, parseMoveRef } from "./machines.mjs";

const SUPERVISOR = "script supervisor";

// A move written for an ordering -> the machine moves it names.
function movesNamed(world, where, text) {
  const ref = parseMoveRef(SUPERVISOR, where, text);
  const members = world.machines.has(ref.machine) ? [ref.machine] : world.groups.get(ref.machine);
  if (!members) fail(SUPERVISOR, `${where}: "${ref.machine}" is neither a machine nor a group`);
  const keys = members.filter((m) => world.machines.get(m).table.get(ref.from)?.has(ref.to)).map((m) => moveKey(m, ref.from, ref.to));
  if (keys.length === 0) fail(SUPERVISOR, `${where}: ${text} is a move of no machine ${members.length === 1 ? "named so" : `in group "${ref.machine}"`}`);
  return keys;
}

// Every time the story makes one of `keys`: { seconds, event, key }, in time order.
function occurrences(solved, keys) {
  const out = [];
  for (const key of keys) {
    const { machine, from, to } = parseMoveRef(SUPERVISOR, "an ordering", key);
    for (const c of solved.changes.get(machine)) if (c.from === from && c.to === to) out.push({ seconds: c.seconds, event: c.event, key });
  }
  return out.sort((a, b) => a.seconds - b.seconds);
}

export function checkOrderings(solved, orderings) {
  const { world } = solved;
  if (!Array.isArray(orderings)) fail(SUPERVISOR, "orderings is a list");
  for (const [i, o] of orderings.entries()) {
    const where = `ordering ${i + 1}`;
    if (o === null || typeof o !== "object") fail(SUPERVISOR, `${where} is { before, after, why }`);
    refuseUnknownFields(SUPERVISOR, where, o, ["before", "after", "why"]);
    if (typeof o.why !== "string" || !o.why.trim()) fail(SUPERVISOR, `${where}: says why, citing the story`);
    const beforeTexts = Array.isArray(o.before) ? o.before : [o.before];
    if (beforeTexts.length === 0) fail(SUPERVISOR, `${where}: before names at least one move`);
    const before = occurrences(solved, beforeTexts.flatMap((t) => movesNamed(world, `${where}, its before`, t)));
    const after = occurrences(solved, movesNamed(world, `${where}, its after`, o.after));
    const said = `${beforeTexts.join(" and ")} before ${o.after} (${o.why})`;
    if (before.length === 0) fail("director", `${where}: the story never makes ${beforeTexts.join(" or ")}, so it can't hold ${said}`);
    const first = before[0], last = before[before.length - 1];
    const inside = after.find((a) => a.seconds >= first.seconds && a.seconds <= last.seconds);
    if (inside) fail("director", `${where}: ${inside.key} at ${inside.seconds.toFixed(3)} s ("${inside.event}") comes no later than ${last.key} at ${last.seconds.toFixed(3)} s ("${last.event}"); the story holds ${said}`);
    if (!after.some((a) => a.seconds > last.seconds)) fail("director", `${where}: ${o.after} never comes after ${last.key} at ${last.seconds.toFixed(3)} s ("${last.event}"); the story holds ${said}`);
  }
}
