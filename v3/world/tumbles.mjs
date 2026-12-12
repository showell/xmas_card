// Props carried by a physics law (laws.mjs CARRYING_LAWS), in the causing
// character's act: a knocked ornament's tumble, and a fling (the bag the
// sproing throws off the tree, onto him or onto the ground). Which prop a
// law carries, its args from where the prop is, and its check against the
// solids.
//
//   lawCarries(event) -> the machine a tumble or fling event carries, or null
//   tumbleCarries(event) -> the machine a tumble event carries, or null
//   tumblesOf(solved, group) -> [{ machine, ev }]
//   resolveFling(ctx, e) -> a fling's args, from where its prop is and where its move puts it
//   resolveTumbles(world, plan, byName) -> { resolved: Map(name -> the law's args), restOf: Map(machine -> rest point) }
//   checkTumbles(world, plan, times, stateBefore) -> each carried prop clear of every solid; a tumble in its room

import { fail, refuseUnknownFields } from "./errors.mjs";
import { buildLaw, CARRYING_LAWS } from "./laws.mjs";
import { parseMoveRef, WORN_SPOT_HEIGHT_METRES } from "./machines.mjs";
import { HELD_HEIGHT_METRES, solidAt, solidsAt } from "./physics.mjs";

const ROLE = "director";
// A tumble is checked against the solids along its law's path at this step.
const TUMBLE_CHECK_STEP_SECONDS = 1 / 60;

// The machine a tumble event carries, or null for any other event: the one
// home of "which prop does this tumble carry" (a tumble makes exactly one
// move, its prop's to rest: events.mjs). Read by the shy, the fetch, the
// rest points, world(t) and the audit.
export function tumbleCarries(event) {
  return event.law === "tumble" ? lawCarries(event) : null;
}
export function lawCarries(event) {
  if (!CARRYING_LAWS.includes(event.law)) return null;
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

// A prop carried by a law (a tumble, a fling) stays clear of every solid
// (physics.mjs solidAt, along its law's path in 3D, as the audit samples it),
// and a tumble stays in its room.
export function checkTumbles(world, plan, times, stateBefore) {
  for (const t of times.values()) if (CARRYING_LAWS.includes(t.event.law)) {
    const start = t.law.at(0).point, rest = t.law.restPoint;
    const solids = solidsAt(world, plan, (name) => stateBefore(name, t.startSeconds));
    for (let s = 0; s <= t.law.lengthSeconds; s += TUMBLE_CHECK_STEP_SECONDS) {
      const at = t.law.at(s / t.law.lengthSeconds), solid = solidAt(solids, [...at.point, at.heightMetres]);
      if (solid) fail(ROLE, `event "${t.name}": its ${t.event.law === "tumble" ? "ornament" : "prop"} ${at.heightMetres > 0 ? "falls" : "rolls"} into the ${solid} at [${at.point.map((v) => v.toFixed(2)).join(", ")}], ${at.heightMetres.toFixed(2)} m up; solids are solid, so aim the swat clear of it`);
    }
    if (t.event.law === "tumble" && plan.roomAt(rest) !== plan.roomAt(start)) fail(ROLE, `event "${t.name}": its ornament rolls to [${rest.map((v) => v.toFixed(2)).join(", ")}], out of the ${plan.roomAt(start)}; aim the swat at a mark nearer`);
  }
}
// A fling: a consequence ("of") whose one move takes a prop's place from a
// mark, a hand or a wearer to a mark or a wearer, by spring or gravity, at
// "#land" (its end). It flies from where the prop is to where the move puts
// it, as they stand when the story reaches it (`ctx.standsAt`, walking.mjs):
// the audit checks it lands where its place then is.
export function resolveFling(ctx, e) {
  const { world, plan, standsAt, resolved } = ctx, label = `event "${e.name}"`;
  if (!("of" in e)) fail(ROLE, `${label}: a fling is physics, so it is a consequence ("of") of the act that starts it`);
  refuseUnknownFields(ROLE, `${label}, its args`, e.args ?? {}, []);
  const entries = (e.moves ?? []).filter((entry) => typeof entry === "string" || typeof entry?.move === "string");
  if (entries.length !== 1) fail(ROLE, `${label}: a fling carries one prop, by one move, got ${entries.length} moves`);
  const written = typeof entries[0] === "string" ? entries[0] : entries[0].move, at = typeof entries[0] === "string" ? "end" : entries[0].at ?? "end";
  const mv = parseMoveRef(ROLE, label, written), pm = world.machines.get(mv.machine);
  if (!pm || pm.ownerKind !== "props" || world.propPlaceMachineOf.get(pm.owner) !== pm || !pm.table.get(mv.from)?.has(mv.to)) fail(ROLE, `${label}: ${written} isn't a move of a prop's place machine; a fling carries a prop from where it is to where it lands`);
  const means = pm.table.get(mv.from).get(mv.to).means.kind;
  if (means !== "spring" && means !== "gravity") fail(ROLE, `${label}: ${written} is by ${means}; a fling is by spring or gravity`);
  if (at !== "#land" && at !== "end") fail(ROLE, `${label}: ${written} is at ${JSON.stringify(at)}, but a flung prop lands when its fling ends: at "#land"`);
  const where = (state, ends) => {
    const place = pm.places.get(state);
    if (typeof place === "string") return [...plan.marks.get(place).slice(0, 2), plan.marks.get(place)[2] ?? 0];
    const body = place.wornBy ?? (ends === "from" ? place.heldBy : undefined);
    if (body === undefined) fail(ROLE, `${label}: ${written}: a fling carries a prop from a mark, a hand or a wearer to a mark or a wearer, not ${ends} ${JSON.stringify(place)}`);
    const p = standsAt.get(body), above = place.wornBy !== undefined ? WORN_SPOT_HEIGHT_METRES[place.at] : HELD_HEIGHT_METRES[place.mouth ? "mouth" : "hands"];
    return [p[0], p[1], (p[2] ?? 0) + above];
  };
  resolved.set(e.name, { from: where(mv.from, "from"), to: where(mv.to, "to") });
}
