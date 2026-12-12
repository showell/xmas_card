// Events move machines. In this first slice an event is ordered, not yet
// timed (anchors and laws come next):
//
//   { name?, actor, moves: ["M: a -> b", ...] }
//
// Only a character is an event's actor (G8). An event's moves are one act,
// made together: every guard but `on` reads the world as it stood before
// the event, and `on` and `forcedBy` read the event's own moves (G5). Every error here is
// the director's: the story's events are the director's blocking.
//
//   applyEvent(world, statesBefore, event) -> statesAfter
//   replay(world, events)                  -> the states after the last event
//   checkFinalStates(world, states)        -> throws unless every machine with
//                                             a final state is in it (G3)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { initialStates, moveKey, parseMoveRef } from "./machines.mjs";

const ROLE = "director";
const EVENT_FIELDS = ["name", "actor", "moves"];

function holds(guard, statesBefore, world, eventMoveKeys) {
  switch (guard.form) {
    case "when": {
      const state = statesBefore.get(guard.machine);
      return guard.states.includes(state) ? null : `needs ${guard.machine} in ${guard.states.join(" | ")}, but it is "${state}"`;
    }
    case "all":
    case "none":
    case "any": {
      const members = world.groups.get(guard.group);
      const inSet = members.filter((m) => guard.states.includes(statesBefore.get(m)));
      const ok = guard.form === "all" ? inSet.length === members.length : guard.form === "none" ? inSet.length === 0 : inSet.length > 0;
      if (ok) return null;
      const outside = members.filter((m) => !inSet.includes(m));
      const detail = guard.form === "all" ? `${outside.join(", ")} ${outside.length === 1 ? "isn't" : "aren't"}` : guard.form === "none" ? `${inSet.join(", ")} ${inSet.length === 1 ? "is" : "are"}` : "none is";
      return `needs ${guard.form} of ${guard.group} in ${guard.states.join(" | ")}, but ${detail}`;
    }
    case "on":
    case "forcedBy": {
      const key = moveKey(guard.machine, guard.from, guard.to);
      if (eventMoveKeys.has(key)) return null;
      return guard.form === "on" ? `happens only on ${key}, which this event doesn't make` : `is forced by ${key}, which this event doesn't make`;
    }
  }
  throw new Error(`unreachable: guard form ${guard.form}`);
}

export function applyEvent(world, statesBefore, event) {
  const label = typeof event?.name === "string" ? `event "${event.name}"` : "an event";
  if (event === null || typeof event !== "object") fail(ROLE, `an event is { name?, actor, moves }, got ${JSON.stringify(event)}`);
  refuseUnknownFields(ROLE, label, event, EVENT_FIELDS);
  const actorKind = world.inventory.kindOf(event.actor);
  if (actorKind !== "actors") fail(ROLE, `${label}: its actor ${JSON.stringify(event.actor)} is ${actorKind ? `one of the ${actorKind}` : "not in the inventory"}; only a character is an event's actor`);
  if (!Array.isArray(event.moves) || event.moves.length === 0) fail(ROLE, `${label}: moves is a non-empty list`);

  const moves = event.moves.map((text) => parseMoveRef(ROLE, label, text));
  const eventMoveKeys = new Set();
  const movedMachines = new Set();
  for (const move of moves) {
    const key = moveKey(move.machine, move.from, move.to);
    const machine = world.machines.get(move.machine);
    if (!machine) fail(ROLE, `${label}: ${key} names "${move.machine}", which isn't a machine`);
    if (movedMachines.has(move.machine)) fail(ROLE, `${label}: moves ${move.machine} twice; a machine makes one move per event`);
    movedMachines.add(move.machine);
    eventMoveKeys.add(key);
    const current = statesBefore.get(move.machine);
    if (current !== move.from) fail(ROLE, `${label}: ${key}, but ${move.machine} is "${current}"`);
    const entry = machine.table.get(move.from)?.get(move.to);
    if (!entry) fail(ROLE, `${label}: ${key} isn't a move of ${move.machine}`);
    if (machine.ownerKind === "actors") {
      if (event.actor !== machine.owner) fail(ROLE, `${label}: ${key} is a move of ${machine.owner}'s own machine, made only by ${machine.owner}'s events, not ${event.actor}'s`);
    } else if (!entry.movers.includes(event.actor)) {
      fail(ROLE, `${label}: ${key} is moved only by ${entry.movers.join(" or ")}, not ${event.actor}`);
    }
  }

  for (const move of moves) {
    const key = moveKey(move.machine, move.from, move.to);
    const { guards } = world.machines.get(move.machine).table.get(move.from).get(move.to);
    for (const guard of guards) {
      const wrong = holds(guard, statesBefore, world, eventMoveKeys);
      if (wrong) fail(ROLE, `${label}: ${key} ${wrong}`);
    }
    // `forcedBy`, the other way: a move this one forces can't be left out.
    // Every machine standing where a move forced by this one starts must
    // make one of those forced moves in the same event.
    const tied = (world.movesForcedBy.get(key) ?? []).filter((t) => statesBefore.get(t.machine) === t.from);
    const tiedMachines = [...new Set(tied.map((t) => t.machine))];
    for (const m of tiedMachines) {
      const options = tied.filter((t) => t.machine === m).map((t) => moveKey(t.machine, t.from, t.to));
      if (!options.some((o) => eventMoveKeys.has(o))) fail(ROLE, `${label}: ${key} forces ${options.join(" or ")}, which this event doesn't make`);
    }
  }

  const statesAfter = new Map(statesBefore);
  for (const move of moves) statesAfter.set(move.machine, move.to);
  return statesAfter;
}

export function replay(world, events) {
  let states = initialStates(world);
  for (const event of events) states = applyEvent(world, states, event);
  return states;
}

export function checkFinalStates(world, states) {
  const wrong = [];
  for (const machine of world.machines.values()) {
    if (machine.final !== null && states.get(machine.name) !== machine.final) wrong.push(`${machine.name} ends "${states.get(machine.name)}", not its final "${machine.final}"`);
  }
  if (wrong.length > 0) fail(ROLE, `the story ends with ${wrong.length} machine${wrong.length === 1 ? "" : "s"} outside ${wrong.length === 1 ? "its" : "their"} final state: ${wrong.join("; ")}`);
}
