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
// The jobs, one module each: lint.mjs (the format), timing.mjs (times,
// moments, moves timed), walking.mjs (paths, crossings, the plan's rules),
// perception.mjs (emissions, guards, sight, hearing and smell), deed.mjs
// (the dog's queries and the caps), tumbles.mjs (tumbles), reactions.mjs
// (the shy), physics.mjs (every physical predicate). This module solves:
// it replays the moves a moment at a time, checks each against its machine,
// movers, means, guards and ties, and runs the rest.
//
//   solveStory(world, events, floorPlan) -> the solved story: events, changes, stateAt, choices
//   checkFinalStates(world, solved) -> throws unless every machine with a
//                                      final state ends in it (G3)

import { fail } from "./errors.mjs";
import { frozenCopy, frozenMap } from "./frozen.mjs";
import { checkAudit } from "./audit.mjs";
import { checkFetchAfterRest, checkPropMoveCaps, withChoices } from "./deed.mjs";
import { actOf, checkConsequenceAnchors, lint } from "./lint.mjs";
import { initialStates, moveKey, PERCEPTION_FORMS, PHYSICS_MEANS } from "./machines.mjs";
import { guardFails, isTie, senses, timedEmissions } from "./perception.mjs";
import { capacityFails, reachThroughFails, solidsAt, usesAt } from "./physics.mjs";
import { shiesBeforePaths, simulateReactions } from "./reactions.mjs";
import { actorPose, floorPropsAt } from "./snapshot.mjs";
import { solveTimes, timedMoves } from "./timing.mjs";
import { checkTumbles, resolveTumbles } from "./tumbles.mjs";
import { checkPlaceMoves, checkWalking, resolvePaths } from "./walking.mjs";

const ROLE = "director";
const EPSILON_SECONDS = 1e-9;

// A path after a shy starts where the shy simulation left its actor, and
// the dog lies clear of every prop on the floor then: both are known only
// once the story is solved, so solve, read them, and solve again from them
// until they stand still.
const SHY_SETTLE_PASSES = 4;

export function solveStory(world, events, plan) {
  if (plan === undefined || plan === null) fail("set and props", "a story is solved on a floor plan: every object has a place, and there is no physics-free world; build one with buildFloorPlan");
  const byName = lint(world, frozenCopy(events));
  const acts = new Map([...byName.values()].map((e) => [e.name, actOf(byName, e)]));
  const followed = shiesBeforePaths(byName);
  let known = { shyEnds: new Map(), floorProps: new Map(), lieSolids: new Map() };
  for (let pass = 1; ; pass++) {
    const solved = solveOnce(world, plan, byName, acts, known);
    const shyEnds = new Map([...solved.reactions].filter(([name]) => followed.has(name)).map(([name, table]) => [name, table.points[table.points.length - 1]]));
    const lies = [...solved.events.values()].filter((ev) => ev.event.law === "lie down");
    const floorProps = new Map(lies.map((ev) => [ev.name, floorPropsAt(solved, ev.endSeconds)]));
    const lieSolids = new Map(lies.map((ev) => [ev.name, solidsAt(world, plan, (m) => solved.stateAt(m, ev.endSeconds))]));
    const settled = [...shyEnds].every(([name, p]) => known.shyEnds.get(name)?.every((v, i) => v === p[i]))
      && [...floorProps].every(([name, list]) => JSON.stringify(list) === JSON.stringify(known.floorProps.get(name)))
      && [...lieSolids].every(([name, solids]) => JSON.stringify(solids.boxes) === JSON.stringify(known.lieSolids.get(name)?.boxes));
    if (settled) { checkAudit(solved); return solved; }
    // A shy's end moves only the paths after it, and those can't move the
    // shy (it reads only the tumbles); the props on the floor don't move with
    // the spot he lies on. So the second pass always settles.
    if (pass === SHY_SETTLE_PASSES) throw new Error(`internal assertion: the paths after ${[...shyEnds.keys(), ...floorProps.keys()].join(", ")} didn't settle in ${SHY_SETTLE_PASSES} passes`);
    known = { shyEnds, floorProps, lieSolids };
  }
}

function solveOnce(world, plan, writtenByName, acts, known) {
  const tumbles = resolveTumbles(world, plan, writtenByName);
  const { resolved: resolvedArgs, choices } = resolvePaths(world, plan, writtenByName, tumbles.resolved, tumbles.restOf, known);
  const byName = withChoices(world, writtenByName, choices);
  const times = solveTimes(world, byName, resolvedArgs);
  checkConsequenceAnchors(byName, acts);
  checkFetchAfterRest(world, times);
  const moves = timedMoves(world, plan, times, acts);
  const emissions = timedEmissions(times);

  // Replay the moves in time order, a moment at a time.
  let states = initialStates(world);
  const changes = new Map([...world.machines.keys()].map((m) => [m, []]));
  const { outOfSight, perceptionFails } = senses({ world, plan, times, emissions, changes });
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
      const unreached = machine.places === null ? null : reachThroughFails(plan, machine.places.get(m.from), machine.places.get(m.to), (name) => states.get(name));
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
    // Hands and mouths are finite (G11; physics.mjs capacityFails): what
    // each mover holds just before, less what it moves now, plus what its
    // moves by hands and by mouth use at this moment.
    for (const [actor, ask] of usesAt(world, moment)) {
      const over = capacityFails(world, (name) => states.get(name), actor, ask.using);
      if (over) fail(ROLE, `${ask.label}: ${ask.keys.join(" and ")}: ${over}`);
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

  checkPropMoveCaps(world, moves);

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
  checkTumbles(world, plan, times, stateBefore);
  checkPlaceMoves(world, plan, times, moves);
  // Everything the solved story keeps is frozen: no caller's change reaches it.
  for (const m of moves) Object.freeze(m);
  for (const list of changes.values()) { for (const c of list) Object.freeze(c); Object.freeze(list); }
  for (const t of times.values()) Object.freeze(t);
  for (const x of emissions) Object.freeze(x);
  const solved = { world, plan, events: frozenMap(times), changes: frozenMap(changes), emissions: Object.freeze(emissions), endSeconds, stateAt, stateBefore, finalStates: frozenMap(states), choices: frozenMap(choices), moves: Object.freeze(moves),
    actOf: (name) => acts.get(name) };
  // The reactions that aren't closed form are simulated once, here, and stored.
  solved.reactions = frozenMap(simulateReactions(solved, (actor, t, tables) => actorPose(solved, actor, t, tables)));
  return Object.freeze(solved);
}

export function checkFinalStates(world, solved) {
  const wrong = [];
  for (const machine of world.machines.values()) {
    const end = solved.finalStates.get(machine.name);
    if (machine.final !== null && !machine.final.includes(end)) wrong.push(`${machine.name} ends "${end}", not ${machine.final.length === 1 ? "its final" : "one of its finals"} "${machine.final.join(" | ")}"`);
  }
  if (wrong.length > 0) fail(ROLE, `the story ends with ${wrong.length} machine${wrong.length === 1 ? "" : "s"} outside ${wrong.length === 1 ? "its" : "their"} final state: ${wrong.join("; ")}`);
}
