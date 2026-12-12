// Events: the format the scene files are written in, its static checks
// (`lint`), and the time solver (`solve`), which works out every event's
// story seconds, the marks its law publishes, where each character stands,
// and every machine's state at any story second.
//
// An event (every field but the first five is optional):
//
//   { id: "1.16", name: "robot tugs the netting", actor: "robot",
//     after: "1.15",                // or with: "1.15", "1.16#pull2", "2.22@front door"; at: 0 for the first
//     plus: 0.3,                    // story seconds after the anchor, never negative; over 0.5 warns
//     law: "tug", args: { n: 3 },   // or length: 0.8 (a written length), fixed: true; solved, the built law is `motion`
//     path: ["tailgate"], from: "cab", // a path law's waypoints, and its start if the plan names one
//     parts: [ ... ],               // law: "seq": parts, each { law, args, path, length }
//     until: { with: "1.11" },      // a path or watch ends when 1.11 starts ({ after: id }: ends)
//     changes: ["netting: tight on the tree -> heap", { change: "...", at: "start" | "#pull2" }],
//     reason: "hasty: ...",         // a choice | answers: "1.10" (a reply) | of: "1.20" (a consequence)
//                                   // | because: "front door: open" (a consequence of a state held at its start)
//     story: true, seen, heard, offscreen, optional, orElse,
//     problem: "the knot", solves: "the knot",
//     attempts: "the knot",         // a try at a problem; one that doesn't solve it is a failure
//     does: "shoves",               // what the body does (poses.js keys on it); some checks allow-list it
//     acts: "front door",           // the door this event acts on (with a door act in `does`)
//     layer: "body",                // body | head | face | voice
//     line: "..." }
//
// A change's moves take effect, unless it says `at`: all but the last at
// the event's start, the last at its end ("standing -> crouched ->
// standing": crouched at the start, standing at the end).
"use strict";

const Events = (() => {
  const FIELDS = ["id", "name", "actor", "at", "after", "with", "plus", "law", "args", "length", "fixed", "path", "from", "parts", "until",
    "changes", "reason", "answers", "of", "because", "story", "seen", "heard", "offscreen", "optional", "orElse", "layer", "line", "problem", "solves", "attempts", "does", "acts", "scene",
    // Scenes 3 to 8: `whenCut: { "<group>": { field: value } }` replaces
    // fields when that optional group is cut (a change that differs);
    // `sounds: { "#pull2": "OW!" }` what the story hears at a mark ("start"
    // or "end" for a written length; lettered only if on Story.lettering);
    // `says`, the one spoken line; `glance: "<thing or mark>"`, a pet's
    // deliberate look away from the action (engine/gaze.js), at most 1 s;
    // `skip: "<what to cut>"`, a note to the shots lane that the event
    // holds setup walking it should cut around (a skip landing on a cut),
    // for scenes with no shots yet.
    "whenCut", "sounds", "says", "skip", "glance"];
  const PART_FIELDS = ["law", "args", "length", "path"];
  const LAYERS = ["body", "head", "face", "voice"];
  // A plus over this many story seconds is hand timing, and warns.
  const HAND_TIMING = 0.5;
  // An `of` or `answers` names an event in this event's own anchor chain
  // that ended no more than this many story seconds before it starts.
  const CAUSE_WINDOW = 3.0;
  // A path that `meets` a character stops this far (metres) from him: the
  // closest two actors may be (story-plan.md section 4).
  const CONTACT = 0.45;

  // "1.16#pull2" -> { id: "1.16", mark: "#pull2" }; "1.16" -> { id, mark: null }.
  function parseRef(ref) {
    const m = /^([^#@]+)([#@].+)?$/.exec(ref);
    if (!m) throw new Error(`bad reference "${ref}"`);
    return { id: m[1], mark: m[2] || null };
  }

  // The anchor an event declares: { kind: "at" | "after" | "with", ref, plus }.
  function anchorOf(e) {
    if ("at" in e) return { kind: "at", ref: null, plus: 0 };
    if ("after" in e) return { kind: "after", ref: e.after, plus: e.plus || 0 };
    return { kind: "with", ref: e.with, plus: e.plus || 0 };
  }

  // The kind an actor event declares: "choice", "reply" or "consequence".
  function kindOf(e) {
    return e.reason != null ? "choice" : e.answers != null ? "reply" : e.of != null || e.because != null ? "consequence" : null;
  }

  // All the scenes' events, in scene and file order, each with its scene.
  function gather(story) {
    const all = [];
    for (const n of Object.keys(story.scenes).map(Number).sort((a, b) => a - b))
      for (const e of story.scenes[n].events) all.push({ ...e, scene: n });
    return all;
  }

  // The static checks on the format and the anchors: unknown fields, ids,
  // actors, one anchor each, references that exist, a plus that isn't
  // negative, and cycles. Each error is { id, message }.
  function lint(events, story) {
    const errors = [], byId = new Map();
    const err = (id, message) => errors.push({ id, message });
    const actors = new Set([...Object.keys(story.characters), ...story.props]);
    events.forEach((e, i) => {
      if (!e.id) { err(`#${i}`, "has no id"); return; }
      if (byId.has(e.id)) err(e.id, "has the same id as an earlier event");
      byId.set(e.id, e);
      for (const k of Object.keys(e)) if (!FIELDS.includes(k)) err(e.id, `has an unknown field "${k}"`);
      if (!actors.has(e.actor)) err(e.id, `has an unknown actor "${e.actor}"`);
      if (e.layer != null && !LAYERS.includes(e.layer)) err(e.id, `has an unknown layer "${e.layer}"`);
      for (const p of e.parts || []) for (const k of Object.keys(p)) if (!PART_FIELDS.includes(k)) err(e.id, `has a part with an unknown field "${k}"`);
      if (e.skip != null && !(typeof e.skip === "string" && /\S/.test(e.skip))) err(e.id, `has skip ${JSON.stringify(e.skip)}: a skip note is words for the shots lane, saying what to cut`);
      if (e.from != null && !Laws.PATH_LAWS.includes(e.law)) err(e.id, `has from on a ${e.law || "written"} law; from goes only on a path law (${Laws.PATH_LAWS.join(", ")})`);
    });
    const refOk = (e, ref, what) => {
      if (typeof ref !== "string") { err(e.id, `${what} isn't a reference: ${JSON.stringify(ref)}`); return false; }
      const { id } = parseRef(ref);
      if (!byId.has(id)) { err(e.id, `${what} names an unknown event "${id}"`); return false; }
      if (id === e.id) { err(e.id, `${what} names itself`); return false; }
      return true;
    };
    events.forEach((e, i) => {
      if (!e.id) return;
      const declared = ["at", "after", "with"].filter((k) => k in e);
      if (declared.length !== 1) { err(e.id, declared.length ? `has ${declared.length} anchors (${declared.join(", ")}); it needs exactly one` : "has no anchor"); return; }
      if ("at" in e && (i !== 0 || e.at !== 0)) err(e.id, i !== 0 ? "has at: only the card's first event may" : "the first event's at must be 0");
      if ("after" in e && refOk(e, e.after, "after") && parseRef(e.after).mark) err(e.id, `is after a mark ("${e.after}"): a mark is an instant, so write with`);
      if ("with" in e) refOk(e, e.with, "with");
      if (e.plus != null && !(typeof e.plus === "number" && e.plus >= 0)) err(e.id, `has plus ${e.plus}: it must be a number of seconds, not negative`);
      if (e.until != null) {
        const ks = Object.keys(e.until);
        if (ks.length !== 1 || !["with", "after"].includes(ks[0])) err(e.id, `until is { with: id } or { after: id }, got ${JSON.stringify(e.until)}`);
        else refOk(e, e.until[ks[0]], "until");
      }
    });
    if (errors.length) return errors;
    // Cycles: an event depends on its anchor's event, and on the event its
    // `until` waits for (its end, and so its marks, wait for it).
    const deps = new Map(events.map((e) => {
      const d = [];
      const a = anchorOf(e);
      if (a.ref) d.push(parseRef(a.ref).id);
      return [e.id, d];
    }));
    for (const e of events) if (e.until) {
      const y = parseRef(Object.values(e.until)[0]).id;
      // Whatever waits on e (its end or its marks) waits on y too.
      for (const other of events) {
        const a = anchorOf(other);
        if (a.ref && parseRef(a.ref).id === e.id && (a.kind === "after" || parseRef(a.ref).mark)) deps.get(other.id).push(y);
      }
    }
    const state = new Map();
    const visit = (id, stack) => {
      if (state.get(id) === "done") return null;
      if (state.get(id) === "open") return stack.slice(stack.indexOf(id)).concat(id);
      state.set(id, "open");
      for (const d of deps.get(id)) { const c = visit(d, stack.concat(id)); if (c) return c; }
      state.set(id, "done");
      return null;
    };
    for (const e of events) {
      const cycle = visit(e.id, []);
      if (cycle) { err(cycle[0], `is in an anchor cycle: ${cycle.join(" -> ")}`); break; }
    }
    return errors;
  }

  // Drops the optional groups named in `cut`; an event anchored on a
  // dropped event takes its `orElse` anchor (an anchor object).
  // An event's `whenCut` for a cut group replaces its fields; a `whenCut`
  // naming a group no event declares optional fails.
  function applyCut(events, cut) {
    const groups = new Set(events.filter((e) => e.optional).map((e) => e.optional));
    for (const e of events) for (const g of Object.keys(e.whenCut || {})) if (!groups.has(g)) throw new Error(`${e.id}: whenCut names "${g}", which no event declares optional`);
    const dropped = new Set(events.filter((e) => e.optional && cut.includes(e.optional)).map((e) => e.id));
    return events.filter((e) => !dropped.has(e.id)).map((e0) => {
      let e = e0;
      for (const g of cut) if (e.whenCut && e.whenCut[g]) e = { ...e, ...e.whenCut[g] };
      const a = anchorOf(e);
      if (!a.ref || !dropped.has(parseRef(a.ref).id)) return e;
      if (!e.orElse) throw new Error(`${e.id}: its anchor ${a.ref} is cut and it has no orElse`);
      const out = { ...e };
      delete out.after; delete out.with; delete out.plus;
      return { ...out, ...e.orElse };
    });
  }

  // A machine's state at story second t, from the changes so far: the last
  // change at or before t (ties in the order they were made).
  function stateFrom(initial, changes, t) {
    let s = initial;
    for (const c of changes) if (c.time <= t) s = c.to;
    return s;
  }

  // The time solver. `story` is the Story global; `cut` lists optional
  // groups to drop. Throws, naming the event, on anything it can't solve.
  function solve(story, { cut = [] } = {}) {
    const events = applyCut(gather(story), cut);
    const lintErrors = lint(events, story);
    if (lintErrors.length) throw new Error(lintErrors.map((e) => `${e.id} ${e.message}`).join("\n"));

    const machines = new Map(story.machines.map((m) => [m.name, Machines.build(m)]));
    const doorMachines = new Set(FloorPlan.openings.map((o) => o.machine).filter(Boolean));
    // The computed places, one home each: a name already a mark, or
    // computed in two scenes, fails.
    const computed = {};
    for (const n of Object.keys(story.scenes)) for (const [name, w] of Object.entries(story.scenes[n].computed || {})) {
      if (name in FloorPlan.marks) throw new Error(`scene ${n} computes "${name}", which is already a mark`);
      if (name in computed) throw new Error(`scene ${n} computes "${name}", which another scene computes too`);
      computed[name] = w;
    }
    const byId = new Map(events.map((e) => [e.id, { ...e, start: null, end: null, marks: null }]));
    const solvedIn = [];                       // ids, in the order solved
    const pending = new Map();                 // id -> the until it waits for
    const changes = new Map([...machines.keys()].map((k) => [k, []]));
    const segments = new Map(Object.keys(story.characters).map((k) => [k, []]));
    let seq = 0;

    const fail = (id, msg) => { throw new Error(`${id} ${msg}`); };

    // The story second a reference names, or null if not known yet.
    function timeOf(ref, kind) {
      const { id, mark } = parseRef(ref), e = byId.get(id);
      if (mark) {
        if (!e.marks) return null;
        if (!(mark in e.marks)) fail(id, `publishes no mark ${mark} (it has: ${Object.keys(e.marks).join(", ") || "none"})`);
        return e.marks[mark];
      }
      return kind === "after" ? e.end : e.start;
    }

    // Every read the solve makes of the story so far (a machine's state or
    // a character's position, at a time, by an event), so the audit can
    // read each again from the finished story.
    const reads = [];

    // A machine's state at t while solving: it fails if an event still
    // waiting for its `until` changes the machine and started by t.
    function stateWhileSolving(machine, t, asker) {
      for (const [id] of pending) {
        const e = byId.get(id);
        if (e.start <= t && (e.changes || []).some((c) => Machines.parseChange(typeof c === "string" ? c : c.change).machine === machine))
          fail(asker, `needs ${machine} at ${t.toFixed(3)}, which isn't fixed yet (${id} is waiting for its until)`);
      }
      const value = stateFrom(machines.get(machine).initial, changes.get(machine), t);
      reads.push({ asker, kind: "state", of: machine, t, value });
      return value;
    }

    // Where a character stands at t while solving.
    function positionWhileSolving(actor, t, asker) {
      for (const [id] of pending) {
        const e = byId.get(id);
        if (e.mover === actor && e.motion.end != null && e.start <= t) fail(asker, `needs where ${actor} is at ${t.toFixed(3)}, which isn't fixed yet (${id} is waiting for its until)`);
      }
      const value = positionFrom(story, segments.get(actor), actor, t);
      reads.push({ asker, kind: "position", of: actor, t, value });
      return value;
    }

    // A waypoint: a mark's name (a computed one first), or { at: id } (where
    // that event's mover ended), or { at: id, point: "tip" } (a point its
    // law gives at its end).
    function place(w, asker) {
      if (typeof w === "string") {
        if (w in computed) return place(computed[w], asker);
        if (!(w in FloorPlan.marks)) fail(asker, `names an unknown mark "${w}"`);
        return FloorPlan.marks[w];
      }
      const e = byId.get(w.at);
      if (!e) fail(asker, `names an unknown event "${w.at}" for a place`);
      if (e.end == null) fail(asker, `needs where ${w.at} ends, which isn't solved yet`);
      if (w.point) {
        const p = e.motion.at(1)[w.point];
        if (!p) fail(asker, `${w.at}'s law gives no point "${w.point}"`);
        return p;
      }
      if (!e.to) fail(asker, `${w.at} moves nobody, so it has no end place`);
      return e.to;
    }
    const nameOf = (w) => (typeof w === "string" ? w : null);

    // A law from its spec, starting at `from` (or null for no mover).
    function buildLaw(spec, from, tempo, asker) {
      const name = spec.law || (spec.length != null ? "written" : null);
      if (!name) fail(asker, "has no law and no length");
      if (name === "seq") {
        if (!Array.isArray(spec.parts) || !spec.parts.length) fail(asker, "is a seq with no parts");
        let cursor = from;
        const parts = spec.parts.map((p) => { const l = buildLaw(p, cursor, tempo, asker); if (l.end) cursor = l.end; return l; });
        return Laws.seq(parts, from);
      }
      if (!Laws.LAWS[name]) fail(asker, `has an unknown law "${name}"`);
      const args = { ...(spec.args || {}) };
      if (spec.length != null) args.length = spec.length;
      if (Laws.PATH_LAWS.includes(name)) {
        if (!Array.isArray(spec.path) || !spec.path.length) fail(asker, `is a ${name} with no path`);
        const start = spec.from != null ? place(spec.from, asker) : from;
        if (!start) fail(asker, `is a ${name} with nowhere to start`);
        args.path = [start, ...spec.path.map((w) => place(w, asker))];
        args.names = [spec.from != null ? nameOf(spec.from) : null, ...spec.path.map(nameOf)];
        // `meets: "dog"`: the path stops where it first comes within
        // CONTACT of where the dog is at this event's start (`@dog`).
        if (args.meets != null) {
          if (!story.characters[args.meets]) fail(asker, `meets "${args.meets}", who isn't a character`);
          args.meets = { at: positionWhileSolving(args.meets, currentStart, asker), name: args.meets, within: CONTACT };
        }
      }
      if (name === "fall") {
        const target = args.toward != null ? args.toward : args.awayFrom;
        args.from = from || [0, 0];
        if (target != null) {
          const p = story.characters[target] ? positionWhileSolving(target, currentStart, asker) : place(target, asker);
          const dx = p[0] - args.from[0], dz = p[1] - args.from[1], d = Math.hypot(dx, dz), s = args.toward != null ? 1 : -1;
          if (d === 0) fail(asker, `falls toward ${target}, which is where it stands`);
          args.dir = [(s * dx) / d, (s * dz) / d];
        }
        delete args.toward; delete args.awayFrom;
      }
      try { return Laws[name](args, tempo); } catch (x) { return fail(asker, `: ${x.message}`); }
    }
    let currentStart = 0;

    // Records an event's machine changes once its start, end and marks are known.
    // `phase` "start" records the changes written `at: "start"` (as soon as
    // the start is known, so a mood change at the start sets this event's
    // own tempo); "end" records the rest.
    function recordChanges(e, phase) {
      if (phase === "start") e.moves = [];
      for (const c of e.changes || []) {
        const text = typeof c === "string" ? c : c.change, at = typeof c === "string" ? null : c.at;
        // Recorded at the start: a change all of whose steps are at the start.
      const atStart = at === "start" || (Array.isArray(at) && at.every((a) => a === "start"));
      if (atStart !== (phase === "start")) continue;
        let parsed;
        try { parsed = Machines.parseChange(text); } catch (x) { fail(e.id, x.message); }
        if (!machines.has(parsed.machine)) fail(e.id, `changes an unknown machine "${parsed.machine}"`);
        if (parsed.states.length < 2) fail(e.id, `changes ${parsed.machine} with no move ("${text}")`);
        const n = parsed.states.length - 1;
        // A door's state flips when its swing ends (#bang): no `at` may move
        // it earlier, so a door is "open" only once it is fully open.
        if (at != null && doorMachines.has(parsed.machine)) fail(e.id, `changes ${parsed.machine} at ${JSON.stringify(at)}: a door's change takes effect at its swing's end, so it takes no at`);
        // When each step takes effect: written (one `at`, or a list with one
        // per step); a mover's place, at the openings and its machine's
        // place boxes its track crosses; or the middle steps at the start and
        // the last at the end.
        let ats;
        if (Array.isArray(at)) {
          if (at.length !== n) fail(e.id, `changes ${parsed.machine} in ${n} steps but gives ${at.length} at`);
          ats = at;
        } else if (at != null) ats = Array(n).fill(at);
        else if (e.mover && story.placeMachines[e.mover] === parsed.machine && e.motion.crossings) {
          const regions = Object.values(story.placeRegions[parsed.machine]);
          const cs = e.motion.crossings.filter((c) => FloorPlan.openings.some((o) => o.name === c.name) || regions.includes(c.name));
          if (cs.length !== n) fail(e.id, `changes ${parsed.machine} in ${n} steps, but its path crosses ${cs.length} openings or place boxes`);
          ats = cs.map((c) => c.time);
        }
        for (let i = 1; i <= n; i++) {
          let time;
          const a = ats ? ats[i - 1] : null;
          if (typeof a === "number") time = e.start + a;
          else if (a === "start") time = e.start;
          else if (a != null) {
            if (!(a in e.marks)) fail(e.id, `changes ${parsed.machine} at ${a}, a mark its law doesn't publish`);
            time = e.marks[a];
          } else time = i < n ? e.start : e.end;
          const move = { machine: parsed.machine, from: parsed.states[i - 1], to: parsed.states[i], time, id: e.id, seq: seq++ };
          e.moves.push(move);
          changes.get(parsed.machine).push(move);
        }
      }
      for (const list of changes.values()) list.sort((a, b) => a.time - b.time || a.seq - b.seq);
    }

    // Finishes an event whose end is now known.
    function finish(e) {
      e.marks = {};
      for (const [k, v] of Object.entries(e.motion.marks)) e.marks[k] = e.start + v;
      if (e.mover && e.motion.end) {
        e.to = e.motion.end;
        segments.get(e.mover).push({ id: e.id, start: e.start, end: e.end, at: e.motion.at, to: e.to });
        segments.get(e.mover).sort((a, b) => a.start - b.start);
      }
      recordChanges(e, "end");
    }

    const order = events.map((e) => e.id);
    while (solvedIn.length < events.length) {
      // The ready events: their anchor's time is known. Take the earliest.
      let best = null;
      for (const id of order) {
        const e = byId.get(id);
        if (e.start != null) continue;
        const a = anchorOf(e);
        const t = a.kind === "at" ? 0 : timeOf(a.ref, a.kind);
        if (t == null) continue;
        if (!best || t + a.plus < best.start) best = { id, start: t + a.plus };
      }
      if (!best) {
        const left = order.filter((id) => byId.get(id).start == null);
        fail(left[0], `can't be timed: ${left.length} events wait on anchors that never resolve (${left.slice(0, 6).join(", ")})`);
      }
      const e = byId.get(best.id);
      e.start = best.start;
      currentStart = e.start;
      // An event waiting until this one starts ends now, before this one
      // asks where anyone is.
      endWaiting();
      e.kind = kindOf(e);
      e.mover = (e.args && e.args.who) || (story.characters[e.actor] ? e.actor : null);
      if (e.mover && !story.characters[e.mover]) fail(e.id, `moves "${e.mover}", who isn't a character`);
      // `who`: a character's event moves only its own body; a prop's moves
      // only the characters Story.propMovers allows it (the tree flings him).
      if (e.args && e.args.who != null && e.args.who !== e.actor) {
        if (story.characters[e.actor]) fail(e.id, `is ${e.actor}'s event but moves ${e.mover}: a character's event moves only its own body`);
        const may = story.propMovers[e.actor] || [];
        if (!may.includes(e.mover)) fail(e.id, `is the ${e.actor}'s event and moves ${e.mover}, but the ${e.actor} may move only ${may.join(", ") || "nobody"} (Story.propMovers)`);
      }
      const ch = story.characters[e.actor];
      recordChanges(e, "start");
      e.tempo = e.fixed || !ch ? 1 : ch.tempo === "mood" ? Mood.tempo(stateWhileSolving("robot mood", e.start, e.id)) : ch.tempo;
      e.position = e.mover ? positionWhileSolving(e.mover, e.start, e.id) : null;
      e.motion = buildLaw(e, e.position, e.tempo, e.id);
      if (e.mover && e.motion.end && (e.layer || "body") !== "body") fail(e.id, `moves ${e.mover} on the ${e.layer} layer; anything that moves the body is a body event`);
      solvedIn.push(e.id);
      if (e.until) {
        pending.set(e.id, e.until);
      } else {
        if (!Number.isFinite(e.motion.length)) fail(e.id, "has a law with no length of its own, and no until");
        e.end = e.start + e.motion.length;
        finish(e);
      }
      endWaiting();
    }

    // Ends every event waiting for its until whose time is now known.
    function endWaiting() {
      let progress = true;
      while (progress) {
        progress = false;
        for (const [id, until] of pending) {
          const kind = Object.keys(until)[0], t = timeOf(until[kind], kind);
          if (t == null) continue;
          const w = byId.get(id);
          if (t < w.start) fail(id, `ends at its until (${until[kind]}, ${t.toFixed(3)}) before it starts (${w.start.toFixed(3)})`);
          try { w.motion = Laws.truncate(w.motion, t - w.start); } catch (x) { fail(id, `is cut by its until: ${x.message}`); }
          w.end = t;
          pending.delete(id);
          finish(w);
          progress = true;
        }
      }
    }

    const all = order.map((id) => byId.get(id));

    // The audit: every read the solve made (a mood for a tempo, a mover's
    // start, a fall's target), read again from the finished story, must be
    // what the solve used. An event solved later (on a mark an until
    // published late) can change the past an earlier read saw.
    const SAME_PLACE = 1e-9, fmt = (p) => p.map((v) => v.toFixed(2)).join(", ");
    for (const r of reads) {
      if (r.kind === "state") {
        const now = stateFrom(machines.get(r.of).initial, changes.get(r.of), r.t);
        if (now !== r.value) fail(r.asker, `read ${r.of} as "${r.value}" at ${r.t.toFixed(3)}, but in the solved story it is "${now}" then: an event solved after it changed what it read`);
      } else {
        const now = positionFrom(story, segments.get(r.of).filter((s) => s.id !== r.asker), r.of, r.t);
        if (Math.hypot(now[0] - r.value[0], now[1] - r.value[1]) > SAME_PLACE) fail(r.asker, `read ${r.of} at ${fmt(r.value)} at ${r.t.toFixed(3)}, but in the solved story ${r.of} is at ${fmt(now)} then: an event solved after it moved ${r.of}`);
      }
    }
    const initial = {};
    for (const [k, m] of machines) initial[k] = m.initial;
    return {
      events: all, byId, solvedIn, machines, changes, segments, initial, computed, story,
      end: Math.max(...all.map((e) => e.end)),
    };
  }

  // Where a character stands at t, from its moves.
  function positionFrom(story, segs, actor, t) {
    let at = null;
    for (const s of segs) {
      if (s.start > t) break;
      if (t < s.end) return s.at((t - s.start) / (s.end - s.start)).pos;
      at = s.to;
    }
    return at || FloorPlan.marks[story.characters[actor].start];
  }

  // A machine's state at a story second, from a solved story.
  function stateAt(solved, machine, t) {
    if (!solved.machines.has(machine)) throw new Error(`no machine "${machine}"`);
    return stateFrom(solved.initial[machine], solved.changes.get(machine), t);
  }

  // Where a character stands at a story second.
  const positionAt = (solved, actor, t) => positionFrom(solved.story, solved.segments.get(actor), actor, t);

  // The time a reference names in a solved story ({ with: ref } or { after: ref }).
  function timeAt(solved, anchor) {
    const kind = "after" in anchor ? "after" : "with", ref = anchor[kind], { id, mark } = parseRef(ref), e = solved.byId.get(id);
    if (!e) throw new Error(`unknown event "${id}"`);
    if (mark) {
      if (kind === "after") throw new Error(`after a mark ("${ref}"): a mark is an instant, so write with`);
      if (!(mark in e.marks)) throw new Error(`${id} publishes no mark ${mark}`);
      return e.marks[mark] + (anchor.plus || 0);
    }
    return (kind === "after" ? e.end : e.start) + (anchor.plus || 0);
  }

  // The actor's events whose span holds story second t, one per layer, each
  // with u from 0 to 1.
  function at(solved, actor, t) {
    const out = {};
    for (const e of solved.events) {
      if (e.actor !== actor && e.mover !== actor) continue;
      if (t < e.start || t >= e.end) continue;
      out[e.layer || "body"] = { event: e, u: e.end > e.start ? (t - e.start) / (e.end - e.start) : 1 };
    }
    return out;
  }

  return { lint, solve, stateAt, positionAt, timeAt, at, parseRef, anchorOf, kindOf, gather, applyCut, HAND_TIMING, CAUSE_WINDOW, LAYERS };
})();
