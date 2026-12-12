// Tumbles: a knocked ornament carried by the tumble law (laws.mjs), physics
// in the causing character's act. Which prop a tumble carries, and the
// tumbles of a group.
//
//   tumbleCarries(event) -> the machine a tumble event carries, or null
//   tumblesOf(solved, group) -> [{ machine, ev }]
//   resolveTumbles(world, plan, byName) -> { resolved: Map(name -> the law's args), restOf: Map(machine -> rest point) }
//   checkTumbles(world, plan, times, stateBefore) -> each tumble clear of every solid, in its room

import { fail, refuseUnknownFields } from "./errors.mjs";
import { buildLaw } from "./laws.mjs";
import { parseMoveRef } from "./machines.mjs";
import { solidAt, solidsAt } from "./physics.mjs";

const ROLE = "director";
// A tumble is checked against the solids along its law's path at this step.
const TUMBLE_CHECK_STEP_SECONDS = 1 / 60;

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

// A tumble's args name a mark it is knocked toward: { toward: mark }. It is
// physics, so it is a consequence in the causing character's act. It starts
// where its prop is: its one move leaves a state placed at a mark, and that
// mark (with its height: the branch's) is where it falls from; the move puts
// the prop at rest when the tumble stops, at "#rest" (its end). The audit
// checks the law's path starts there, when its cause touched it.
export function resolveTumbles(world, plan, byName) {
  const resolved = new Map(), restOf = new Map();
  for (const e of byName.values()) {
    if (e.law !== "tumble") continue;
    const label = `event "${e.name}"`, args = e.args ?? {};
    if (!("of" in e)) fail(ROLE, `${label}: a tumble is physics, so it is a consequence ("of") of the act that starts it`);
    if ("from" in args) fail(ROLE, `${label}: names a "from", but a tumble starts where its prop is: the mark of the state its move leaves`);
    refuseUnknownFields(ROLE, `${label}, its args`, args, ["toward"]);
    if (!plan.marks.has(args.toward)) fail(ROLE, `${label}: its tumble's toward names ${JSON.stringify(args.toward)}, which isn't a mark of the floor plan`);
    const entries = (e.moves ?? []).filter((entry) => typeof entry === "string" || typeof entry?.move === "string");
    if (entries.length !== 1) fail(ROLE, `${label}: a tumble carries one prop, by one move to rest, got ${entries.length} moves`);
    const written = typeof entries[0] === "string" ? entries[0] : entries[0].move, at = typeof entries[0] === "string" ? "end" : entries[0].at ?? "end";
    const mv = parseMoveRef(ROLE, label, written), pm = world.machines.get(mv.machine);
    const leaves = pm?.places?.get(mv.from), lands = pm?.places?.get(mv.to);
    if (!pm || pm.ownerKind !== "props" || world.propPlaceMachineOf.get(pm.owner) !== pm || typeof leaves !== "string" || lands?.resting !== true) {
      fail(ROLE, `${label}: ${written} isn't a prop's place move from a mark to rest ({ resting: true }); a tumble carries a prop from where it is to where it stops`);
    }
    if (at !== "#rest" && at !== "end") fail(ROLE, `${label}: ${written} is at ${JSON.stringify(at)}, but a prop comes to rest when its tumble stops: at "#rest"`);
    const from = plan.marks.get(leaves), toward = plan.marks.get(args.toward);
    const lawArgs = { from: [from[0], from[1]], heightMetres: from[2] ?? 0, toward: [toward[0], toward[1]] };
    resolved.set(e.name, lawArgs);
    // Where each tumbled machine comes to rest: its last tumble's rest point.
    try { restOf.set(mv.machine, buildLaw("tumble", lawArgs).restPoint); } catch (err) { fail(ROLE, `${label}: ${err.message}`); }
  }
  return { resolved, restOf };
}

// A tumble falls and rolls clear of every solid (physics.mjs solidAt, along
// its law's path in 3D, as the audit samples it), and stays in its room.
export function checkTumbles(world, plan, times, stateBefore) {
  for (const t of times.values()) if (t.event.law === "tumble") {
    const start = t.law.at(0).point, rest = t.law.restPoint;
    const solids = solidsAt(world, plan, (name) => stateBefore(name, t.startSeconds));
    for (let s = 0; s <= t.law.lengthSeconds; s += TUMBLE_CHECK_STEP_SECONDS) {
      const at = t.law.at(s / t.law.lengthSeconds), solid = solidAt(solids, [...at.point, at.heightMetres]);
      if (solid) fail(ROLE, `event "${t.name}": its ornament ${at.heightMetres > 0 ? "falls" : "rolls"} into the ${solid} at [${at.point.map((v) => v.toFixed(2)).join(", ")}], ${at.heightMetres.toFixed(2)} m up; solids are solid, so aim the swat clear of it`);
    }
    if (plan.roomAt(rest) !== plan.roomAt(start)) fail(ROLE, `event "${t.name}": its ornament rolls to [${rest.map((v) => v.toFixed(2)).join(", ")}], out of the ${plan.roomAt(start)}; aim the swat at a mark nearer`);
  }
}
