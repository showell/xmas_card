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
//   UNLOADS_THE_TREE              his routine for the tree's first seven (directions)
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
//
// The tree. He has taken trees off this truck before, and every move is the
// efficient one. He never moves the tree himself: a decision's `grip` and
// `release` are applied by the sim, the tree is placed from his grip
// (props/tree_carry.mjs carryTree), and then his hands on it. In order:
//   1. "steps up to the tailgate": to just behind the bed's end, a little
//      right of the tree, so it will be on his left; he faces along it.
//   2. "takes hold of the tree": he reaches for it near its tip, and grips
//      it where it lies.
//   3. "draws it out": he backs, sliding it along the bed's floor, until its
//      centre of gravity is just inside the bed's end; there he lets go,
//      and it lies safe on the bed.
//   4. "walks his hands in": he steps back up to the tailgate, his hands
//      sliding along it to its centre of gravity.
//   5. "lifts it": he grips it there and lifts it clear of the bed's floor.
//   6. "backs it out": straight back, till it is clear of the truck (the
//      event "the tree is off the truck").
//   7. "tucks it under his arm": back along his side, against his ribs.
//   8. "carries it": to `to`, slower and turning slower (CARRYING).
//   9. "sets it down": bent, he lowers it to SET_DOWN.y and lets go; it
//      falls the last few centimetres (props/tree.mjs stepTree).

import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { easedMove, arrived } from "../pace/eased_move.mjs";
import { walkBetween } from "../world/places.mjs";
import { findWay, clearWay } from "../world/ways.mjs";
import { middle } from "../props/truck.mjs";
import { steer } from "../props/truck_turn.mjs";
import { LENGTH, CG_FROM_BASE } from "../props/tree.mjs";
import { SET_DOWN, gripWhereItIs, stationNearest, balanceSlid, offTruck, tailgateSpot, inWorld } from "../props/tree_carry.mjs";
import { handsOn, hanging, TUCKED, PULLING, LIFTING, SETTING, TUCKED_HANDS } from "./husband/hands.mjs";

export const name = "husband";
// How he unloads the tree from the truck's bed, his routine as a call
// sheet's directions, from wherever he stands behind the truck.
export const UNLOADS_THE_TREE = [
  { do: "steps up to the tailgate" },
  { do: "takes hold of the tree" },
  { do: "draws it out" },
  { do: "walks his hands in" },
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
export const poseRates = { hip: 25, lean: 0.7, h0x: 80, h0y: 80, h0s: 80, h0w: 2, h1x: 80, h1y: 80, h1s: 80, h1w: 2, droop: 1.5, hands: 99 };

// Standing straight.
const UPRIGHT = { hip: 52, lean: 0, droop: 0 };
// Knees bent and leaning in over the tailgate, to reach into the bed.
const REACHING = { hip: 38, lean: 0.5, droop: 0 };
// He takes the tree this far in from its tip, where there is trunk to hold, metres.
const TIP_HOLD = 0.45;
// How fast his hands move round the bundle to a new hold (contact units a
// second), and how fast that may change.
const REGRIP = { top: 1.2, accel: 4.0 };
// At the tailgate he stands this far right of the tree's axis, so it is on
// his left and both hands reach it, metres.
const ASIDE = 0.36;
// He lifts it till its axis is this high, its butt clear of the bed's floor, metres.
const LIFT_Y = 0.95;
// How fast he moves the tree in his hands, m/s, and how fast that may change, m/s/s.
const HANDLING = { top: 0.6, accel: 1.5 };
// He sets it down a little ahead of where he carries it, in front of his
// knees, metres.
const SET_AHEAD = 0.25;
// Bent forward, his knees bent, the tree lowered all the way (he bends
// as he lowers it).
const LOWERED = { hip: 30, lean: 0.7, droop: 0 };
// Hunched over, hands low, antenna half drooped: tired.
const HUNCHED = { hip: 42, lean: 0.45, hands: 1, h0x: 14, h0y: -36, h0s: -10, h0w: 0, h1x: 18, h1y: -34, h1s: 10, h1w: 0, droop: 0.5 };
// His hands empty: hanging, from where his shoulders are.
const empty = (pose) => ({ hands: 0, ...hanging(pose) });
// Have his hands come to `target` (pose numbers)?
const handsAt = (pose, target) => pose.hands === 1 && ["h0x", "h0y", "h0s", "h0w", "h1x", "h1y", "h1s", "h1w"].every((k) => Math.abs(pose[k] - target[k]) < 1e-9);
// The station his hands are at, reaching along the tree as he stands:
// the point of it nearest just ahead of him, from its tip hold in to its
// centre of gravity.
const handsStation = (me, tr) => Math.max(CG_FROM_BASE, Math.min(LENGTH - TIP_HOLD, stationNearest(tr, inWorld(me, [TUCKED[0] + 0.4, 0, 0]))));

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
  // (world/places.mjs walkBetween), or along `points` if given, minding the dog.
  walk(me, view, s, mem) {
    mem.points = mem.points ?? (s.points ?? walkBetween(s.from, s.to));
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, WALK_SPEED, gait);
    return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose) }, done: out.done };
  },
  // Up to just behind the bed's end, the tree's axis ASIDE on his left,
  // then he faces along the truck.
  "steps up to the tailgate"(me, view, s, mem) {
    const t = view.world.truck;
    if (!mem.there) {
      mem.points = mem.points ?? [tailgateSpot(t, ASIDE)];
      const out = followPath(me, mem.points, mem, WALK_SPEED, gait);
      if (!out.done) return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose) } };
      mem.there = true;
    }
    return { walk: { speed: 0, heading: t.heading }, pose: { ...UPRIGHT, ...empty(me.pose) }, done: turnedTo(me, t.heading, 0.01, 0.05) };
  },
  // Leaning in, his hands go to the tree near its tip, one over the trunk
  // and one on its near side; there, he grips it where it lies, and it
  // stays in the bed.
  "takes hold of the tree"(me, view) {
    const tr = view.world.tree, station = LENGTH - TIP_HOLD, reach = handsOn(me, tr, station, PULLING);
    if (!handsAt(me.pose, reach) || Math.abs(me.pose.lean - REACHING.lean) > 1e-9) return { walk: { speed: 0, heading: me.heading }, pose: { ...REACHING, ...reach } };
    return { walk: { speed: 0, heading: me.heading }, grip: { by: name, at: gripWhereItIs(tr, me, station, PULLING), onBed: true }, done: true, keep: true };
  },
  // He backs, sliding it along the bed's floor, braking to a stop as its
  // centre of gravity comes just inside the bed's end; there he lets go.
  "draws it out"(me, view) {
    const left = balanceSlid() - view.world.tree.slid;
    const speed = left > 0.003 ? -Math.min(BACKING_SPEED, Math.sqrt(2 * 1.2 * left)) : 0;
    const done = left <= 0.003 && Math.abs(me.speed) < 0.02;
    return { walk: { speed, heading: me.heading }, gait: CARRYING, pose: REACHING, release: done, done, keep: true };
  },
  // Back up to the tailgate; his hands slide along the tree, where it lies,
  // in to its centre of gravity.
  "walks his hands in"(me, view, s, mem) {
    const tr = view.world.tree, t = view.world.truck;
    mem.points = mem.points ?? [tailgateSpot(t, ASIDE)];
    const out = followPath(me, mem.points, mem, BACKING_SPEED, CARRYING);
    return { walk: { ...out, heading: t.heading }, gait: CARRYING, pose: { ...REACHING, ...handsOn(me, tr, handsStation(me, tr), PULLING) }, done: out.done };
  },
  // He takes hold at his hands, by its centre of gravity; his hands go
  // under it, either side of the centre of gravity; and he lifts it
  // straight up, level and clear of the bed's floor.
  "lifts it"(me, view, s, mem) {
    const tr = view.world.tree, stay = { walk: { speed: 0, heading: me.heading }, gait: CARRYING };
    if (!tr.held) return { ...stay, pose: REACHING, grip: { by: name, at: gripWhereItIs(tr, me, handsStation(me, tr), PULLING), onBed: true } };
    mem.under = mem.under ?? {};
    if (!arrived(mem.under)) {
      const contacts = easedMove(mem.under, tr.grip.contacts, LIFTING, REGRIP.top, REGRIP.accel);
      return { ...stay, pose: REACHING, grip: { by: name, at: { ...tr.grip, contacts }, onBed: true } };
    }
    mem.up = mem.up ?? {};
    const g = tr.grip, [f, u, side, pitch] = easedMove(mem.up, [...g.hold, g.pitch], [g.hold[0], LIFT_Y, g.hold[2], 0], HANDLING.top, HANDLING.accel);
    return { ...stay, pose: UPRIGHT, grip: { by: name, at: { ...g, hold: [f, u, side], pitch } }, done: arrived(mem.up) };
  },
  // Straight back with it till it is clear of the truck; then it is off
  // the truck, for all to see.
  "backs it out"(me, view) {
    const off = offTruck(view.world.tree, view.world.truck);
    return { walk: { speed: off ? 0 : -BACKING_SPEED, heading: me.heading }, gait: CARRYING, pose: UPRIGHT,
      done: off, keep: true, events: off ? [{ name: "the tree is off the truck" }] : [] };
  },
  // He draws it back along his side till its centre of gravity is beside
  // him, tucked under his left arm, his left arm over it and his right hand
  // steadying it ahead.
  "tucks it under his arm"(me, view, s, mem) {
    const g = view.world.tree.grip;
    mem.out = mem.out ?? {}; mem.back = mem.back ?? {}; mem.hands = mem.hands ?? {};
    // Out to his side first, then back along it, so it never touches his front.
    const out = arrived(mem.out) ? null : easedMove(mem.out, g.hold, [g.hold[0], TUCKED[1], TUCKED[2]], HANDLING.top, HANDLING.accel);
    const hold = out ?? easedMove(mem.back, g.hold, TUCKED, HANDLING.top, HANDLING.accel), contacts = easedMove(mem.hands, g.contacts, TUCKED_HANDS, REGRIP.top, REGRIP.accel);
    return { walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: UPRIGHT, grip: { by: name, at: { ...g, hold, contacts } }, done: arrived(mem.back) && arrived(mem.hands) };
  },
  // Carrying it to `to` ([x, z]), slower and turning slower; it swings round
  // with him, minding the dog.
  "carries it"(me, view, s, mem) {
    mem.points = mem.points ?? [s.to];
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, CARRY_SPEED, CARRYING);
    return { walk: out, gait: CARRYING, pose: UPRIGHT, done: out.done };
  },
  // Tired, he bends and lowers it, a little ahead of him (SET_AHEAD), his
  // hands going to its sides; near the ground (SET_DOWN.y) he lets go. As he
  // starts, it can be seen going down (the event "the tree goes down").
  "sets it down"(me, view, s, mem) {
    const g = view.world.tree.grip, events = mem.started ? [] : [{ name: "the tree goes down" }];
    mem.started = true; mem.hold = mem.hold ?? {}; mem.hands = mem.hands ?? {};
    const hold = easedMove(mem.hold, g.hold, [g.hold[0] + SET_AHEAD, SET_DOWN.y, g.hold[2]], SET_DOWN.rate, HANDLING.accel);
    const contacts = easedMove(mem.hands, g.contacts, SETTING, REGRIP.top * 0.6, REGRIP.accel), low = arrived(mem.hold) && arrived(mem.hands);
    const L = mem.hold.line, k = (L.from[1] - hold[1]) / (L.from[1] - SET_DOWN.y), bent = { hip: UPRIGHT.hip + (LOWERED.hip - UPRIGHT.hip) * k, lean: LOWERED.lean * k, droop: 0 };
    return { events, walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: bent, grip: { by: name, at: { ...g, hold, contacts } }, release: low, done: low, keep: true };
  },

  // Hunched over it, catching his breath, for `seconds`.
  "hunches over it"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    return { walk: { speed: 0, heading: me.heading }, pose: HUNCHED, done: view.t - mem.since > s.seconds, keep: true };
  },
};

// With nothing to do: in the cab, he sits; on foot, hunched, catching his
// breath (his hips and lean rise and fall).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  const breath = Math.sin(view.t * 2.2);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...HUNCHED, hip: HUNCHED.hip + 1.2 * breath, lean: HUNCHED.lean + 0.03 * breath } };
}
