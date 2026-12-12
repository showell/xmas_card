// Perception and sight (G13): what events emit, the guards on the world as
// it stood, and what a character could see, hear or smell. A `when` or a
// quantifier never reads a machine whose owner stands out of sight; `heard`
// and `smelled` are the only links between rooms out of sight.
//
//   timedEmissions(times) -> [{ kind, name, seconds, event }]
//   guardFails(guard, states, world) -> why a state guard fails, or null
//   isTie(guard) -> whether it is an `on` or `forcedBy` tie
//   senses({ world, plan, times, emissions, changes }) -> { outOfSight, perceptionFails }

import { fail } from "./errors.mjs";
import { distance } from "./geometry.mjs";
import { REACTION_BEAT_SECONDS, waftSeconds } from "./laws.mjs";
import { restingPoint } from "./snapshot.mjs";

const ROLE = "director";
const EPSILON_SECONDS = 1e-9;
// Every sound and smell the events emit, timed: { kind, name, seconds, event }.
export function timedEmissions(times) {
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

export function guardFails(guard, states, world) {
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

export const isTie = (guard) => guard.form === "on" || guard.form === "forcedBy";

// What a character could see, hear and smell, read while the moves are
// replayed: `changes` holds the moves replayed so far (machine -> [{ seconds,
// to }]), so a state read here is the world as it stood.
export function senses({ world, plan, times, emissions, changes }) {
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
    return typeof place === "string" ? [plan.roomAt(plan.marks.get(place))] : roomsOf(place.heldBy ?? place.wornBy ?? place.on, states, seconds);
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
  return { outOfSight, perceptionFails };
}
