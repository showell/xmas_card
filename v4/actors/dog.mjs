// The dog: he always reacts. Out of doors his target is his owner, the
// husband. Every frame he perceives where his owner is and what is in the
// way (the truck, the tree, his owner's own legs), picks a spot beside his
// owner that is clear of them all, on the camera's side if he can, and
// goes there by a way round whatever is between (world/ways.mjs). There he
// sits and watches; when his owner moves off, he gets up and keeps by him.
// Told to lie down, he stops where he is and stays down, watching his owner.
// Shut in, he lies on his bed, or sits wherever he was told to wait.
//
// The events he makes, for whoever is watching: "the dog clears the
// threshold" (all of him past the door's line), and "the dog is out the
// door" (three feet out).

import { followPath, headingTo, dist, wrap } from "../world/body.mjs";
import { SPOTS, isOutdoors, roomAt } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { ends } from "../props/tree.mjs";
import { footprint } from "../props/truck.mjs";
import { findWay, clearWay, isClear, room } from "../world/ways.mjs";

export const name = "dog";
// A dog speeds up and turns smoothly: no darting, no snapping round.
export const gait = { accel: 2.2, decel: 3, yawRate: 3.0, yawAccel: 8 };
// Lying down, he can shift round on his elbows, a little and slowly; his
// head does the rest. His owner past this (radians off his nose), he gets
// up, turns to face him, and lies down again.
const LYING = { accel: 2.2, decel: 3, yawRate: 0.2, yawAccel: 1 };
const BEHIND = 1.2;
// His paces: a quick dart out of the door; then a trot to his owner.
const RUN = 2.0, TROT = 0.96;
// Where he looks when he watches his owner: his face.
const OWNER_FACE = 1.75;
// Half his width and half his length; three feet, in metres; how far the
// dart carries him past the threshold before he slows to a trot.
const HALF_WIDTH = 0.15, HALF_LENGTH = 0.35, THREE_FEET = 0.914, DART = 1.5, ROOM = 0.1;
export const poseRates = { wag: 3 };

// Is the door open enough for him? Its free edge is clear of his way out
// (straight out through the doorway) by his half width and a little room.
export const roomToGo = (door) => doorEdge(door.angle)[0] <= SPOTS["inside the doorway"][0] - HALF_WIDTH - ROOM;

export function start(spot, heading, posture = "lying") {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0 }, settledFor: 0 };
}

export const tasks = {
  // From the living room: through the arch, past her legs, and out the
  // door on the slant, along `heading` (never toward the camera: he is the
  // watcher). A quick dart, slowing to a trot a metre and a half past the
  // door; on he trots along the same line until `until` (view, me).
  "goes out"(me, view, s, mem) {
    const [x, z] = SPOTS["past her"], far = 30;
    mem.points = mem.points ?? [SPOTS["arch, front end"], [x, z], [x + Math.sin(s.heading) * far, z + Math.cos(s.heading) * far]];
    const out = followPath(me, mem.points, mem, RUN, gait);
    me.posture = "move";
    const events = [];
    if (!mem.cleared && me.z < PLAN.F - HALF_LENGTH) { mem.cleared = true; events.push({ name: "the dog clears the threshold" }); }
    if (!mem.out && me.z < PLAN.F - THREE_FEET) { mem.out = true; events.push({ name: "the dog is out the door" }); }
    const past = PLAN.F - me.z, speed = past > DART - 0.5 ? Math.max(TROT, out.speed - (past - (DART - 0.5)) * 2) : Math.max(out.speed, 0.8);
    return { walk: { ...out, speed: Math.min(speed, RUN) }, pose: { wag: 0.9 }, done: mem.out && s.until(view, me), keep: true, events };
  },
  // He stops where he is and lies down, and stays down: from now on he
  // watches his owner from there (his standing orders, `me.down`).
  "lies down"(me, view) {
    me.down = true;
    const out = watch(me, view);
    return { ...out, done: me.posture === "lying" };
  },
};

// Down, he watches his owner, his head and eyes on his owner's face. He
// shifts round on his elbows to keep his owner before him; if his owner
// goes round behind him, he gets up, turns to face him, and lies down again.
// He never walks a step.
function watch(me, view) {
  const owner = view.world.actors.husband, here = [me.x, me.z];
  const toOwner = headingTo(here, [owner.x, owner.z]), off = Math.abs(wrap(toOwner - me.heading));
  const look = [owner.x, OWNER_FACE, owner.z];
  if (Math.abs(me.speed) > 0.02) { me.posture = "stand"; return { walk: { speed: 0, heading: me.heading }, look, pose: { wag: 0.4 } }; }
  if (off > BEHIND) me.turning = true;
  if (me.turning && off < 0.15 && Math.abs(me.yaw) < 0.2) me.turning = false;
  if (me.turning) { me.posture = "stand"; return { walk: { speed: 0, heading: toOwner }, look, pose: { wag: 0.4 } }; }
  me.posture = "lying";
  return { walk: { speed: 0, heading: toOwner }, gait: LYING, look, pose: { wag: 0.3 } };
}

// What is in his way, as he perceives it: the truck, the tree (given a
// wide berth while it is held or falling), and his owner's legs; and, since
// he is aware of how they move, his owner and the tree where they will be
// a moment from now (`AHEAD` seconds on at his owner's pace and turn).
const AHEAD = 1.0;
function obstacles(world) {
  const out = [{ box: footprint(world.truck), clear: 0.35 }];
  const h = world.actors.husband, tr = world.tree;
  // Now, and a moment from now: his owner moved on along his heading, and
  // turned on by his turn rate, carrying the tree round with him.
  const moves = Math.abs(h.speed) > 0.05 || Math.abs(h.yaw) > 0.05;
  for (const k of moves ? [0, 0.5, 1] : [0]) {
    const turn = h.yaw * AHEAD * k, c = Math.cos(turn), s = Math.sin(turn);
    const at = [h.x + Math.sin(h.heading) * h.speed * AHEAD * k, h.z + Math.cos(h.heading) * h.speed * AHEAD * k];
    // A point carried with him: turned about him (headings turn clockwise), then moved.
    const carried = ([x, z]) => { const dx = x - h.x, dz = z - h.z; return [at[0] + dx * c + dz * s, at[1] - dx * s + dz * c]; };
    if (!tr.inBed) {
      const { base, tip } = ends(tr), held = tr.held && !tr.resting;
      const a = held ? carried([tip[0], tip[2]]) : [tip[0], tip[2]], b = held ? carried([base[0], base[2]]) : [base[0], base[2]];
      out.push({ segment: { a, b }, clear: tr.resting ? 0.6 : 1.25 });
    }
    out.push({ circle: { c: at, r: 0.35 }, clear: 0.3 });
  }
  return out;
}

// Spots beside his owner, [to his right, ahead of him], as his owner
// faces, in the order he prefers them: at his right hand, a little behind
// (he carries things under his left arm), then the others round him.
const BESIDE = [[1.3, -0.4], [1.4, 0.5], [0.3, -1.5], [-1.3, -0.4], [-1.4, 0.5], [1.8, -1.4], [-1.8, -1.4], [0.3, 1.6]];

// Where he goes to be by his owner: the spot beside him he has been
// keeping, while he is near it and it is not clearly blocked (a little
// slack, so he doesn't dither); else the clear one nearest him, his
// preferences breaking ties.
function besideOwner(me, world, obs) {
  const h = world.actors.husband, here = [me.x, me.z];
  const fwd = [Math.sin(h.heading), Math.cos(h.heading)], right = [fwd[1], -fwd[0]];
  const spot = (i) => [h.x + right[0] * BESIDE[i][0] + fwd[0] * BESIDE[i][1], h.z + right[1] * BESIDE[i][0] + fwd[1] * BESIDE[i][1]];
  const ok = (i, slack) => {
    const p = spot(i);
    return obs.every((o) => room(p, o) >= -slack) && ["lawn", "driveway"].includes(roomAt(p));
  };
  if (me.side !== undefined && dist(here, spot(me.side)) < 2 && ok(me.side, 0.3)) return spot(me.side);
  let best = -1;
  for (let i = 0; i < BESIDE.length; i++) if (ok(i, 0) && (best < 0 || dist(here, spot(i)) + 0.4 * i < dist(here, spot(best)) + 0.4 * best)) best = i;
  if (best < 0) return spot(me.side ?? 0);
  me.side = best;
  return spot(best);
}

// His training. Outside: by his owner. Inside: on his bed, or sitting where he waits.
export function standing(me, view) {
  const world = view.world, here = [me.x, me.z];
  if (!isOutdoors(here)) { me.posture = me.at === "dog's bed" ? "lying" : "sit"; return { walk: { speed: 0, heading: me.heading }, pose: { wag: me.posture === "sit" ? 0.4 : 0 } }; }
  if (me.down) return watch(me, view);
  const owner = world.actors.husband, obs = obstacles(world), goal = besideOwner(me, world, obs);
  const toOwner = headingTo(here, [owner.x, owner.z]), d = dist(here, goal);
  // Arrived, he sits and watches his owner, until his owner moves off or
  // something comes into his room (the tree swinging round).
  if (me.settled && (d > 0.8 || !isClear(here, obs))) me.settled = false;
  if (!me.settled && d < 0.2 && Math.abs(me.speed) < 0.3) { me.settled = true; me.settledFor = 0; me.way = null; }
  if (me.settled) {
    me.settledFor += 1;
    me.posture = me.settledFor > 18 ? "sit" : "stand";
    return { walk: { speed: 0, heading: toOwner }, pose: { wag: 0.6 } };
  }
  // On his way: a fresh way when he has none, when his owner's moved off
  // from where it led, or when something has come into it.
  const w = me.way, next = w ? w.points[Math.min(w.leg ?? 0, w.points.length - 1)] : null;
  if (!w || dist(w.goal, goal) > 0.5 || !isClear(here, obs) || !clearWay(here, next, obs)) {
    me.way = { points: findWay(here, goal, obs), goal };
  } else {
    w.points[w.points.length - 1] = goal;
  }
  const out = followPath(me, me.way.points, me.way, TROT, gait);
  // He curves as he goes rather than stopping to turn: slower the harder
  // he turns, but never stopped short of where he is going.
  const pts = me.way.points, leg = Math.min(me.way.leg ?? 0, pts.length - 1);
  let rest = dist(here, pts[leg]);
  for (let i = leg; i < pts.length - 1; i++) rest += dist(pts[i], pts[i + 1]);
  const turn = Math.abs(wrap(out.heading - me.heading));
  const speed = out.done ? 0 : Math.min(TROT, Math.sqrt(2 * gait.decel * 0.8 * Math.max(0, rest - 0.05))) * Math.max(0.35, (1 + Math.cos(turn)) / 2);
  me.posture = "move";
  return { walk: { speed, heading: out.done ? toOwner : out.heading }, pose: { wag: 0.9 } };
}
