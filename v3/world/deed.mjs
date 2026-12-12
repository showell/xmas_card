// The dog's good deed, as queries (characters.md, the dog 5; queries.mjs),
// and the caps on what an actor moves. A fetch walks him to the member of a
// group resting furthest from a mark and back; a set-down sets it down where
// he stands; a lie-down walks him to the nearest clear spot. Their moves
// name the group and stand for the member the query chose. An actor's
// `propMovesAtMost` (inventory.mjs) is checked over the whole story.
//
//   resolveDeedStep(ctx, e, label, args) -> resolves a fetch, set-down or lie-down event, or false
//   withChoices(world, byName, choices) -> the events with each choice put in
//   checkFetchAfterRest(world, times)
//   checkPropMoveCaps(world, moves)

import { fail, refuseUnknownFields } from "./errors.mjs";
import { distance } from "./geometry.mjs";
import { moveKey, parseMoveRef } from "./machines.mjs";
import { radiusOf } from "./physics.mjs";
import { furthestResting, lyingSpot } from "./queries.mjs";
import { tumbleCarries } from "./tumbles.mjs";

const ROLE = "director";
// The moves of event `e` on `chosen`: those naming it, or a group holding it.
export function movesOnChoice(world, e, chosen) {
  return (e.moves ?? []).map((entry) => (typeof entry === "string" ? { move: entry } : entry)).filter((w) => typeof w?.move === "string")
    .map((w) => parseMoveRef(ROLE, `event "${e.name}"`, w.move)).filter((mv) => mv.machine === chosen || world.groups.get(mv.machine)?.includes(chosen));
}

// The events with each query's choice put in: in a fetch or set-down event,
// a move that names a group stands for the member its query chose.
export function withChoices(world, byName, choices) {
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
export function checkFetchAfterRest(world, times) {
  for (const f of times.values()) {
    if (f.event.law !== "fetch") continue;
    const members = world.groups.get(f.event.args?.among) ?? [];
    const rests = [...times.values()].filter((t) => members.includes(tumbleCarries(t.event))).map((t) => ({ name: t.name, seconds: t.endSeconds }));
    const last = rests.sort((a, b) => a.seconds - b.seconds).pop();
    if (last && f.startSeconds < last.seconds) fail(ROLE, `event "${f.name}": fetches from "${f.event.args.among}" at ${f.startSeconds.toFixed(3)} s, but "${last.name}" comes to rest only at ${last.seconds.toFixed(3)} s; he fetches once the last has come to rest`);
  }
}

// One step of the deed, in the story's order (walking.mjs resolvePaths):
// a fetch, a set-down or a lie-down event resolved against `ctx` ({ world,
// plan, restOf, standsAt, resolved, choices, taken, fetchedBy, placedAt });
// false for any other event.
export function resolveDeedStep(ctx, e, label, args) {
  const { world, plan, restOf, standsAt, resolved, choices, taken, fetchedBy, placedAt } = ctx;
  const groupOf = (group, what) => { const members = world.groups.get(group); if (!members) fail(ROLE, `${label}: ${what} ${JSON.stringify(group)}, which isn't a group`); return members; };
  const markOf = (mark, what) => { if (!plan.marks.has(mark)) fail(ROLE, `${label}: ${what} ${JSON.stringify(mark)}, which isn't a mark of the floor plan`); return plan.marks.get(mark); };
    if (e.law === "fetch") {
      // The knocked ornament resting furthest from the mark, once the last
      // has come to rest; a tie goes to the first in the group's order.
      refuseUnknownFields(ROLE, `${label}, its args`, args, ["among", "furthestFrom"]);
      const members = groupOf(args.among, "fetches from");
      const from = markOf(args.furthestFrom, "fetches furthest from");
      const chosen = furthestResting(members.filter((m) => restOf.has(m) && !taken.has(m)).map((m) => ({ machine: m, point: restOf.get(m) })), from);
      if (!chosen) fail(ROLE, `${label}: fetches from "${args.among}", but none of it rests on the floor to fetch`);
      taken.add(chosen.machine); fetchedBy.set(e.actor, chosen.machine); choices.set(e.name, chosen.machine);
      resolved.set(e.name, { path: [standsAt.get(e.actor), chosen.point, from] });
      standsAt.set(e.actor, from);
      return true;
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
      return true;
    }
    if (e.law === "lie down") {
      // The nearest spot to the mark where he lies on nothing (queries.mjs):
      // clear of every prop on the floor when he lies there, never a list the
      // story chooses. Solved once, the story gives that list
      // (`ctx.floorProps`, snapshot.mjs floorPropsAt, and `ctx.lieSolids`,
      // the solids then: the audit's own); before that, the props a tumble or
      // his mouth left on the floor, and the plan's solids.
      refuseUnknownFields(ROLE, `${label}, its args`, args, ["near"]);
      const near = markOf(args.near, "lies down near");
      const ornaments = ctx.floorProps.get(e.name) ?? [...restOf.keys()].filter((m) => !taken.has(m) || placedAt.has(m)).map((m) => ({ machine: m, point: placedAt.get(m) ?? restOf.get(m), radius: radiusOf(world, world.machines.get(m).owner) }));
      const spot = lyingSpot({ near, room: plan.rooms.get(plan.roomAt(near)), solids: ctx.lieSolids.get(e.name) ?? plan.solids, ornaments });
      if (!spot) fail(ROLE, `${label}: finds no spot near "${args.near}" where ${e.actor} lies on no prop`);
      resolved.set(e.name, { path: [standsAt.get(e.actor), spot] });
      standsAt.set(e.actor, spot);
      return true;
    }
  return false;
}

// An actor's cap on the prop moves it makes (inventory.mjs), over the
// whole story, counting moves: the dog's fetch and set-down, two.
export function checkPropMoveCaps(world, moves) {
  for (const actor of world.inventory.actorsWithPropLimits) {
    const most = world.inventory.propMovesAtMost(actor);
    const made = moves.filter((m) => m.event.actor === actor && world.machines.get(m.machine).ownerKind === "props");
    if (made.length > most) fail(ROLE, `${actor} makes ${made.length} prop move${made.length === 1 ? "" : "s"} in the story (${made.map((m) => `${m.key} in "${m.event.name}"`).join("; ")}), but makes at most ${most}`);
  }
}
