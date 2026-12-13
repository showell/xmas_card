// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (scenes/arrival.mjs) says what to do and when; this says
// how his body does it, frame by frame. He reads the world as it is (where
// the tree is, where his hands are) and chooses, every frame. How he drives
// in is the truck's (props/truck_turn.mjs); the tree's state and the rules
// for carrying it are the tree's (props/tree.mjs, props/tree_carry.mjs).
//
//   name                          "husband"
//   HEIGHT                        his height, metres (husband/size.mjs)
//   gait, poseRates               his body's limits (see v4/README.md, Actors)
//   start([x, z, heading]) -> me  in the driver's seat (`riding`)
//   tasks                         drive, "opens the cab door", "turns to", walk,
//                                 and the tree's (below)
//   UNLOADS_THE_TREE              his routine for the tree's first eight (directions)
//   BRISK, quickness(direction)   how much quicker than his usual he does them
//   holdsTree(me, tree)           his cast's hook: his hands on the tree he
//                                 holds, written by the sim each frame
//                                 (husband/hands.mjs)
//   standing(me, view)            catching his breath
//
// His state, `me`: { x, z, heading, speed, yaw, odometer, riding, pose }.
// His tasks write nothing on `me` themselves; the sim moves him, and
// clears `riding` when a decision says `dismount`. His pose numbers, which
// draw/figures.mjs gives his robot rig (draw/robot/rig.mjs):
//
//   hip        his hips' height, art units (100 to the metre, before his scale)
//   lean       his upper body bent forward at the hip, radians
//   droop      his antenna drooping, 0 up .. 1 down
//   hands      1 his hands held where h0 and h1 say; 0 hanging, swinging as he walks
//   h0x h0y h0s  his left hand: forward, up (negative is up), side (positive
//              to his right), art units in his own frame
//   h1x h1y h1s  his right hand, the same
//   h0w h1w    how far each arm wraps out and over what its hand holds, 0 to 1
//
// The tree. He has taken trees off this truck before, and every move is the
// efficient one. He never moves the tree himself: a decision's `grip` and
// `release` are applied by the sim, the tree is placed from his grip
// (props/tree_carry.mjs carryTree), and then his hands on it. Steps 1 to 8
// (UNLOADS_THE_TREE) go BRISK times as quick as the rest of him. In order:
//   1. "steps up to the tailgate": down the truck's side, eyes on the tree,
//      to just behind the bed's end by its tip, so it is on his right (he
//      is right-handed); he faces along it.
//   2. "takes hold of the tree": he bends in, turned toward it, and grips
//      it near its tip where it lies.
//   3. "nudges its tip over": toward his strong side, so it swings round on
//      its butt in the bed.
//   4. "draws it out": he backs off at a slant, the tree trailing after his
//      hands across the bed's end, until its centre of gravity is just
//      inside it; there he lets go, and it lies safe on the bed.
//   5. "steps to its middle": he straightens and steps round beside its
//      middle, right up against it, clear of the truck, facing its butt.
//   6. "lifts it": he bends again and hooks his strong arm over it, the hand
//      under its far side, his other hand on its near side (the bed still
//      bearing it); then he lifts it clear of the bed's floor, level.
//   7. "backs it out": straight back, till it is clear of the truck (the
//      event "the tree is off the truck").
//   8. "tucks it under his arm": out to his side, his other hand letting go,
//      then back under his strong arm (his arm outside it, the forearm
//      under it), where it hides only his torso.
//   9. "carries it": to `to`, slower and turning slower (CARRYING).
//  10. "sets it down": bending, he lowers it, tipped as it will lie, till
//      it touches the ground, and lets go; he glances at the dog, then
//      back down the road.
// A direction's `quick` makes him that many times as quick (quickness).
// Along the way he glances at the dog and down the road
// (husband/glances.mjs), never at the camera.

import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { easedMove, arrived } from "../pace/eased_move.mjs";
import { walkBetween } from "../world/places.mjs";
import { findWay, clearWay } from "../world/ways.mjs";
import { middle } from "../props/truck.mjs";
import { steer } from "../props/truck_turn.mjs";
import { LENGTH, TREE_HALF, CG_FROM_BASE, WIDEST, radiusOf, restOn } from "../props/tree.mjs";
import { gripWhereItIs, cgInside, EDGE_MARGIN, offTruck, tailgateSpot, besideMiddle, CG_AHEAD } from "../props/tree_carry.mjs";
import { SIZE as TRUCK } from "../props/truck.mjs";
import { SIZE } from "../world/robot_body.mjs";
import { SCALE } from "./husband/size.mjs";
import { handsOn, hanging, STRONG, UNDER_ARM, PULLING, LIFTING, SETTING, UNDER_ARM_HANDS, SQUASH } from "./husband/hands.mjs";
import { looks, eyesOn } from "./husband/glances.mjs";

export const name = "husband";
// How he unloads the tree from the truck's bed, his routine as a call
// sheet's directions, from wherever he stands behind the truck.
export const UNLOADS_THE_TREE = [
  { do: "steps up to the tailgate" },
  { do: "takes hold of the tree" },
  { do: "nudges its tip over" },
  { do: "draws it out" },
  { do: "steps to its middle" },
  { do: "lifts it" },
  { do: "backs it out" },
  { do: "tucks it under his arm" },
];
export { HEIGHT } from "./husband/size.mjs";
export { holdsTree } from "./husband/hands.mjs";
// On foot: m/s/s, and radians a second (and a second squared) for turning.
export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
// He is quick, and strong: brisk on foot, and not much slower with the tree.
// His gait while he has hold of the tree.
const CARRYING = { accel: 1.3, decel: 1.8, yawRate: 1.4, yawAccel: 5 };
// His top speeds, m/s: walking, carrying the tree, backing with it.
const WALK_SPEED = 1.5, CARRY_SPEED = 1.0, BACKING_SPEED = 0.5;
// How fast each pose number may change, a second (units as above).
export const poseRates = { hip: 25, lean: 0.7, twist: 0.8, headTurn: 3, headTilt: 2, h0x: 999, h0y: 999, h0s: 999, h0w: 99, h1x: 999, h1y: 999, h1s: 999, h1w: 99, h0free: 99, h1free: 99, h0ex: 99, h0ey: 99, h0es: 99, h1ex: 99, h1ey: 99, h1es: 99, droop: 1.5, hands: 99 };
// His hands are moved by his tasks, together, along one line at a time
// (movesHands): their pose numbers follow at once.

// His head straight on his shoulders (a glance turns it: husband/glances.mjs).
const HEAD_FORWARD = { headTurn: 0, headTilt: 0 };
// Standing straight.
const UPRIGHT = { hip: 52, lean: 0, twist: 0, droop: 0, ...HEAD_FORWARD };
// Knees bent and leaning in over the tailgate, to reach into the bed.
// His shoulders turned toward the tree on his strong side.
const REACHING = { hip: 38, lean: 0.5, twist: STRONG * 0.45, droop: 0, ...HEAD_FORWARD };
// Standing with it lifted out ahead of him, his shoulders still turned to it.
const LIFTED = { hip: 52, lean: 0, twist: STRONG * 0.2, droop: 0, ...HEAD_FORWARD };
// Holding it up with his other hand while his strong arm goes over it, his
// shoulders turned well round to it.
const REGRIPPING = { ...LIFTED, twist: STRONG * 0.5 };
// He takes the tree this far in from its tip, where there is trunk to hold, metres.
const TIP_HOLD = 0.3;
// How fast his hands move round the bundle to a new hold (contact units a
// second), and how fast that may change.
const REGRIP = { top: 2.0, accel: 6.0 };
// How fast his free hands move, his units a second (about 1.2 m/s), and
// how fast that may change (about 4 m/s/s).
const FREE_HANDS = { top: 90, accel: 300 };
// At the tailgate he stands to the side of the tree's axis by his half width, the
// bundle's radius beside him (CG_AHEAD behind its centre of gravity, as
// he lifts it) and 6 cm (his shoulders turn toward it), so it is on his
// strong side and clear of him, metres.
const ASIDE = (SIZE.width / 2) * (SCALE / 100) + radiusOf(CG_FROM_BASE + CG_AHEAD) + 0.08;
// He lifts it till its axis is this high: its widest tier 15 cm clear of
// the bed's floor, metres.
const LIFT_Y = TRUCK.bedFloor + WIDEST + 0.15;
// At the tailgate, by its tip, he stands this far to the side of the tree's axis, metres.
const BY_THE_TIP = 0.3;
// Where he stands to take hold of the tree, he stands within this of the
// spot, metres: his reach to it depends on it.
const EXACT = 0.02;
// He nudges its tip over this far, metres, and draws it out at this slant
// from the truck's line, radians.
const NUDGE = 0.12, SLANT = 0.6;
// How fast he moves the tree in his hands, m/s, and how fast that may change, m/s/s.
const HANDLING = { top: 0.6, accel: 1.5 };
// The director's artistic liberty: a direction may say he goes at `quick`
// times his usual quickness, so the story moves and the approximate
// physics isn't watched too closely; he is strong and nimble. Taking the
// tree off the truck (UNLOADS_THE_TREE) he is BRISK times as quick again.
// At q times, his speeds go up q times and his accelerations q squared, so
// each move keeps its shape and takes 1/q of the time.
export const BRISK = 1.3;
// How many times his usual quickness he does a direction ({ do, quick }) at.
export const quickness = (direction) => (direction?.quick ?? 1) * (UNLOADS_THE_TREE.some((d) => d.do === direction?.do) ? BRISK : 1);
const scaled = (limits, q) => Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, v * (/accel|decel/i.test(k) ? q * q : q)]));
// Backing with it, he brakes at this rate, m/s/s.
const STOPPING = 1.2;
// His limits at q times his usual quickness.
const LIMITS = new Map();
function limitsAt(q) {
  if (!LIMITS.has(q)) LIMITS.set(q, {
    walk: WALK_SPEED * q, carry: CARRY_SPEED * q, backing: BACKING_SPEED * q, stopping: STOPPING * q * q,
    gait: scaled(gait, q), carrying: scaled(CARRYING, q), hands: scaled(FREE_HANDS, q), handling: scaled(HANDLING, q), regrip: scaled(REGRIP, q),
    poseRates: scaled(poseRates, q),
  });
  return LIMITS.get(q);
}
// He sets it down a little ahead of where he carries it, in front of his
// knees, metres; lowering it, he lowers it at SETTING_RATE, m/s.
const SET_AHEAD = 0.25, SETTING_RATE = 0.45;
// Bent forward, his knees bent, the tree lowered all the way (he bends
// as he lowers it).
const LOWERED = { hip: 22, lean: 0.75, twist: 0, droop: 0, ...HEAD_FORWARD };
// Hunched over, hands on his knees, antenna half drooped: tired.
const HUNCHED = { hip: 42, lean: 0.45, twist: 0, droop: 0.5, ...HEAD_FORWARD };
const HUNCHED_HANDS = { h0x: 14, h0y: -36, h0s: -10, h0w: 0, h1x: 18, h1y: -34, h1s: 10, h1w: 0 };
// His hands empty: hanging, from where his shoulders are.
const empty = (pose) => ({ hands: 0, ...hanging(pose) });
// Has his body come to `body`'s hips, lean and twist?
const bent = (pose, body) => ["hip", "lean", "twist"].every((k) => Math.abs((pose[k] ?? 0) - body[k]) < 1e-9);
const HAND_KEYS = ["h0x", "h0y", "h0s", "h0w", "h1x", "h1y", "h1s", "h1w"];
// (h0free, h1free: set at once, with the hand already where it hangs.)
// His hands moved together from where they are to `target` (pose numbers),
// along one line, easing in and out; `mem` holds the move.
function movesHands(mem, pose, target, rate = FREE_HANDS) {
  const v = easedMove(mem, HAND_KEYS.map((k) => pose[k]), HAND_KEYS.map((k) => target[k]), rate.top, rate.accel);
  return { hands: 1, h0free: 0, h1free: 0, h0ex: null, h1ex: null, ...Object.fromEntries(HAND_KEYS.map((k, i) => [k, v[i]])) };
}
// The same, reaching: out in front of him first (halfway across, as far
// forward as the further end), then in to `target`, so a hand crossing his middle passes in
// front of him, not through him.
function reachesHands(mem, pose, target, rate = FREE_HANDS) {
  // Halfway, but as far forward as the further end, less a little (never
  // further out than either end).
  mem.via = mem.via ?? Object.fromEntries(HAND_KEYS.map((k) => [k, k.endsWith("x") ? Math.max(pose[k], target[k]) - 0.15 * Math.abs(pose[k] - target[k]) : (pose[k] + target[k]) / 2]));
  mem.first = mem.first ?? {}; mem.then = mem.then ?? {};
  if (!arrived(mem.first)) return movesHands(mem.first, pose, mem.via, rate);
  return movesHands(mem.then, pose, target, rate);
}
const reached = (mem) => !!mem.then && arrived(mem.then);

// His standing order: never step on the dog lying down (a dog on his feet
// keeps out of his way himself). He may pass close: his way goes round the
// dog with a little room for his feet, and more for the tree he carries;
// and it goes between the dog and the truck, never round the dog's far
// side (a fence from the dog straight away from the truck). Each frame,
// if the way to his next point (`mem.points[mem.leg]`) is blocked, he
// replaces the rest of `mem.points` with a way round (world/ways.mjs).
// Distances in metres: the dog's radius, the room he leaves walking and
// carrying, the fence's length.
const DOG = { r: 0.4, clear: 0.4, carrying: 0.8, fence: 4 };
function minding(me, view, mem) {
  const d = view.world.actors.dog;
  if (!d?.down) return;
  const clear = view.world.tree.held === name ? DOG.carrying : DOG.clear;
  const t = middle(view.world.truck), away = [d.x - t[0], d.z - t[2]], len = Math.hypot(away[0], away[1]) || 1;
  const fence = { a: [d.x, d.z], b: [d.x + (away[0] / len) * DOG.fence, d.z + (away[1] / len) * DOG.fence] };
  const obs = [{ circle: { c: [d.x, d.z], r: DOG.r }, clear }, { segment: fence, clear }], here = [me.x, me.z];
  const pts = mem.points, leg = Math.min(mem.leg ?? 0, pts.length - 1);
  if (clearWay(here, pts[leg], obs)) return;
  mem.points = [...findWay(here, pts[leg], obs), ...pts.slice(leg + 1)]; mem.leg = 0;
}

// `at`: [x, z, heading]. He starts in the cab, his hands hanging; the sim
// keeps him in his seat while he rides (props/truck.mjs carryRider).
export function start(at) {
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, pose: { ...UPRIGHT, hands: 0, ...hanging(UPRIGHT) } };
}

export const tasks = {
  // He drives in and parks; the engine cuts, and it's heard in the house.
  drive(me, view, s, mem) {
    const out = steer(view.world.truck, mem);
    return { drive: { speed: out.speed, curvature: out.curvature }, done: out.parked, keep: true,
      sounds: out.parked ? [{ name: "the truck stops", at: [me.x, me.z], loud: true }] : [] };
  },
  // Engine off, he sits 0.8 s, then opens his door and gets out
  // (`dismount`): the clunk is heard indoors.
  "opens the cab door"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const done = view.t - mem.since > 0.8;
    return { drive: { speed: 0, curvature: 0 }, dismount: done, sounds: done ? [{ name: "the truck door", at: [me.x, me.z], loud: true }] : [], done, keep: true };
  },
  // He turns on the spot to face `heading` (radians).
  "turns to"(me, view, s) {
    return { walk: { speed: 0, heading: s.heading }, pose: { ...UPRIGHT, ...empty(me.pose) }, done: turnedTo(me, s.heading, 0.05, 0.1) };
  },
  // He walks `from` one spot `to` another along the lot's walks
  // (world/places.mjs walkBetween), or along `points` if given, minding the
  // dog; `looking` at something on the way ("tree"), if given.
  walk(me, view, s, mem, L) {
    mem.points = mem.points ?? (s.points ?? walkBetween(s.from, s.to));
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, L.walk, L.gait), eyes = s.looking ? eyesOn(me, view, s.looking) : { headTurn: 0, headTilt: 0 };
    return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose), ...eyes }, done: out.done };
  },
  // His eyes on the tree, up to just behind the bed's end, the tree's axis
  // BY_THE_TIP on his strong side,
  // then he faces along the truck.
  "steps up to the tailgate"(me, view, s, mem, L) {
    const t = view.world.truck;
    if (!mem.there) {
      mem.points = mem.points ?? [tailgateSpot(t, -STRONG * BY_THE_TIP)];
      const out = followPath(me, mem.points, mem, L.walk, L.gait, 0, EXACT);
      if (!out.done) return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose), ...eyesOn(me, view, "tree") } };
      mem.there = true;
    }
    return { walk: { speed: 0, heading: t.heading }, pose: { ...UPRIGHT, ...empty(me.pose), ...eyesOn(me, view, "tree") }, done: turnedTo(me, t.heading, 0.01, 0.05) };
  },
  // He bends in over the tailgate, and his hands go to the tree near its
  // tip, both over the trunk; there, he grips it
  // where it lies, and it stays in the bed.
  "takes hold of the tree"(me, view, s, mem, L) {
    const tr = view.world.tree, station = LENGTH - TIP_HOLD, stay = { walk: { speed: 0, heading: me.heading } };
    if (!bent(me.pose, REACHING)) return { ...stay, pose: { ...REACHING, ...empty(me.pose) } };
    mem.reach = mem.reach ?? {};
    const hands = reachesHands(mem.reach, me.pose, handsOn(me, tr, station, PULLING), L.hands);
    if (!reached(mem.reach)) return { ...stay, pose: { ...REACHING, ...hands } };
    return { ...stay, pose: REACHING, grip: { by: name, at: gripWhereItIs(tr, me, station, PULLING), onBed: true }, done: true, keep: true };
  },
  // Still bent to it, he nudges its tip over toward his strong side, so it
  // swings round on its butt in the bed: it will come out at a slant.
  "nudges its tip over"(me, view, s, mem, L) {
    const g = view.world.tree.grip;
    mem.nudge = mem.nudge ?? {};
    const hold = easedMove(mem.nudge, g.hold, [g.hold[0], g.hold[1], g.hold[2] + STRONG * NUDGE], L.handling.top, L.handling.accel);
    return { walk: { speed: 0, heading: me.heading }, gait: L.carrying, pose: REACHING, grip: { by: name, at: { ...g, hold }, onBed: true }, done: arrived(mem.nudge) };
  },
  // He backs off at a slant, away from his strong side, drawing it out
  // after him across the bed's end, braking to a stop as its centre of
  // gravity comes just inside the bed's end; there he lets go.
  "draws it out"(me, view, s, mem, L) {
    const t = view.world.truck, left = cgInside(view.world.tree, t) - EDGE_MARGIN;
    const speed = left > 0.003 ? -Math.min(L.backing, Math.sqrt(2 * L.stopping * left)) : 0;
    const done = left <= 0.003 && Math.abs(me.speed) < 0.02;
    return { walk: { speed, heading: t.heading - STRONG * SLANT }, gait: L.carrying, pose: REACHING, release: done, done, keep: true };
  },
  // Letting it lie, he straightens, his hands coming back to his sides,
  // and steps round beside its middle, clear of the truck, right up
  // against it (where it will sit under his arm, unsqueezed), facing along
  // it toward its butt, so it is on his strong side.
  "steps to its middle"(me, view, s, mem, L) {
    const tr = view.world.tree, stay = { walk: { speed: 0, heading: me.heading }, gait: L.carrying };
    // His hands first, out in front and down to his sides; then he straightens.
    mem.drop = mem.drop ?? {};
    if (!reached(mem.drop)) return { ...stay, pose: { ...REACHING, ...reachesHands(mem.drop, me.pose, hanging(REACHING), L.hands) } };
    if (!bent(me.pose, UPRIGHT)) return { ...stay, pose: { ...UPRIGHT, ...empty(me.pose) } };
    mem.points = mem.points ?? [besideMiddle(tr, view.world.truck, -(UNDER_ARM[2] + STRONG * SQUASH))];
    const out = followPath(me, mem.points, mem, L.walk, L.gait, 0, EXACT);
    if (!out.done) return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose), ...eyesOn(me, view, "tree") } };
    return { walk: { speed: 0, heading: tr.heading }, pose: { ...UPRIGHT, ...empty(me.pose), ...eyesOn(me, view, "tree") }, done: turnedTo(me, tr.heading, 0.01, 0.05) };
  },

  // He bends in again, hooks his strong arm over it, the hand under its far
  // side, his other hand on its near side, either side of its centre of
  // gravity, and grips it there (the bed still bearing it); then he lifts it straight up, clear of
  // the bed's floor and level.
  "lifts it"(me, view, s, mem, L) {
    const tr = view.world.tree, stay = { walk: { speed: 0, heading: me.heading }, gait: L.carrying };
    if (!tr.held) {
      if (!bent(me.pose, REACHING)) return { ...stay, pose: { ...REACHING, ...empty(me.pose) } };
      mem.reach = mem.reach ?? {};
      const hands = reachesHands(mem.reach, me.pose, handsOn(me, tr, CG_FROM_BASE, LIFTING), L.hands);
      if (!reached(mem.reach)) return { ...stay, pose: { ...REACHING, ...hands } };
      return { ...stay, pose: REACHING, grip: { by: name, at: gripWhereItIs(tr, me, CG_FROM_BASE, LIFTING) } };
    }
    mem.up = mem.up ?? {};
    const g = tr.grip, [f, u, side, pitch] = easedMove(mem.up, [...g.hold, g.pitch], [g.hold[0], LIFT_Y, g.hold[2], 0], L.handling.top, L.handling.accel);
    return { ...stay, pose: LIFTED, grip: { by: name, at: { ...g, hold: [f, u, side], pitch } }, done: arrived(mem.up) };
  },
  // Straight back with it till it is clear of the truck; then it is off
  // the truck, for all to see.
  "backs it out"(me, view, s, mem, L) {
    const off = offTruck(view.world.tree, view.world.truck);
    return { walk: { speed: off ? 0 : -L.backing, heading: me.heading }, gait: L.carrying, pose: { ...LIFTED, ...looks(me, view) },
      done: off, keep: true, events: off ? [{ name: "the tree is off the truck" }] : [] };
  },
  // He brings it back along his strong side till its centre of gravity is
  // beside his ribs, tucked under his strong arm: the arm over it, clamping
  // it, the hand under it; his other hand lets go. Before he turns with it,
  // he glances at the dog: where is it?
  "tucks it under his arm"(me, view, s, mem, L) {
    const g = view.world.tree.grip, why = mem.out ? null : "dog";
    mem.out = mem.out ?? {}; mem.back = mem.back ?? {}; mem.hands = mem.hands ?? {};
    // Out to his side first, his other hand letting go; only then does it
    // come back along his side, so it never touches his front and never
    // traps a hand against him.
    // His arm is hooked over it already (he lifted it so): his other hand lets go.
    const contacts = easedMove(mem.hands, g.contacts, UNDER_ARM_HANDS, L.regrip.top, L.regrip.accel), regripped = arrived(mem.hands);
    const out = arrived(mem.out) ? g.hold : easedMove(mem.out, g.hold, [Math.min(g.hold[0], 0.25), g.hold[1], UNDER_ARM[2] + STRONG * SQUASH], L.handling.top, L.handling.accel);
    const hold = arrived(mem.out) && regripped ? easedMove(mem.back, g.hold, UNDER_ARM, L.handling.top, L.handling.accel) : out;
    // His shoulders stay turned to it till his other hand has let go.
    return { walk: { speed: 0, heading: me.heading }, gait: L.carrying, pose: { ...(regripped ? UPRIGHT : REGRIPPING), ...looks(me, view, why) }, grip: { by: name, at: { ...g, hold, contacts } }, done: arrived(mem.back) && arrived(mem.hands) };
  },
  // Carrying it to `to` ([x, z]), slower and turning slower; it swings round
  // with him, minding the dog. Setting off, he glances down the road.
  "carries it"(me, view, s, mem, L) {
    const why = mem.points ? null : "road";
    mem.points = mem.points ?? [s.to];
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, L.carry, L.carrying);
    return { walk: out, gait: L.carrying, pose: { ...UPRIGHT, ...looks(me, view, why) }, done: out.done };
  },
  // Tired, he bends and lowers it, a little ahead of him (SET_AHEAD), his
  // hands going to its sides, tipping it as it will lie, till it touches
  // the ground; there he lets go. As he starts, it can be seen going down
  // (the event "the tree goes down"), and he glances at the dog; that
  // glance over, he glances back down the road, once.
  "sets it down"(me, view, s, mem) {
    const tr = view.world.tree, g = tr.grip, events = mem.started ? [] : [{ name: "the tree goes down" }];
    let why = null;
    if (!mem.started) why = "dog";
    else if (!mem.road && view.t >= (me.glance?.until ?? 0)) { mem.road = true; why = "road"; }
    mem.started = true; mem.hold = mem.hold ?? {}; mem.hands = mem.hands ?? {};
    if (!mem.to) {
      const rest = restOn(tr, () => 0), k = TREE_HALF - g.station;
      // Easing his clamp as he lowers it, it comes out from his ribs (SQUASH).
      mem.to = [g.hold[0] + SET_AHEAD, rest.y + k * Math.sin(rest.pitch) + 0.005, g.hold[2] + STRONG * SQUASH, rest.pitch];
    }
    const [f, u, side, pitch] = easedMove(mem.hold, [...g.hold, g.pitch], mem.to, SETTING_RATE, HANDLING.accel);
    const contacts = easedMove(mem.hands, g.contacts, SETTING, REGRIP.top * 0.6, REGRIP.accel), low = arrived(mem.hold) && arrived(mem.hands);
    const k = (mem.hold.line.from[1] - u) / (mem.hold.line.from[1] - mem.to[1]), bent = { hip: UPRIGHT.hip + (LOWERED.hip - UPRIGHT.hip) * k, lean: LOWERED.lean * k, twist: 0, droop: 0, ...HEAD_FORWARD };
    return { events, walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: { ...bent, ...looks(me, view, why) }, grip: { by: name, at: { ...g, hold: [f, u, side], pitch, contacts } }, release: low, done: low, keep: true };
  },
  // Hunched over it, his hands to his knees, catching his breath, for `seconds`.
  "hunches over it"(me, view, s, mem) {
    mem.since = mem.since ?? view.t; mem.hands = mem.hands ?? {};
    // His hands to his knees first, then he straightens into a hunch.
    const hands = reachesHands(mem.hands, me.pose, HUNCHED_HANDS), body = reached(mem.hands) ? HUNCHED : { hip: me.pose.hip, lean: me.pose.lean, droop: HUNCHED.droop };
    return { walk: { speed: 0, heading: me.heading }, pose: { ...body, ...hands, ...looks(me, view) }, done: view.t - mem.since > s.seconds, keep: true };
  },
};
// Every task goes at its direction's quickness: it is given his limits
// there (`L`), and they hold for his bending and turning (poseRates) and
// for his gait where the task names none.
for (const [step, task] of Object.entries(tasks)) {
  tasks[step] = (me, view, s, mem) => {
    const L = limitsAt(quickness(s));
    return { gait: L.gait, ...task(me, view, s, mem, L), poseRates: L.poseRates };
  };
}


// With nothing to do: in the cab, he sits; on foot, hunched, catching his
// breath (his hips and lean rise and fall).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  const breath = Math.sin(view.t * 2.2);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...HUNCHED, hip: HUNCHED.hip + 1.2 * breath, lean: HUNCHED.lean + 0.03 * breath, ...looks(me, view) } };
}