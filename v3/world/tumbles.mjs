// Tumbles: a knocked ornament carried by the tumble law (laws.mjs), physics
// in the causing character's act. Which prop a tumble carries, and the
// tumbles of a group.
//
//   tumbleCarries(event) -> the machine a tumble event carries, or null
//   tumblesOf(solved, group) -> [{ machine, ev }]

import { parseMoveRef } from "./machines.mjs";

// The machine a tumble event carries, or null for any other event: the one
// home of "which prop does this tumble carry" (a tumble makes exactly one
// move, its prop's to rest: events.mjs). Read by the shy, the fetch, the
// rest points, world(t) and the audit.
export function tumbleCarries(event) {
  if (event.law !== "tumble") return null;
  const entry = (event.moves ?? [])[0];
  const text = typeof entry === "string" ? entry : entry?.move;
  return typeof text === "string" ? parseMoveRef("director", `event "${event.name}"`, text).machine : null;
}

// The tumble events that carry each machine of a group: [{ machine, ev }].
export function tumblesOf(solved, group) {
  const out = [];
  for (const ev of solved.events.values()) {
    const machine = tumbleCarries(ev.event);
    if (machine !== null && group.includes(machine)) out.push({ machine, ev });
  }
  return out;
}

