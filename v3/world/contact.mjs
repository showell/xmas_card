// Contact and continuity: the one home of the rule that a prop goes only
// where a body or physics takes it (roles.md, set and props 8: "Agency is
// bounded by physics"). Two checks, applied to every prop move of a solved
// story, whatever its means or event:
//
// Contact. A move by hands, foot, paw or mouth needs the mover's body within
// that means' reach (REACH_METRES) of the prop where it is just before the
// move, and of where the move puts it. A door is reached at its opening, and
// a prop inside an enclosure (and the enclosure's door) at the enclosure's
// box; anything else at its point. So she can't take an ornament from his
// hand from the kitchen, and the dog's mouth works only where he stands.
//
// Continuity. A prop's place over time is continuous: it changes only while
// held (it follows its holder), along a physics law's path that starts
// exactly where the prop was, or never. So:
// - a move by physics (static, gravity, spring) leaves the prop where it
//   was, unless it is a tumble's own move to rest;
// - a prop comes to rest (`{ resting: true }`) only by its tumble's move at
//   the tumble's end ("#rest"); no other move, by any means, puts it there,
//   and no prop starts there (machines.mjs);
// - a tumble starts where its prop is: its `from` is the mark of the state
//   its move leaves (events.mjs), its prop is in that state at the tumble's
//   start, and nothing else moves the prop until it rests.
// Fixtures are solid: no path and no tumble enters one (floorplan.mjs,
// solidsEntered; events.mjs checks both).
//
// A held prop's other machines (the turkey carved while he holds it) are
// moved by its holder's hands with no extra hand: the props a move touches
// are not counted against the hands it needs (events.mjs), and contact holds
// at distance 0.
//
//   checkContact(solved, moves) -> throws the director's error, or returns

import { fail } from "./errors.mjs";
import { distance, distanceToBox, distanceToSegment } from "./geometry.mjs";
import { PHYSICS_MEANS } from "./machines.mjs";
import { actorPose, propPlace } from "./snapshot.mjs";

const ROLE = "director";
// How far each body means reaches from where its mover stands, in metres:
// hands at arm's length and a lean, a foot a heel's swing, the cat's paw
// from where he crouches, the dog's mouth just ahead of his paws.
export const REACH_METRES = Object.freeze({ hands: 1.0, foot: 0.9, paw: 0.5, mouth: 0.3 });
// Two places closer than this are the same place (float noise only).
const SAME_PLACE_METRES = 1e-9;

const fmt = (p) => `[${p.map((v) => v.toFixed(2)).join(", ")}]`;

// How far `point` is from a prop's place: its door's opening (a segment),
// its enclosure's box, or its point.
function reachDistance(plan, point, place) {
  if (place.opening !== undefined) {
    const o = plan.openings.find((x) => x.name === place.opening);
    return o.x !== undefined ? distanceToSegment(point, [o.x, o.a], [o.x, o.b]) : distanceToSegment(point, [o.a, o.z], [o.b, o.z]);
  }
  const enclosed = place.enclosure ?? place.inside;
  if (enclosed !== undefined) return distanceToBox(point, plan.fixturePlaces.get(enclosed));
  return distance(point, place.point);
}

export function checkContact(solved, moves) {
  const { world, plan } = solved;
  if (plan === null) return;
  // A tumble starts where its prop is, carries it alone, and ends at rest.
  for (const tv of solved.events.values()) {
    if (tv.event.law !== "tumble") continue;
    const label = `event "${tv.name}"`;
    for (const m of moves.filter((x) => x.event.name === tv.name)) {
      if (m.seconds !== tv.endSeconds) fail(ROLE, `${label}: ${m.key} comes before the tumble ends; its prop comes to rest at "#rest"`);
      const atStart = solved.stateAt(m.machine, tv.startSeconds);
      if (atStart !== m.from) fail(ROLE, `${label}: tumbles ${world.machines.get(m.machine).owner} from where "${m.from}" puts it, but at its start (${tv.startSeconds.toFixed(3)} s) ${m.machine} is "${atStart}"; a tumble starts where its prop is`);
      const meddled = solved.changes.get(m.machine).find((c) => c.seconds > tv.startSeconds && c.seconds < tv.endSeconds);
      if (meddled) fail(ROLE, `${label}: carries ${world.machines.get(m.machine).owner} from ${tv.startSeconds.toFixed(3)} s to ${tv.endSeconds.toFixed(3)} s, but "${meddled.event}" moves it at ${meddled.seconds.toFixed(3)} s; while physics carries a prop, nothing else moves it`);
    }
  }
  for (const m of moves) {
    const machine = world.machines.get(m.machine);
    if (machine.ownerKind !== "props") continue;
    const prop = machine.owner, { means } = machine.table.get(m.from).get(m.to);
    const pm = world.propPlaceMachineOf.get(prop);
    if (pm === machine && pm.places?.get(m.to)?.resting === true) {
      if (m.event.law !== "tumble") fail(ROLE, `${m.label}: ${m.key} puts ${prop} at rest where a tumble stopped, but no tumble carries it there; a prop comes to rest only at the end of its tumble, along the law's path from where it was`);
      continue;
    }
    const placeOfActor = (actor) => actorPose(solved, actor, m.seconds);
    const before = propPlace(solved, prop, (name) => m.before.get(name), m.seconds, placeOfActor).place;
    const after = propPlace(solved, prop, (name) => solved.stateAt(name, m.seconds), m.seconds, placeOfActor).place;
    if (PHYSICS_MEANS.includes(means.kind)) {
      if (distance(before.point, after.point) > SAME_PLACE_METRES) fail(ROLE, `${m.label}: ${m.key} is by ${means.text}, but it would carry ${prop} from ${fmt(before.point)} to ${fmt(after.point)} along no law's path; physics moves a prop only along a law's path from where it was (a tumble), or not at all`);
      continue;
    }
    const reach = REACH_METRES[means.kind], actor = m.event.actor;
    const body = actorPose(solved, actor, m.seconds).point;
    for (const [which, place] of [["where it is", before], ["where the move puts it", after]]) {
      const d = reachDistance(plan, body, place);
      if (d > reach) fail(ROLE, `${m.label}: ${m.key} is by ${means.text}, but ${actor} stands at ${fmt(body)}, ${d.toFixed(2)} m from ${prop} ${which} (${fmt(place.point)}); a ${means.kind === "hands" ? "hand" : means.kind} reaches ${reach} m`);
    }
  }
}
