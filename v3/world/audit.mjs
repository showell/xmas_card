// The physics audit: the script supervisor's backstop for physical truth
// (architecture.md, "Where the checks sit"). One algorithm: it samples the
// solved story at a small fixed step (AUDIT_STEP_SECONDS) and at every
// moment a move falls on, and checks positions alone, however the story was
// written:
//
//   (a) solids     nothing is in a wall or inside a fixture's solid box:
//                  actors (walking, shying, lying), props (resting, held,
//                  tumbling); and the dog lies clear of every prop on the
//                  floor, whatever the story says.
//   (b) continuity between samples a prop moves only while held or worn (it
//                  goes with its holder), or carried by a physics law whose
//                  path starts exactly where it was, and nothing else moves
//                  it while a law carries it; a move between two places
//                  neither of which is held or worn leaves it where it was
//                  (no teleports); actors and tumbling props keep under a
//                  speed limit (SPEED_LIMIT_METRES_PER_SECOND).
//   (c) reach      every prop move by a body (hands, foot, paw, mouth) has
//                  its mover's reach envelope (REACH, a cylinder: so far
//                  along the floor, from so low to so high above where the
//                  mover stands) around the prop where it is and where it
//                  goes, at that moment. Height counts: the dog's mouth
//                  reaches only low, a hand to about arm's height, the cat's
//                  paw where the cat is, up in the tree too.
//   (d) causes     every physics effect starts where its cause touched: a
//                  move by gravity or spring, and a tumble's start, lie
//                  within TOUCH_METRES of a prop a body moved earlier in the
//                  same act (the snip's blade at the rope; the swat's paw at
//                  the ornament); a move by static, within STATIC_FIELD_METRES
//                  of the charged body, onto that body.
//   (e) capacity   no actor holds more than its hands at any sample, and a
//                  mouth holds one prop.
//
// (f), the counts and the final states, are queries on the same snapshots:
// count (snapshot.mjs) and checkFinalStates (events.mjs). They hold at the
// story's end, so the caller runs them on a whole story; solveStory runs
// (a) to (e) on every story, and refuses one that fails.
//
// Each violation is reported once, at the first sample it shows, with the
// role that owns it.
//
//   auditStory(solved) -> [{ check, role, seconds, object, message }], in time order
//   checkAudit(solved) -> throws the first violation's WorldError, naming how many more

import { fail } from "./errors.mjs";
import { distanceToBox, distanceToSegment } from "./geometry.mjs";
import { PHYSICS_MEANS, propsHeldBy } from "./machines.mjs";
import { DOG_LYING_METRES } from "./queries.mjs";
import { actorPose, propPlace } from "./snapshot.mjs";

export const AUDIT_STEP_SECONDS = 1 / 30;
// Each body means' reach: along the floor, and the band of heights above
// where its mover stands (the cat's paw reaches a little below him too).
export const REACH = Object.freeze({
  hands: Object.freeze({ metres: 1.0, lowMetres: 0, highMetres: 1.9 }),
  foot: Object.freeze({ metres: 0.9, lowMetres: 0, highMetres: 0.5 }),
  paw: Object.freeze({ metres: 0.5, lowMetres: -0.4, highMetres: 0.6 }),
  mouth: Object.freeze({ metres: 0.3, lowMetres: 0, highMetres: 0.45 }),
});
// A door or an enclosure is reached anywhere from the floor to this height.
export const DOOR_HEIGHT_METRES = 2.0;
// His static charge pulls a prop this far from the middle of his body
// (STATIC_BODY_HEIGHT_METRES above where he stands), and no farther.
export const STATIC_FIELD_METRES = 1.5;
export const STATIC_BODY_HEIGHT_METRES = 1.0;
// A physics effect starts within this of where its cause touched.
export const TOUCH_METRES = 0.3;
export const SPEED_LIMIT_METRES_PER_SECOND = Object.freeze({ actors: 4.0, tumbling: 8.0 });
// Two positions closer than this are one (float noise only).
const SAME_PLACE_METRES = 1e-6;

const ROLE = "director";
const fmt = (p) => `[${p.map((v) => v.toFixed(2)).join(", ")}]`;
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));

// How far a body at `body` (a place) is outside the reach `r` of a target
// place: 0 within it. A door is its opening (a segment) or enclosure (a box),
// from the floor to DOOR_HEIGHT_METRES; a prop inside an enclosure is the box.
function outOfReach(plan, body, r, target) {
  let along, low, high;
  if (target.opening !== undefined) {
    const o = plan.openings.find((x) => x.name === target.opening);
    along = o.x !== undefined ? distanceToSegment(body.point, [o.x, o.a], [o.x, o.b]) : distanceToSegment(body.point, [o.a, o.z], [o.b, o.z]);
    low = 0; high = DOOR_HEIGHT_METRES;
  } else if (target.enclosure !== undefined || target.inside !== undefined) {
    along = distanceToBox(body.point, plan.fixturePlaces.get(target.enclosure ?? target.inside));
    low = 0; high = DOOR_HEIGHT_METRES;
  } else {
    along = Math.hypot(body.point[0] - target.point[0], body.point[1] - target.point[1]);
    low = high = target.heightMetres;
  }
  const from = body.heightMetres + r.lowMetres, to = body.heightMetres + r.highMetres;
  const below = from - high, above = low - to;
  return { along: Math.max(0, along - r.metres), height: Math.max(0, below, above), alongMetres: along };
}

export function auditStory(solved) {
  const { world, plan } = solved;
  const found = new Map();
  const report = (check, object, seconds, message) => {
    const key = `${check}|${object}`;
    if (!found.has(key)) found.set(key, { check, role: ROLE, seconds, object, message: `(${check}) at ${seconds.toFixed(3)} s: ${message}` });
  };
  const actors = [...world.inventory.actors], props = [...world.inventory.props];
  const poseAt = (actor, t) => actorPose(solved, actor, t);
  const placeOf = (prop, t, stateOf, carried = true) => propPlace(solved, prop, stateOf, t, (a) => poseAt(a, t), carried).place;
  const after = (t) => (m) => solved.stateAt(m, t), before = (t) => (m) => solved.stateBefore(m, t);
  const tumbles = [...solved.events.values()].filter((ev) => ev.event.law === "tumble");
  const tumbleOf = (prop, t) => tumbles.find((ev) => t >= ev.startSeconds && t < ev.endSeconds && ev.event.moves.some((x) => world.machines.get(solved.parseMove(ev, x).machine).owner === prop));
  const heldOrWorn = (place) => Boolean(place.holder || place.wearer);

  // The samples: the fixed step, and every moment a move falls on.
  const times = new Set();
  for (let i = 0; i * AUDIT_STEP_SECONDS <= solved.endSeconds; i++) times.add(i * AUDIT_STEP_SECONDS);
  times.add(solved.endSeconds);
  for (const m of solved.moves) times.add(m.seconds);
  for (const ev of solved.events.values()) { times.add(ev.startSeconds); times.add(ev.endSeconds); }
  const samples = [...times].sort((a, b) => a - b);

  // (a), (b) and (e) at the samples.
  let last = null;
  for (const t of samples) {
    const now = { actors: new Map(), props: new Map() };
    for (const a of actors) now.actors.set(a, poseAt(a, t));
    for (const p of props) {
      const { place, holder, wearer } = propPlace(solved, p, before(t), t, (a) => now.actors.get(a));
      const settled = propPlace(solved, p, after(t), t, (a) => now.actors.get(a));
      now.props.set(p, { pre: { ...place, holder, wearer }, post: { ...settled.place, holder: settled.holder, wearer: settled.wearer } });
    }
    for (const [a, pose] of now.actors) {
      if (plan.inWall(pose.point)) report("a", a, t, `${a} stands at ${fmt(pose.point)}, in a wall`);
      const solid = plan.solidAt(pose.point, pose.heightMetres);
      if (solid) report("a", a, t, `${a} stands at ${fmt(pose.point)}, inside the ${solid}; fixtures are solid`);
      if (last) {
        const was = last.actors.get(a), dt = t - last.t, d = dist3([...was.point, was.heightMetres], [...pose.point, pose.heightMetres]);
        if (d > SPEED_LIMIT_METRES_PER_SECOND.actors * dt + SAME_PLACE_METRES) report("b", a, t, `${a} jumps ${d.toFixed(2)} m in ${dt.toFixed(3)} s, from ${fmt(was.point)} to ${fmt(pose.point)}; nobody teleports`);
      }
      const held = propsHeldBy(world, after(t), a), have = world.inventory.meansOf(a).hands;
      const hands = held.reduce((n, h) => n + h.hands, 0), mouthful = held.filter((h) => h.mouth);
      if (hands > have) report("e", a, t, `${a} holds ${held.filter((h) => !h.mouth).map((h) => `${h.prop} in ${h.hands}`).join(", ")}: ${hands} hands of ${have}; hands are finite`);
      if (mouthful.length > 1) report("e", a, t, `${a} holds ${mouthful.map((h) => h.prop).join(" and ")} in its mouth; a mouth holds one prop`);
    }
    for (const [p, { pre, post }] of now.props) {
      if (post.opening === undefined && post.enclosure === undefined && post.inside === undefined) {
        if (plan.inWall(post.point)) report("a", p, t, `${p} is at ${fmt(post.point)}, in a wall`);
        const solid = plan.solidAt(post.point, post.heightMetres);
        if (solid) report("a", p, t, `${p} is at ${fmt(post.position)}, inside the ${solid}; fixtures are solid`);
      }
      if (last) {
        const was = last.props.get(p).post, dt = t - last.t, d = dist3(was.position, pre.position);
        const carrier = tumbleOf(p, last.t) ?? tumbleOf(p, t);
        if (carrier) {
          if (d > SPEED_LIMIT_METRES_PER_SECOND.tumbling * dt + SAME_PLACE_METRES) report("b", p, t, `${p} flies ${d.toFixed(2)} m in ${dt.toFixed(3)} s; faster than any fall`);
        } else if (!(heldOrWorn(was) && heldOrWorn(pre) && (was.holder?.actor ?? was.wearer.actor) === (pre.holder?.actor ?? pre.wearer.actor)) && d > SAME_PLACE_METRES) {
          report("b", p, t, `${p} moves ${d.toFixed(2)} m, from ${fmt(was.position)} to ${fmt(pre.position)}, neither held, worn nor carried by a physics law`);
        }
      }
    }
    last = { t, ...now };
  }

  // The moves: (b) no teleports and nothing meddling with a law's carry,
  // (c) reach, (d) causes.
  const touched = new Map();               // act -> [{ seconds, position }] where a body touched a prop
  for (const m of solved.moves) {
    const machine = world.machines.get(m.machine);
    if (machine.ownerKind !== "props") continue;
    const prop = machine.owner, { means } = machine.table.get(m.from).get(m.to), t = m.seconds;
    const pm = world.propPlaceMachineOf.get(prop);
    const carrier = tumbles.find((ev) => t > ev.startSeconds && t < ev.endSeconds && ev.event.moves.some((x) => world.machines.get(solved.parseMove(ev, x).machine).owner === prop));
    if (carrier && m.event.name !== carrier.name) report("b", prop, t, `"${m.event.name}" moves ${prop} (${m.key}) while "${carrier.name}" carries it, from ${carrier.startSeconds.toFixed(3)} s to ${carrier.endSeconds.toFixed(3)} s; while physics carries a prop, nothing else moves it`);
    if (m.event.law === "tumble") continue;            // its own move to rest, where its law's path ends
    const pre = propPlace(solved, prop, (x) => m.before.get(x), t, (a) => poseAt(a, t));
    const post = propPlace(solved, prop, after(t), t, (a) => poseAt(a, t));
    const preHeld = pre.holder || pre.wearer, postHeld = post.holder || post.wearer;
    const prePlace = pre.place, postPlace = post.place;
    const moved = dist3(prePlace.position, postPlace.position);
    if (PHYSICS_MEANS.includes(means.kind)) {
      const cause = m.event.actor, body = poseAt(cause, t);
      if (means.kind === "static") {
        const centre = [...body.point, body.heightMetres + STATIC_BODY_HEIGHT_METRES], d = dist3(centre, prePlace.position);
        if (d > STATIC_FIELD_METRES) report("d", prop, t, `${m.label}: ${m.key} is by static, but ${prop} is ${d.toFixed(2)} m from ${cause}'s charged body, beyond its field (${STATIC_FIELD_METRES} m)`);
        if (moved > SAME_PLACE_METRES && post.wearer?.actor !== cause) report("b", prop, t, `${m.label}: ${m.key} carries ${prop} by static from ${fmt(prePlace.position)} to ${fmt(postPlace.position)}, but static carries a prop only onto the charged body`);
      } else {
        if (moved > SAME_PLACE_METRES) report("b", prop, t, `${m.label}: ${m.key} is by ${means.text}, but it would carry ${prop} from ${fmt(prePlace.position)} to ${fmt(postPlace.position)} along no law's path; physics moves a prop only along a law's path from where it was (a tumble), or not at all`);
        const near = (touched.get(m.act) ?? []).filter((x) => x.seconds <= t + 1e-9).map((x) => dist3(x.position, prePlace.position));
        if (!near.some((d) => d <= TOUCH_METRES)) report("d", prop, t, `${m.label}: ${m.key} is by ${means.text}, but nothing in its act touched ${prop} where it is (${fmt(prePlace.position)}); a physics effect starts where its cause touched`);
      }
      continue;
    }
    // A body's move.
    const r = REACH[means.kind], actor = m.event.actor, body = poseAt(actor, t);
    for (const [which, place] of [["where it is", prePlace], ["where the move puts it", postPlace]]) {
      const gap = outOfReach(plan, body, r, place);
      if (gap.along > 0) report("c", prop, t, `${m.label}: ${m.key} is by ${means.text}, but ${actor} stands at ${fmt(body.point)}, ${gap.alongMetres.toFixed(2)} m from ${prop} ${which} (${fmt(place.point)}); a ${means.kind === "hands" ? "hand" : means.kind} reaches ${r.metres} m`);
      else if (gap.height > 0) report("c", prop, t, `${m.label}: ${m.key} is by ${means.text}, but ${prop} ${which} is ${place.heightMetres.toFixed(2)} m up, out of the ${means.kind === "hands" ? "hand" : means.kind}'s reach from ${actor} at ${body.heightMetres.toFixed(2)} m (${r.lowMetres} to ${r.highMetres} m above him)`);
    }
    if (pm === machine && !preHeld && !postHeld && pm.openStates === null && moved > SAME_PLACE_METRES) {
      report("b", prop, t, `${m.label}: ${m.key} jumps ${prop} ${moved.toFixed(2)} m, from ${fmt(prePlace.position)} to ${fmt(postPlace.position)}, held by nobody between; a prop goes from place to place only in a hand, a mouth or on a wearer`);
    }
    if (!touched.has(m.act)) touched.set(m.act, []);
    touched.get(m.act).push({ seconds: t, position: prePlace.position }, { seconds: t, position: postPlace.position });
  }

  // (b), (d) for each tumble: its law's path starts exactly where its prop
  // was, and where its act touched the prop.
  for (const tv of tumbles) {
    const mv = solved.parseMove(tv, tv.event.moves[0]), prop = world.machines.get(mv.machine).owner, t = tv.startSeconds;
    const start = tv.law.at(0), from = [...start.point, start.heightMetres];
    const was = placeOf(prop, t, before(t), false);
    if (dist3(was.position, from) > SAME_PLACE_METRES) report("b", prop, t, `"${tv.name}" starts at ${fmt(from)}, but ${prop} is at ${fmt(was.position)}; a law's path starts where its prop is`);
    const near = (touched.get(solved.actOf(tv.name)) ?? []).filter((x) => x.seconds <= t + 1e-9).map((x) => dist3(x.position, from));
    if (!near.some((d) => d <= TOUCH_METRES)) report("d", prop, t, `"${tv.name}" carries ${prop} from ${fmt(from)}, but nothing in its act touched it there; a physics effect starts where its cause touched`);
  }

  // (a) where the dog lies: clear of every prop on the floor, whatever the story says.
  for (const ev of solved.events.values()) {
    if (ev.event.law !== "lie down") continue;
    const t = ev.endSeconds, at = poseAt(ev.event.actor, t).point;
    for (const p of props) {
      const { place, holder, wearer } = propPlace(solved, p, after(t), t, (a) => poseAt(a, t));
      if (holder || wearer || place.opening !== undefined || place.enclosure !== undefined || place.inside !== undefined || place.heightMetres > REACH.mouth.highMetres) continue;
      const radius = solved.radiusOf(p), d = Math.hypot(place.point[0] - at[0], place.point[1] - at[1]);
      if (d < DOG_LYING_METRES / 2 + radius) report("a", ev.event.actor, t, `"${ev.name}": ${ev.event.actor} lies at ${fmt(at)}, on ${p} (${d.toFixed(2)} m away); he lies on no prop`);
    }
  }
  return [...found.values()].sort((a, b) => a.seconds - b.seconds);
}

export function checkAudit(solved) {
  const violations = auditStory(solved);
  if (violations.length === 0) return;
  const [first, ...rest] = violations;
  fail(first.role, `the physics audit: ${first.message}${rest.length > 0 ? ` (and ${rest.length} more: ${rest.map((v) => v.message).join("; ")})` : ""}`);
}
