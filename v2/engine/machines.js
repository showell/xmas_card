// State machines: each character's and prop's states, the moves allowed
// between them, and the guards on moves. A machine is data:
//
//   { name, states: [...], initial, moves: ["a -> b", "a <-> b", ["a -> b", guard]],
//     anyToAny?, by?: { actors: [...], law? } }
//
// `by` limits which events may change the machine at all (the front door
// moves only by its own swing events; the mood only by his own events).
// A guard is one of the allow-listed forms in GUARDS.
"use strict";

const Machines = (() => {
  // A guard's form, and what it asks of the event and the other machines.
  // `when` names another machine's state at the move's moment.
  const GUARDS = {
    when: (guard, ctx) => {
      const { machine, states } = parseChange(guard.when);
      if (states.length !== 1) throw new Error(`a guard names one state: "${guard.when}"`);
      return ctx.stateAt(machine, ctx.time) === states[0] ? null : `needs "${guard.when}", but ${machine} is ${ctx.stateAt(machine, ctx.time)}`;
    },
    rule: (guard, ctx) => {
      const rule = RULES[guard.rule];
      if (!rule) throw new Error(`unknown guard rule "${guard.rule}"; allowed: ${Object.keys(RULES).join(", ")}`);
      return rule(ctx) ? null : `needs ${guard.rule}`;
    },
  };
  // The rules a mood move may require (story-plan.md section 2). A setback
  // to him is an event that raises a problem he owns, or a failed attempt
  // at one (`attempts` it without solving it), and nothing else. A move "at
  // a setback" sits on a setback or on an event whose `of` chain reaches
  // one; `ctx.setback` says whether it does.
  const RULES = {
    "at a setback to him": (ctx) => ctx.setback === true,
    "a reply": (ctx) => ctx.event.answers != null,
    "a reply to another actor": (ctx) => ctx.event.answers != null && ctx.answeredActor !== ctx.event.actor,
    "scene 8": (ctx) => ctx.event.scene === 8,
  };

  // "tree: in the truck -> carried bagged" -> { machine, states }.
  function parseChange(text) {
    const i = text.indexOf(":");
    if (i < 0) throw new Error(`a change is "machine: a -> b", got "${text}"`);
    const machine = text.slice(0, i).trim(), states = text.slice(i + 1).split("->").map((s) => s.trim());
    if (!machine || states.some((s) => !s)) throw new Error(`a change is "machine: a -> b", got "${text}"`);
    return { machine, states };
  }

  // A machine as written -> its move table: from -> to -> guard (or true).
  function build(m) {
    for (const k of Object.keys(m)) if (!["name", "states", "initial", "moves", "anyToAny", "by", "final"].includes(k)) throw new Error(`machine ${m.name}: unknown field "${k}"`);
    if (!m.states.includes(m.initial)) throw new Error(`machine ${m.name}: initial "${m.initial}" isn't a state`);
    const table = new Map(m.states.map((s) => [s, new Map()]));
    const add = (a, b, guard) => {
      for (const s of [a, b]) if (!table.has(s)) throw new Error(`machine ${m.name}: "${s}" isn't a state`);
      table.get(a).set(b, guard || true);
    };
    if (m.anyToAny) for (const a of m.states) for (const b of m.states) if (a !== b) add(a, b);
    for (const entry of m.moves || []) {
      const [text, guard] = Array.isArray(entry) ? entry : [entry, null];
      if (guard) for (const k of Object.keys(guard)) if (!GUARDS[k]) throw new Error(`machine ${m.name}: unknown guard "${k}"`);
      const two = text.split("<->");
      if (two.length === 2) { add(two[0].trim(), two[1].trim(), guard); add(two[1].trim(), two[0].trim(), guard); continue; }
      const chain = text.split("->").map((s) => s.trim());
      for (let i = 1; i < chain.length; i++) add(chain[i - 1], chain[i], guard);
    }
    return { ...m, table };
  }

  // Whether `from -> to` is an allowed move of machine `m` for this event,
  // at the move's moment: null if so, else what's wrong. `ctx` gives
  // { event, time, stateAt(machine, time), answeredActor }.
  function check(m, from, to, ctx) {
    if (m.by && !m.by.actors.includes(ctx.event.actor)) return `${m.name} moves only by ${m.by.actors.join(" or ")}'s events, not ${ctx.event.actor}'s`;
    if (m.by && m.by.law && ctx.event.law !== m.by.law) return `${m.name} moves only by a ${m.by.law} event, not ${ctx.event.law}`;
    if (!m.table.has(from)) return `"${from}" isn't a state of ${m.name}`;
    if (!m.table.has(to)) return `"${to}" isn't a state of ${m.name}`;
    const guard = m.table.get(from).get(to);
    if (!guard) return `${m.name}: ${from} -> ${to} isn't an allowed move`;
    if (guard === true) return null;
    for (const k of Object.keys(guard)) {
      const wrong = GUARDS[k](guard, ctx);
      if (wrong) return `${m.name}: ${from} -> ${to} ${wrong}`;
    }
    return null;
  }

  return { parseChange, build, check, RULES };
})();
