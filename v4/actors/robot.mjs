// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (the scene) says what to do and when; this says how his
// body does it, frame by frame. He reads the world as it is (where the
// tree is, how far his hands are from it) and chooses, every frame.

import { followPath, headingTo, wrap, dist, dirOf } from "../world/body.mjs";
import { path } from "../world/house.mjs";
import { handsOf } from "../props/tree.mjs";

export const name = "robot";
export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
const CARRYING = { accel: 1.0, decel: 1.6, yawRate: 1.1, yawAccel: 4 };
const WALK = 1.25, CARRY = 0.8, BACKING = 0.35;
export const poseRates = { hip: 25, lean: 0.7, h0x: 120, h0y: 120, h1x: 120, h1y: 120, droop: 1.5, hands: 99 };

const UPRIGHT = { hip: 52, lean: 0, droop: 0 };
const REACH = { hands: 1, h0x: 32, h0y: -42, h1x: 28, h1y: -38 };
// Carrying, the tree is clamped under his left arm at its middle (its
// centre of gravity), along his side, on the side away from the camera.
const CARRY_HANDS = { hands: 1, h0x: 10, h0y: -64, h1x: 4, h1y: -60 };
const SET_DOWN = { hip: 40, lean: 0.35, hands: 1, h0x: 32, h0y: -26, h1x: 28, h1y: -22 };
const HUNCHED = { hip: 42, lean: 0.45, hands: 1, h0x: 14, h0y: -24, h1x: 18, h1y: -22, droop: 0.5 };

export function start(at) {
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, pose: { ...UPRIGHT, hands: 0, h0x: 0, h0y: -40, h1x: 0, h1y: -40 }, mood: "calm" };
}

// The truck's way in: east to west along the street's north lane, a right
// turn into the driveway, and up it to where he parks, nose north. Points
// every quarter metre, for his steering to look ahead along.
function drivePath() {
  const pts = [];
  for (let x = 40; x > 6.1; x -= 0.25) pts.push([x, 2.0]);
  const R = 3.5, c = [6.1, 5.5];
  for (let a = 0; a <= Math.PI / 2 + 1e-9; a += 0.25 / R) pts.push([c[0] - R * Math.sin(a), c[1] - R * Math.cos(a)]);
  for (let z = 5.75; z <= 13.6 + 1e-9; z += 0.25) pts.push([2.6, z]);
  return pts;
}
const DRIVE = drivePath();
const ARC = [DRIVE.findIndex((p) => p[0] <= 6.1), DRIVE.findIndex((p) => p[1] >= 5.5)];

export const tasks = {
  // Pure pursuit: he steers for a point a little way ahead along his way
  // in, slows for the turn, and brakes to stop at the end.
  drive(me, view, s, mem) {
    const t = view.world.truck, here = [t.x, t.z];
    mem.i = mem.i ?? 0;
    while (mem.i < DRIVE.length - 1 && dist(here, DRIVE[mem.i + 1]) < dist(here, DRIVE[mem.i])) mem.i++;
    const L = 2.0 + 0.5 * t.speed;
    let j = mem.i;
    while (j < DRIVE.length - 1 && dist(here, DRIVE[j]) < L) j++;
    const alpha = wrap(headingTo(here, DRIVE[j]) - t.heading);
    // How far is left to the parking spot: along the path, and on the
    // driveway, signed along it, so a truck past its spot is told to stop.
    const end = DRIVE[DRIVE.length - 1];
    const rest = mem.i > ARC[1] ? end[1] - t.z : (DRIVE.length - 1 - mem.i) * 0.25 + dist(here, DRIVE[mem.i]);
    const toTurn = (ARC[0] - mem.i) * 0.25;
    let speed = Math.min(5, Math.sqrt(2 * 1.0 * Math.max(0, rest - 0.02)));
    if (mem.i < ARC[1] && toTurn < 9) speed = Math.min(speed, 2.4);
    const parked = rest < 0.1 && t.speed < 0.01;
    return { drive: { speed: rest < 0.03 ? 0 : speed, curvature: (2 * Math.sin(alpha)) / L }, done: parked };
  },
  // Engine off, he opens his door: the clunk is heard indoors.
  "opens the cab door"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const done = view.t - mem.since > 0.8;
    return { drive: { speed: 0, curvature: 0 }, dismount: done, sounds: done ? [{ name: "the truck door", at: [me.x, me.z], loud: true }] : [], done, keep: true };
  },
  turn(me, view, s) {
    const err = wrap(s.heading - me.heading);
    return { walk: { speed: 0, heading: s.heading }, pose: { ...UPRIGHT, hands: 0 }, done: Math.abs(err) < 0.05 && Math.abs(me.yaw) < 0.1 };
  },
  walk(me, view, s, mem) {
    mem.points = mem.points ?? (s.points ?? path(s.from, s.to));
    const out = followPath(me, mem.points, mem, WALK, gait);
    return { walk: out, pose: { ...UPRIGHT, hands: 0 }, done: out.done };
  },
  // Hands out to the tree's near end, then he takes hold of it where his
  // hands are: the grip is wherever the tree is from his hands, so nothing moves.
  "takes hold of the tree"(me, view, s, mem) {
    const p = me.pose, reached = Math.abs(p.h0y - REACH.h0y) < 1 && Math.abs(p.h0x - REACH.h0x) < 1 && p.hands === 1;
    if (!reached) return { walk: { speed: 0, heading: me.heading }, pose: { ...UPRIGHT, lean: 0.25, ...REACH } };
    const tr = view.world.tree, [hx, hz] = handsOf(me), [dx, dz] = dirOf(me.heading);
    const along = (tr.x - hx) * dx + (tr.z - hz) * dz, side = (tr.x - hx) * dz - (tr.z - hz) * dx;
    return { walk: { speed: 0, heading: me.heading }, grip: { by: "robot", at: { along, side, y: tr.y, turn: wrap(tr.heading - me.heading) } }, done: true, keep: true };
  },
  // He steps back, drawing it out of the bed after him.
  "draws it out"(me, view, s, mem) {
    mem.from = mem.from ?? me.odometer;
    const moved = me.odometer - mem.from, left = s.metres - moved;
    return { walk: { speed: left > 0.02 ? -Math.min(BACKING, Math.sqrt(2 * 1.2 * left)) : 0, heading: me.heading }, gait: CARRYING,
      pose: { ...UPRIGHT, lean: 0.2, ...REACH }, done: left <= 0.02 && Math.abs(me.speed) < 0.02 };
  },
  // Hand over hand, he hauls it in until its middle is at his side, under
  // his arm, and lifts it clear: `along` and `side` place its middle
  // relative to his hands (along -HANDS_AHEAD is level with him).
  "hauls it in and lifts it"(me, view, s) {
    const g = view.world.tree.grip, done = g.along === s.along && g.y === s.y && g.side === s.side && g.turn === 0;
    return { walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: { ...UPRIGHT, ...CARRY_HANDS },
      gripRates: { target: { along: s.along, y: s.y, side: s.side, turn: 0 }, rates: { along: 0.6, y: 0.35, side: 0.6, turn: 0.5 } }, done };
  },
  // Carrying it, slower and turning slower; it swings round with him.
  "carries it"(me, view, s, mem) {
    mem.points = mem.points ?? [s.to];
    const out = followPath(me, mem.points, mem, CARRY, CARRYING);
    return { walk: out, gait: CARRYING, pose: { ...UPRIGHT, ...CARRY_HANDS }, done: out.done };
  },
  // Tired, he bends and lowers it; near the ground he lets go.
  "sets it down"(me, view, s) {
    const g = view.world.tree.grip, low = g.y <= s.y + 1e-3;
    return { walk: { speed: 0, heading: me.heading }, gait: CARRYING, pose: SET_DOWN,
      gripRates: { target: { y: s.y }, rates: { y: 0.45 } }, release: low, done: low, keep: true };
  },
  // Hunched over it, catching his breath.
  "hunches over it"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    return { walk: { speed: 0, heading: me.heading }, pose: HUNCHED, done: view.t - mem.since > s.seconds, keep: true };
  },
};

// With nothing to do: catching his breath (his chest rises and falls).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  const breath = Math.sin(view.t * 2.2);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...HUNCHED, hip: HUNCHED.hip + 1.2 * breath, lean: HUNCHED.lean + 0.03 * breath } };
}
