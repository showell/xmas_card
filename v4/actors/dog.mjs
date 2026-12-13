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

import { DT, followPath, headingTo, dist, wrap } from "../world/body.mjs";
import { SPOTS, isOutdoors, roomAt } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { ends } from "../props/tree.mjs";
import { footprint } from "../props/truck.mjs";
import { findWay, clearWay, isClear, room } from "../world/ways.mjs";
import { bearing } from "../crew/tripod.mjs";

export const name = "dog";
// A dog speeds up and turns smoothly: no darting, no snapping round.
export const gait = { accel: 2.2, decel: 3, yawRate: 3.0, yawAccel: 8 };
// Lying down, he shuffles round on his haunches to face his owner, very
// gradually; his head leads. If his owner gets near the end of his neck's
// reach, he shuffles round quicker (SHUFFLE), so he never has to look away.
const LYING = { accel: 2.2, decel: 3, yawRate: 0.3, yawAccel: 1.2 };
const SHUFFLE = { accel: 2.2, decel: 3, yawRate: 1.0, yawAccel: 3 };
// His neck: how far his head turns from his body (radians, across), how
// far up or down, how quickly it turns, and where it pivots in his own
// frame ([forward, up] metres), standing and lying. His gaze (`me.gaze`:
// { heading, pitch }, in the world) is his own; the drawing shows it.
export const NECK = { turn: 2.0, pitch: [-0.6, 1.0], rate: 6, pivot: { stand: [0.27, 0.52], lying: [0.22, 0.27] } };
// THE INVARIANT: once he is out the door, he looks at his owner, always
// (to within the one cheat, AWAY, below).
// His body turns to keep his owner within his neck's reach, and if it ever
// could not, the scene stops here rather than show him looking away.
const REACH_SAFE = NECK.turn - 0.2;
// His paces: a dart out of the door, off the mark like a shot; then a trot
// to his owner.
const RUN = 4.0, TROT = 0.96;
const DARTING = { accel: 8, decel: 5, yawRate: 4.0, yawAccel: 30 }, CORNER = 1.2, LEAD = 0.15;
// Where he looks when he watches his owner: his face.
const OWNER_FACE = 1.75;
// Half his width and half his length; three feet, in metres; how far the
// dart carries him past the threshold before he slows to a trot.
const HALF_WIDTH = 0.15, HALF_LENGTH = 0.35, THREE_FEET = 0.914, DART = 1.5, ROOM = 0.2;
// `down`: 0 standing, 1 lying; he lies down (and gets up) in a little under a second.
export const poseRates = { wag: 3, down: 1.5 };

// His way out: through the arch, past her, and on along the slant toward
// `toward`, a metre beyond it.
export function wayOut(toward) {
  const from = SPOTS["past her"], len = dist(from, toward), on = (len + 1) / len;
  return [SPOTS["arch, front end"], from, [from[0] + (toward[0] - from[0]) * on, from[1] + (toward[1] - from[1]) * on]];
}
// Is the door open enough for him? Its panel, hinge to free edge, is clear
// of his way out by his half width and a little room.
export function roomToGo(door, toward) {
  const panel = [PLAN.door.hinge, doorEdge(door.angle)], way = wayOut(toward);
  for (let i = 0; i + 1 < way.length; i++) if (segmentsApart(panel, [way[i], way[i + 1]]) < HALF_WIDTH + ROOM) return false;
  return true;
}
// How far apart two segments are (0 if they cross).
function segmentsApart([a, b], [c, d]) {
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  if (Math.sign(cross(a, b, c)) !== Math.sign(cross(a, b, d)) && Math.sign(cross(c, d, a)) !== Math.sign(cross(c, d, b))) return 0;
  const toSeg = (p, [s, e]) => { const vx = e[0] - s[0], vz = e[1] - s[1], k = Math.max(0, Math.min(1, ((p[0] - s[0]) * vx + (p[1] - s[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(p[0] - s[0] - k * vx, p[1] - s[1] - k * vz); };
  return Math.min(toSeg(a, [c, d]), toSeg(b, [c, d]), toSeg(c, [a, b]), toSeg(d, [a, b]));
}

export function start(spot, heading, posture = "lying") {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0 }, settledFor: 0 };
}

export const tasks = {
  // From the living room: through the arch, past her legs, and out the
  // door on the slant, straight for `toward` (never toward the camera: he
  // is the watcher). A quick dart, slowing to a trot a metre and a half past
  // the door; on he trots along the same line until `until` (view, me).
  "goes out"(me, view, s, mem) {
    mem.points = mem.points ?? wayOut(s.toward);
    // Like a runner, he leans into each turn a little before its corner.
    mem.leg = mem.leg ?? 0;
    if (mem.leg < mem.points.length - 1 && dist([me.x, me.z], mem.points[mem.leg]) < Math.max(0.35, me.speed * LEAD)) mem.leg++;
    const out = followPath(me, mem.points, mem, RUN, DARTING);
    me.posture = "move";
    const events = [];
    if (!mem.cleared && me.z < PLAN.F - HALF_LENGTH) { mem.cleared = true; events.push({ name: "the dog clears the threshold" }); }
    if (!mem.out && me.z < PLAN.F - THREE_FEET) { mem.out = true; events.push({ name: "the dog is out the door" }); }
    const past = PLAN.F - me.z;
    let speed = past > DART - 0.5 ? Math.max(TROT, out.speed - (past - (DART - 0.5)) * 2) : Math.max(out.speed, 0.8);
    // He brakes into each corner of his way, so he turns on it and not wide
    // into the jamb or the door; then bursts on out of it.
    // (The sharper the corner, the slower he takes it: his turning circle
    // at CORNER m/s turned a radian.)
    const leg = mem.leg ?? 0, P = mem.points;
    if (leg < P.length - 1) {
      const turn = Math.abs(wrap(headingTo(P[leg], P[leg + 1]) - headingTo([me.x, me.z], P[leg])));
      const fast = Math.min(RUN, CORNER / Math.max(0.1, turn));
      speed = Math.min(speed, Math.sqrt(fast ** 2 + 2 * DARTING.decel * 0.8 * Math.max(0, dist([me.x, me.z], P[leg]) - 0.35)));
    }
    // Inside, he looks where he runs; past the threshold, at his owner.
    // (Between the threshold and three feet out his head turns to his
    // owner; from three feet out the invariant holds.)
    const owner = view.world.actors.husband, face = [owner.x, OWNER_FACE, owner.z];
    let look = null;
    if (!mem.cleared) gazeToward(me, { heading: out.heading, pitch: -0.1 });
    else if (!mem.out) { gazeToward(me, gazeAt(me, face)); look = face; }
    else look = onOwner(me, view);
    // Out the door, his line bends so his owner stays within his neck's reach.
    let heading = out.heading;
    if (mem.out) {
      const toOwner = headingTo([me.x, me.z], [owner.x, owner.z]), off = wrap(heading - toOwner);
      if (Math.abs(off) > REACH_SAFE) heading = wrap(toOwner + Math.sign(off) * REACH_SAFE);
    }
    return { walk: { ...out, heading, speed: Math.min(speed, RUN) }, gait: DARTING, look, pose: { wag: 0.9 }, done: mem.out && s.until(view, me), keep: true, events };
  },
  // He stops where he is and lies down, and stays down: from now on he
  // watches his owner from there (his standing orders, `me.down`).
  "lies down"(me, view) {
    me.down = true;
    const out = watch(me, view);
    return { ...out, done: me.posture === "lying" };
  },
};

// Where his neck pivots, in the world, as he stands or lies (`pose.down`).
export function neckPivot(me) {
  const k = me.pose.down ?? 0, [sf, su] = NECK.pivot.stand, [lf, lu] = NECK.pivot.lying;
  const f = sf + (lf - sf) * k, u = su + (lu - su) * k;
  return [me.x + Math.sin(me.heading) * f, u, me.z + Math.cos(me.heading) * f];
}
// The way from his neck to a point: { heading, pitch }.
export function aimAt(me, p) {
  const n = neckPivot(me);
  return { heading: Math.atan2(p[0] - n[0], p[2] - n[2]), pitch: Math.atan2(p[1] - n[1], Math.hypot(p[0] - n[0], p[2] - n[2])) };
}
// The one cheat: he never looks straight away from the camera, where
// neither eye could show. While his owner is within AWAY (a fifth of a
// right angle) of straight away, his gaze holds at that edge, the side his
// owner is on, and snaps across to the other edge as his owner passes the
// middle.
export const AWAY = 0.2 * (Math.PI / 2);
// Straight away from the camera, from his neck.
export const awayFromCamera = (me) => { const n = neckPivot(me); return bearing([n[0], n[2]]); };
// Where he looks to see a point: straight at it, or the cheat's edge.
export function gazeAt(me, p) {
  const aim = aimAt(me, p), away = awayFromCamera(me), off = wrap(aim.heading - away);
  return Math.abs(off) >= AWAY ? aim : { heading: wrap(away + (off < 0 ? -AWAY : AWAY)), pitch: aim.pitch };
}
// He turns his gaze toward `to` ({ heading, pitch }), as quickly as his neck
// turns; except that across the middle of the cheat he snaps, at once.
function gazeToward(me, to) {
  const g = me.gaze ?? { heading: me.heading, pitch: 0 }, step = NECK.rate * DT;
  const away = awayFromCamera(me), from = wrap(g.heading - away), into = wrap(to.heading - away);
  const across = Math.abs(from) < Math.PI / 2 && Math.abs(into) < Math.PI / 2 && from * into < 0;
  const dh = wrap(to.heading - g.heading), dp = to.pitch - g.pitch;
  me.gaze = { heading: across ? to.heading : wrap(g.heading + Math.max(-step, Math.min(step, dh))), pitch: g.pitch + Math.max(-step, Math.min(step, dp)) };
}
// His gaze on his owner's face; and the invariant, asserted.
function onOwner(me, view) {
  const owner = view.world.actors.husband, face = [owner.x, OWNER_FACE, owner.z];
  gazeToward(me, gazeAt(me, face));
  const turn = Math.abs(wrap(me.gaze.heading - me.heading));
  if (turn > NECK.turn || me.gaze.pitch < NECK.pitch[0] || me.gaze.pitch > NECK.pitch[1]) {
    throw new Error(`[dog] at ${view.t.toFixed(2)} s he would look away from his owner: his head turned ${turn.toFixed(2)} rad, pitched ${me.gaze.pitch.toFixed(2)}`);
  }
  return face;
}

// Down, he watches his owner, his head and eyes on his owner's face, and
// shuffles round, very gradually, to keep his owner before him (quicker if
// his owner nears the end of his neck's reach). He never gets up, and never
// walks a step.
function watch(me, view) {
  const owner = view.world.actors.husband, here = [me.x, me.z];
  const toOwner = headingTo(here, [owner.x, owner.z]);
  const look = onOwner(me, view);
  if (Math.abs(me.speed) > 0.02) { me.posture = "stand"; return { walk: { speed: 0, heading: me.heading }, look, pose: { wag: 0.4, down: 0 } }; }
  me.posture = "lying";
  const gait = Math.abs(wrap(toOwner - me.heading)) > REACH_SAFE ? SHUFFLE : LYING;
  return { walk: { speed: 0, heading: toOwner }, gait, look, pose: { wag: 0.3, down: 1 } };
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
