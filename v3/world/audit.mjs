// The physics audit: the script supervisor's backstop for physical truth
// (architecture.md, "Where the checks sit"). One algorithm: it samples the
// solved story at a small fixed step (AUDIT_STEP_SECONDS) and at every
// moment a move falls on, and checks positions alone, however the story was
// written. Every predicate it reads is physics.mjs's, the same ones the
// construction checks call, so no two checks disagree:
//
//   (a) solids     nothing is in a wall or inside a solid (a fixture, or a
//                  furniture prop standing at its mark): actors (walking,
//                  shying, lying), props (resting, held, tumbling); and the
//                  dog's lying footprint is clear (physics.mjs footprintFails).
//   (b) continuity between samples a prop moves only while held or worn (it
//                  goes with its holder), riding on a carrier (it goes with
//                  its carrier, which is checked in turn), or carried by a physics law whose
//                  path starts exactly where it was, and nothing else moves
//                  it while a law carries it; a move between two places
//                  neither of which is held or worn leaves it where it was
//                  (no teleports); a prop is at rest only once its tumble
//                  has stopped; actors keep under ACTOR_SPEED_LIMIT (a
//                  driver under his drive's top speed), and a
//                  tumbling prop under the fastest fall the plan allows
//                  (physics.mjs fallSpeedLimit).
//   (c) reach      every prop move by a body (hands, foot, paw, mouth) has
//                  its mover's reach (physics.mjs REACH) around the prop
//                  where it is and where it goes, at that moment.
//   (d) causes     every physics effect starts where and when its cause
//                  touched: a consequence event's move by gravity or spring,
//                  and a tumble, start at the moment a body in the same act
//                  touched a prop within TOUCH_METRES of it; a move by static,
//                  within the charged body's field, onto that body.
//   (e) capacity   hands and mouths in use never over capacity: at every
//                  sample what each actor holds, and at every move's moment
//                  what it holds plus what its moves use.
//   (g) place      an actor at rest (on no path, shy or lie-down) stands on
//                  the floor or a surface (nothing flies), inside its place
//                  state's region (physics.mjs placeRegion): the place state
//                  and the body agree.
//
// (f), the counts and the final states, are queries on the same snapshots:
// count (snapshot.mjs) and checkFinalStates (events.mjs). They hold at the
// story's end, so the caller runs them on a whole story; solveStory runs
// the rest on every story, and refuses one that fails.
//
// Each violation is reported once, at the first sample it shows, with the
// role that owns it: the director's blocking, or set and props' placing of a
// prop at a mark.
//
//   auditStory(solved) -> [{ check, role, seconds, object, message }], in time order
//   checkAudit(solved) -> throws the first violation's WorldError, naming how many more

import { fail } from "./errors.mjs";
import { CARRYING_LAWS, PATH_LAWS } from "./laws.mjs";
import { PHYSICS_MEANS } from "./machines.mjs";
import { DOG_LYING_METRES } from "./queries.mjs";
import { capacityFails, fallSpeedLimit, footprintFails, outsidePlace, placeRegion, REACH, reachGap, solidAt, solidsAt, standsOn, staticFails, touchFails, usesAt } from "./physics.mjs";
import { lawCarries } from "./tumbles.mjs";
import { actorPose, floorPropsAt, propPlace } from "./snapshot.mjs";

export const AUDIT_STEP_SECONDS = 1 / 30;
// No actor moves faster than this (to tune when drawn).
export const ACTOR_SPEED_LIMIT_METRES_PER_SECOND = 4.0;
// Two positions closer than this are one (float noise only).
const SAME_PLACE_METRES = 1e-6;

const fmt = (p) => `[${p.map((v) => v.toFixed(2)).join(", ")}]`;
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));
// The laws an actor moves under: between their start and end he is on his way, not at rest.
const MOVING_LAWS = [...PATH_LAWS, "shy"];

export function auditStory(solved) {
  const { world, plan } = solved;
  const found = new Map();
  const report = (check, object, seconds, message, role = "director") => {
    // One report per rule broken per object: the same message at another
    // sample (its numbers aside) is the same violation.
    const key = `${check}|${object}|${message.replace(/-?\d+(\.\d+)?/g, "#")}`;
    if (!found.has(key)) found.set(key, { check, role, seconds, object, message: `(${check}) at ${seconds.toFixed(3)} s: ${message}` });
  };
  const actors = [...world.inventory.actors], props = [...world.inventory.props];
  const poseAt = (actor, t) => actorPose(solved, actor, t);
  const placeOf = (prop, t, stateOf, carried = true) => propPlace(solved, prop, stateOf, t, (a) => poseAt(a, t), carried).place;
  const after = (t) => (m) => solved.stateAt(m, t), before = (t) => (m) => solved.stateBefore(m, t);
  // The laws carrying a prop (tumbles, flings), and the one carrying a prop at t.
  const carriers = [...solved.events.values()].filter((ev) => CARRYING_LAWS.includes(ev.event.law));
  const carries = (ev, prop) => world.machines.get(lawCarries(ev.event)).owner === prop;
  const tumbleOf = (prop, t) => carriers.find((ev) => t >= ev.startSeconds && t < ev.endSeconds && carries(ev, prop));
  const speedLimitOf = (ev) => (ev.event.law === "tumble" ? fallLimit : ev.law.topSpeed);
  const heldOrWorn = (place) => Boolean(place.holder || place.wearer);
  // Whether a prop goes with the same body or carrier at two samples: held or
  // worn by one actor, or riding on one prop.
  const goesWith = (a) => a.holder?.actor ?? a.wearer?.actor ?? (a.carrier ? `prop ${a.carrier.prop}` : null);
  const movesWith = (was, now) => goesWith(was) !== null && goesWith(was) === goesWith(now);
  // An actor's speed limit at t: the drive's top speed while he drives (the
  // truck pulling in), else ACTOR_SPEED_LIMIT.
  const drives = [...solved.events.values()].filter((ev) => ev.event.law === "drive");
  const speedLimitAt = (actor, from, to) => Math.max(ACTOR_SPEED_LIMIT_METRES_PER_SECOND, ...drives.filter((ev) => ev.event.actor === actor && ev.startSeconds < to && ev.endSeconds > from).map((ev) => ev.law.topSpeed));
  const fallLimit = fallSpeedLimit(plan);
  const onTheWay = (actor, t) => [...solved.events.values()].some((ev) => ev.event.actor === actor && MOVING_LAWS.includes(ev.event.law) && t > ev.startSeconds && t < ev.endSeconds);

  // The samples: the fixed step, and every moment a move falls on.
  const times = new Set();
  for (let i = 0; i * AUDIT_STEP_SECONDS <= solved.endSeconds; i++) times.add(i * AUDIT_STEP_SECONDS);
  times.add(solved.endSeconds);
  for (const m of solved.moves) times.add(m.seconds);
  for (const ev of solved.events.values()) { times.add(ev.startSeconds); times.add(ev.endSeconds); }
  const samples = [...times].sort((a, b) => a - b);

  // (a), (b), (e) and (g) at the samples.
  let last = null;
  for (const t of samples) {
    const now = { actors: new Map(), props: new Map() };
    const solids = solidsAt(world, plan, after(t));
    for (const a of actors) now.actors.set(a, poseAt(a, t));
    for (const p of props) {
      // Just before t: a law starting at t doesn't carry it yet.
      const startsNow = carriers.some((ev) => ev.startSeconds === t && carries(ev, p));
      const { place, holder, wearer, carrier } = propPlace(solved, p, before(t), t, (a) => now.actors.get(a), !startsNow);
      const settled = propPlace(solved, p, after(t), t, (a) => now.actors.get(a));
      now.props.set(p, { pre: { ...place, holder, wearer, carrier }, post: { ...settled.place, holder: settled.holder, wearer: settled.wearer, carrier: settled.carrier } });
    }
    for (const [a, pose] of now.actors) {
      const solid = solidAt(solids, [...pose.point, pose.heightMetres]);
      if (solid) report("a", a, t, `${a} stands at ${fmt(pose.point)}, ${pose.heightMetres.toFixed(2)} m up, inside the ${solid}; solids are solid`);
      if (last) {
        const was = last.actors.get(a), dt = t - last.t, d = dist3([...was.point, was.heightMetres], [...pose.point, pose.heightMetres]);
        if (d > speedLimitAt(a, last.t, t) * dt + SAME_PLACE_METRES) report("b", a, t, `${a} jumps ${d.toFixed(2)} m in ${dt.toFixed(3)} s, from ${fmt(was.point)} to ${fmt(pose.point)}; nobody teleports`);
      }
      const over = capacityFails(world, after(t), a);
      if (over) report("e", a, t, over);
      if (!onTheWay(a, t)) {
        const pm = world.placeMachineOf.get(a);
        if (standsOn(plan, [...pose.point, pose.heightMetres]) === null) report("g", a, t, `${a} stands at ${fmt([...pose.point, pose.heightMetres])}, on nothing; nothing flies: an actor stands on the floor or a surface the plan gives`);
        const state = solved.stateAt(pm.name, t), off = outsidePlace(plan, placeRegion(plan, pm, state), pose);
        if (off) report("g", a, t, `${a} is "${state}" (${pm.name}), but his body at ${fmt(pose.point)} is ${off}; a place state holds where the body is`);
      }
    }
    for (const [p, { pre, post }] of now.props) {
      if (post.opening === undefined && post.enclosure === undefined && post.inside === undefined && !heldOrWorn(post)) {
        const solid = solidAt(solids, post.position, { except: p });
        // A prop placed at a mark inside a fixture is set and props'; one a
        // move or a law put inside a solid is the director's blocking.
        const atMark = typeof world.propPlaceMachineOf.get(p).places?.get(solved.stateAt(world.propPlaceMachineOf.get(p).name, t)) === "string";
        if (solid) report("a", p, t, `${p} is at ${fmt(post.position)}, inside the ${solid}; solids are solid`, atMark && !tumbleOf(p, t) && plan.fixturePlaces.has(solid) ? "set and props" : "director");
      }
      const pm = world.propPlaceMachineOf.get(p), carrier = tumbleOf(p, t);
      if (carrier && pm.places?.get(solved.stateAt(pm.name, t))?.resting === true) report("b", p, t, `${p} is "${solved.stateAt(pm.name, t)}", at rest, while "${carrier.name}" still carries it (to ${carrier.endSeconds.toFixed(3)} s); a prop comes to rest when its tumble stops, at "#rest"`);
      if (last) {
        const was = last.props.get(p).post, dt = t - last.t, d = dist3(was.position, pre.position);
        const carrying = tumbleOf(p, last.t) ?? carrier;
        if (carrying) {
          const limit = speedLimitOf(carrying);
          if (d > limit * dt + SAME_PLACE_METRES) report("b", p, t, `${p} flies ${d.toFixed(2)} m in ${dt.toFixed(3)} s; faster than its ${carrying.event.law} goes (${limit.toFixed(2)} m/s)`);
        } else if (!movesWith(was, pre) && d > SAME_PLACE_METRES) {
          report("b", p, t, `${p} moves ${d.toFixed(2)} m, from ${fmt(was.position)} to ${fmt(pre.position)}, neither held, worn, riding nor carried by a physics law`);
        }
      }
    }
    last = { t, ...now };
  }

  // The moves: (b) no teleports and nothing meddling with a law's carry,
  // (c) reach, (d) causes, (e) what the moves of a moment use.
  const touched = new Map();               // act -> [{ seconds, position }] where a body touched a prop
  const moments = new Map();
  for (const m of solved.moves) { if (!moments.has(m.momentIndex)) moments.set(m.momentIndex, []); moments.get(m.momentIndex).push(m); }
  for (const moment of moments.values()) {
    for (const [actor, ask] of usesAt(world, moment)) {
      const over = capacityFails(world, (x) => moment[0].before.get(x), actor, ask.using);
      if (over) report("e", actor, moment[0].seconds, `${ask.label}: ${ask.keys.join(" and ")}: ${over}`);
    }
  }
  for (const m of solved.moves) {
    const machine = world.machines.get(m.machine);
    if (machine.ownerKind !== "props") continue;
    const prop = machine.owner, { means } = machine.table.get(m.from).get(m.to), t = m.seconds;
    const pm = world.propPlaceMachineOf.get(prop);
    const carrier = carriers.find((ev) => t > ev.startSeconds && t < ev.endSeconds && carries(ev, prop));
    if (carrier && m.event.name !== carrier.name) report("b", prop, t, `"${m.event.name}" moves ${prop} (${m.key}) while "${carrier.name}" carries it, from ${carrier.startSeconds.toFixed(3)} s to ${carrier.endSeconds.toFixed(3)} s; while physics carries a prop, nothing else moves it`);
    const pre = propPlace(solved, prop, (x) => m.before.get(x), t, (a) => poseAt(a, t));
    const post = propPlace(solved, prop, after(t), t, (a) => poseAt(a, t));
    if (CARRYING_LAWS.includes(m.event.law)) {
      // Its own move, where its law's path ends: a fling lands where the move puts it.
      const own = solved.events.get(m.event.name), end = own.law.at(1), landed = [...end.point, end.heightMetres];
      const puts = placeOf(prop, t, after(t), false).position;      // its place, the law aside
      if (m.event.law === "fling" && dist3(landed, puts) > SAME_PLACE_METRES) report("b", prop, t, `"${m.event.name}" lands ${prop} at ${fmt(landed)}, but ${m.key} puts it at ${fmt(puts)}; a law's path ends where its prop lands`);
      continue;
    }
    const preHeld = pre.holder || pre.wearer, postHeld = post.holder || post.wearer;
    const prePlace = pre.place, postPlace = post.place;
    const moved = dist3(prePlace.position, postPlace.position);
    if (PHYSICS_MEANS.includes(means.kind)) {
      const cause = m.event.actor, body = poseAt(cause, t);
      if (means.kind === "static") {
        const far = staticFails(body, prePlace.position);
        if (far) report("d", prop, t, `${m.label}: ${m.key} is by static, but ${prop} ${far}`);
        if (moved > SAME_PLACE_METRES && post.wearer?.actor !== cause) report("b", prop, t, `${m.label}: ${m.key} carries ${prop} by static from ${fmt(prePlace.position)} to ${fmt(postPlace.position)}, but static carries a prop only onto the charged body`);
      } else {
        if (moved > SAME_PLACE_METRES) report("b", prop, t, `${m.label}: ${m.key} is by ${means.text}, but it would carry ${prop} from ${fmt(prePlace.position)} to ${fmt(postPlace.position)} along no law's path; physics moves a prop only along a law's path from where it was (a tumble), or not at all`);
        const start = solved.events.get(m.event.name).startSeconds;
        const why = touchFails(touched.get(m.act) ?? [], prePlace.position, start);
        if (why) report("d", prop, t, `${m.label}: ${m.key} is by ${means.text}, but ${why} (${prop} at ${fmt(prePlace.position)}); a physics effect starts where and when its cause touched`);
      }
      continue;
    }
    // A body's move.
    const r = REACH[means.kind], actor = m.event.actor, body = poseAt(actor, t);
    for (const [which, place] of [["where it is", prePlace], ["where the move puts it", postPlace]]) {
      const gap = reachGap(plan, body, means.kind, place);
      if (gap.along > 0) report("c", prop, t, `${m.label}: ${m.key} is by ${means.text}, but ${actor} stands at ${fmt(body.point)}, ${gap.alongMetres.toFixed(2)} m from ${prop} ${which} (${fmt(place.point)}); a ${means.kind === "hands" ? "hand" : means.kind} reaches ${r.metres} m`);
      else if (gap.height > 0) report("c", prop, t, `${m.label}: ${m.key} is by ${means.text}, but ${prop} ${which} is ${place.heightMetres.toFixed(2)} m up, out of the ${means.kind === "hands" ? "hand" : means.kind}'s reach from ${actor} at ${body.heightMetres.toFixed(2)} m (${r.lowMetres} to ${r.highMetres} m above him)`);
    }
    if (pm === machine && !preHeld && !postHeld && pm.openStates === null && moved > SAME_PLACE_METRES) {
      report("b", prop, t, `${m.label}: ${m.key} jumps ${prop} ${moved.toFixed(2)} m, from ${fmt(prePlace.position)} to ${fmt(postPlace.position)}, held by nobody between; a prop goes from place to place only in a hand, a mouth or on a wearer`);
    }
    if (!touched.has(m.act)) touched.set(m.act, []);
    touched.get(m.act).push({ seconds: t, position: prePlace.position }, { seconds: t, position: postPlace.position });
  }

  // (b), (d) for each carrying law: its path starts exactly where its prop
  // was, and where and when its act touched the prop.
  for (const tv of carriers) {
    const prop = world.machines.get(lawCarries(tv.event)).owner, t = tv.startSeconds;
    const start = tv.law.at(0), from = [...start.point, start.heightMetres];
    const was = placeOf(prop, t, after(t), false);         // after its cause's moves at t; its own lands at its end
    if (dist3(was.position, from) > SAME_PLACE_METRES) report("b", prop, t, `"${tv.name}" starts at ${fmt(from)}, but ${prop} is at ${fmt(was.position)}; a law's path starts where its prop is`);
    const why = touchFails(touched.get(solved.actOf(tv.name)) ?? [], from, t);
    if (why) report("d", prop, t, `"${tv.name}" carries ${prop} from ${fmt(from)}, but ${why}; a physics effect starts where and when its cause touched`);
  }

  // (a) where the dog lies: his footprint clear of every solid and every prop
  // on the floor, whatever the story says.
  for (const ev of solved.events.values()) {
    if (ev.event.law !== "lie down") continue;
    const t = ev.endSeconds, at = poseAt(ev.event.actor, t).point;
    const onTheFloor = floorPropsAt(solved, t).map((p) => ({ name: p.machine, point: p.point, radius: p.radius }));
    const why = footprintFails(at, DOG_LYING_METRES / 2, { room: plan.rooms.get(plan.roomAt(at)), solids: solidsAt(world, plan, after(t)), props: onTheFloor });
    if (why) report("a", ev.event.actor, t, `"${ev.name}": ${ev.event.actor} lies down; ${why}`);
  }
  return [...found.values()].sort((a, b) => a.seconds - b.seconds);
}

export function checkAudit(solved) {
  const violations = auditStory(solved);
  if (violations.length === 0) return;
  const [first, ...rest] = violations;
  fail(first.role, `the physics audit: ${first.message}${rest.length > 0 ? ` (and ${rest.length} more: ${rest.map((v) => v.message).join("; ")})` : ""}`);
}
