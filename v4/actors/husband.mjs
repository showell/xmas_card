// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (scenes/arrival.mjs) says what to do and when; this says
// how his body does it, frame by frame. He reads the world as it is (where
// the tree is, where his hands are) and chooses, every frame. How he drives
// in is the truck's (props/truck_turn.mjs); the tree's state and the rules
// for carrying it are the tree's (props/tree.mjs, props/tree_carry.mjs).
//
//   name                          "husband"
//   HEIGHT                        his height, metres
//   gait, poseRates               his body's limits (see v4/README.md, Actors)
//   start([x, z, heading]) -> me  in the driver's seat (`riding`)
//   tasks                         drive, "opens the cab door", "turns to", walk,
//                                 and the tree's: "takes hold of the tree",
//                                 "draws it out", "hauls it in and lifts it",
//                                 "carries it", "sets it down", "hunches over it"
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
// The tree, today. He never moves the tree himself: a decision's `grip`
// (take hold, at this grip), `gripRates` (ease the grip toward a target) and
// `release` (let go) are applied by the sim to `world.tree`, and the tree
// follows his hands in step 6 (props/tree_carry.mjs carryTree). In order:
//   1. "takes hold of the tree": his hands go out (REACHING_HANDS); once
//      there, he grips it where it lies (gripWhereItIs), so it doesn't jump
//      and is out of the bed.
//   2. "draws it out": he backs `metres` along his heading; the grip is
//      unchanged, so the tree slides back with him.
//   3. "hauls it in and lifts it": standing, the grip eases to the carrying
//      hold (tree_carry.mjs CARRY, at HAUL_RATES); done when it is exactly there.
//   4. "carries it": he walks to `to` with the tree in that hold, slower and
//      turning slower (CARRYING).
//   5. "sets it down": the grip's height eases down to SET_DOWN.y, and there
//      he lets go; the tree falls the last few centimetres (props/tree.mjs stepTree).
// His hands' pose numbers are set by each task on their own; nothing ties
// them to the grip, so the drawn hands and the tree agree only because the
// two sets of numbers were chosen to match.

import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { walkBetween } from "../world/places.mjs";
import { findWay, clearWay } from "../world/ways.mjs";
import { middle } from "../props/truck.mjs";
import { steer } from "../props/truck_turn.mjs";
import { CARRY, HAUL_RATES, SET_DOWN, gripWhereItIs } from "../props/tree_carry.mjs";

export const name = "husband";
// He is cast big: about 2.1 m (his drawing's scale is draw/figures.mjs ROBOT_SCALE).
export const HEIGHT = 2.1;
// On foot: m/s/s, and radians a second (and a second squared) for turning.
export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
// He is quick, and strong: brisk on foot, and not much slower with the tree.
// His gait while he has hold of the tree.
const CARRYING = { accel: 1.3, decel: 1.8, yawRate: 1.4, yawAccel: 5 };
// His top speeds, m/s: walking, carrying the tree, backing out with it.
const WALK_SPEED = 1.5, CARRY_SPEED = 1.0, BACKING_SPEED = 0.35;
// How fast each pose number may change, a second (units as above).
export const poseRates = { hip: 25, lean: 0.7, h0x: 120, h0y: 120, h0s: 120, h1x: 120, h1y: 120, h1s: 120, droop: 1.5, hands: 99 };

// Standing straight.
const UPRIGHT = { hip: 52, lean: 0, droop: 0 };
// Both hands out ahead and low, to take hold of the tree's end.
const REACHING_HANDS = { hands: 1, h0x: 32, h0y: -42, h0s: -9, h1x: 28, h1y: -38, h1s: 9 };
// Carrying, the tree is clamped under his left arm at its middle (its
// centre of gravity), along his side, on the side away from the camera.
const CARRY_HANDS = { hands: 1, h0x: 10, h0y: -64, h0s: -32, h1x: 4, h1y: -60, h1s: -20 };
// Bent forward, hands low, lowering the tree.
const LOWERING = { hip: 40, lean: 0.35, hands: 1, h0x: 32, h0y: -26, h0s: -9, h1x: 28, h1y: -22, h1s: 9 };
// Hunched over, hands low, antenna half drooped: tired.
const HUNCHED = { hip: 42, lean: 0.45, hands: 1, h0x: 14, h0y: -24, h0s: -10, h1x: 18, h1y: -22, h1s: 10, droop: 0.5 };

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
  if (!d.down) return;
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
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, pose: { ...UPRIGHT, hands: 0, h0x: 0, h0y: -40, h0s: -22, h1x: 0, h1y: -40, h1s: 22 } };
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
    return { walk: { speed: 0, heading: s.heading }, pose: { ...UPRIGHT, hands: 0 }, done: turnedTo(me, s.heading, 0.05, 0.1) };
  },
  // He walks `from` one spot `to` another along the lot's walks
  // (world/places.mjs walkBetween), or along `points` if given, minding the dog.
  walk(me, view, s, mem) {
    mem.points = mem.points ?? (s.points ?? walkBetween(s.from, s.to));
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, WALK_SPEED, gait);
    return { walk: out, pose: { ...UPRIGHT, hands: 0 }, done: out.done };
  },
  // Hands out to the tree's near end, then he takes hold of it where it is.
  "takes hold of the tree"(me, view, s, mem) {
    const p = me.pose, reached = Math.abs(p.h0y - REACHING_HANDS.h0y) < 1 && Math.abs(p.h0x - REACHING_HANDS.h0x) < 1 && p.hands === 1;
    if (!reached) return { walk: { speed: 0, heading: me.heading }, pose: { ...UPRIGHT, lean: 0.25, ...REACHING_HANDS } };
    return { walk: { speed: 0, heading: me.heading }, grip: { by: name, at: gripWhereItIs(view.world.tree, me) }, done: true, keep: true };
  },
  // He steps back `metres`, drawing it out of the bed after him, braking
  // to a stop as he gets there.
  "draws it out"(me, view, s, mem) {
    mem.from = mem.from ?? me.odometer;
    const moved = me.odometer - mem.from, left = s.metres - moved;
    return { walk: { speed: left > 0.02 ? -Math.min(BACKING_SPEED, Math.sqrt(2 * 1.2 * left)) : 0, heading: me.heading }, gait: CARRYING,
      pose: { ...UPRIGHT, lean: 0.2, ...REACHING_HANDS }, done: left <= 0.02 && Math.abs(me.speed) < 0.02 };
  },
  // Hand over hand, he hauls it in to the carrying hold and lifts it clear.
  "hauls it in and lifts it"(me, view) {
    const g = view.world.tree.grip, done = Object.keys(CARRY).every((k) => g[k] === CARRY[k]);
    return { walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: { ...UPRIGHT, ...CARRY_HANDS },
      gripRates: { target: CARRY, rates: HAUL_RATES }, done };
  },
  // Carrying it to `to` ([x, z]), slower and turning slower; it swings round
  // with him, minding the dog. As he sets off, the tree is clear of the
  // truck, for all to see (the event "the tree is off the truck").
  "carries it"(me, view, s, mem) {
    const events = mem.points ? [] : [{ name: "the tree is off the truck" }];
    mem.points = mem.points ?? [s.to];
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, CARRY_SPEED, CARRYING);
    return { walk: out, gait: CARRYING, pose: { ...UPRIGHT, ...CARRY_HANDS }, done: out.done, events };
  },
  // Tired, he bends and lowers it; near the ground (SET_DOWN.y) he lets
  // go. As he starts, it can be seen going down (the event "the tree goes
  // down").
  "sets it down"(me, view, s, mem) {
    const g = view.world.tree.grip, low = g.y <= SET_DOWN.y + 1e-3;
    const events = mem.started ? [] : [{ name: "the tree goes down" }];
    mem.started = true;
    return { events, walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: LOWERING,
      gripRates: { target: { y: SET_DOWN.y }, rates: { y: SET_DOWN.rate } }, release: low, done: low, keep: true };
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
