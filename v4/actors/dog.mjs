// The dog: he always reacts. His training (standing orders): go to his
// owner, the husband, unless told to stay; keep clear of anything big that
// is moving or might drop. Shut in, he waits on his bed.
//
// The events he makes: "the dog is out the door", once he is two feet (0.6
// m) past the threshold, and "the dog sits", once he sits down outside;
// whoever is watching for them sees them.

import { followPath, headingTo, wrap, dist, dirOf, clamp } from "../world/body.mjs";
import { path, SPOTS, isOutdoors } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { clearance, ends } from "../props/tree.mjs";

export const name = "dog";
// A dog speeds up and turns smoothly: no darting, no snapping round.
export const gait = { accel: 2.2, decel: 3, yawRate: 3.0, yawAccel: 8 };
const TROT = 1.45, INDOORS = 1.0, OUT_THE_DOOR = 0.6;
// Half his width, and the room he wants beyond it.
const HALF_WIDTH = 0.15, ROOM = 0.1;

// Is the door open enough for him? Its free edge is clear of his way out
// (straight out through the doorway) by his half width and a little room.
export const roomToGo = (door) => doorEdge(door.angle)[0] <= SPOTS["inside the doorway"][0] - HALF_WIDTH - ROOM;
export const poseRates = { wag: 3 };

export function start(spot, heading, posture = "lying") {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture, pose: { wag: 0 }, settledFor: 0 };
}


// Where he goes to be by his owner: beside him, on the camera's side
// (south-east), and clear of the tree.
function besideOwner(world) {
  const r = world.actors.husband, tr = world.tree;
  let p = [r.x + 1.7, r.z - 0.6];
  const R = clearance(tr) + 0.25, d = dist(p, [tr.x, tr.z]);
  if (R > 0 && d < R) { const k = R / Math.max(d, 1e-6); p = [tr.x + (p[0] - tr.x) * k, tr.z + (p[1] - tr.z) * k]; }
  return p;
}

export const tasks = {
  "gets up"(me, view, s, mem) {
    mem.since = mem.since ?? view.t; me.posture = "stand";
    return { walk: { speed: 0, heading: me.heading }, pose: { wag: 0.3 }, done: view.t - mem.since > 0.4 };
  },
  walk(me, view, s, mem) {
    mem.points = mem.points ?? path(me.at, s.to);
    const out = followPath(me, mem.points, mem, INDOORS, gait);
    me.posture = out.done ? "stand" : "move";
    if (out.done) me.at = s.to;
    return { walk: out, pose: { wag: 0.6 }, done: out.done };
  },
  "faces"(me, view, s) {
    me.posture = "sit";
    return { walk: { speed: 0, heading: s.heading }, pose: { wag: 0.4 }, done: Math.abs(wrap(s.heading - me.heading)) < 0.08 };
  },
  // Out through the open door, the way he always goes, at a trot that
  // carries him on; two feet out, he is out the door.
  "goes out"(me, view, s, mem) {
    mem.points = mem.points ?? [SPOTS["inside the doorway"], SPOTS.doorstep];
    const out = followPath(me, mem.points, mem, TROT, gait);
    me.posture = "move";
    const isOut = me.z < PLAN.F - OUT_THE_DOOR;
    return { walk: { ...out, speed: Math.max(out.speed, 0.6) }, pose: { wag: 0.8 }, done: isOut, keep: true,
      events: isOut ? [{ name: "the dog is out the door" }] : [] };
  },
  // At a trot to a spot outside, without stopping on the way.
  "trots to"(me, view, s, mem) {
    mem.points = mem.points ?? [SPOTS[s.to]];
    const out = followPath(me, mem.points, mem, TROT, gait);
    me.posture = out.done ? "stand" : "move";
    return { walk: out, pose: { wag: 0.8 }, done: out.done };
  },
  // To his owner, by the tree on the ground: straight there, or, if the
  // straight way crosses the tree, round its nearer end; then he stops.
  "goes to his owner"(me, view, s, mem) {
    mem.points = mem.points ?? wayRound(view.world.tree, [me.x, me.z], besideOwner(view.world));
    const out = followPath(me, mem.points, mem, TROT, gait);
    me.posture = out.done ? "stand" : "move";
    return { walk: out, pose: { wag: 0.9 }, done: out.done };
  },
  // He sits where he is, watching his owner, until `until` is true.
  "sits and watches"(me, view, s, mem) {
    const o = view.world.actors.husband, toOwner = headingTo([me.x, me.z], [o.x, o.z]);
    mem.frames = (mem.frames ?? 0) + 1;
    const sits = mem.frames > 12 && me.posture !== "sit";
    me.posture = mem.frames > 12 ? "sit" : "stand";
    return { walk: { speed: 0, heading: toOwner }, pose: { wag: 0.5 }, done: s.until(view), events: sits ? [{ name: "the dog sits" }] : [] };
  },
};

// How far he keeps from a tree lying on the ground (from its trunk's line).
const LYING_CLEAR = 0.6;

// The distance from a point to the segment a..b.
function fromSegment(p, a, b) {
  const vx = b[0] - a[0], vz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(p[0] - (a[0] + k * vx), p[1] - (a[1] + k * vz));
}
// Does the straight way p..q pass within `clear` of the segment a..b?
function crosses(p, q, a, b, clear) {
  for (let i = 0; i <= 40; i++) { const k = i / 40; if (fromSegment([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], a, b) < clear) return true; }
  return false;
}
// The way from p to q by a tree lying on the ground: straight, or round
// whichever end makes it shorter, by a point past that end far enough out
// that neither leg comes near the trunk.
function wayRound(tree, p, q) {
  const { base, tip } = ends(tree), a = [tip[0], tip[2]], b = [base[0], base[2]];
  if (!tree.resting || !crosses(p, q, a, b, LYING_CLEAR)) return [q];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const past = (end, sign) => {
    for (let out = LYING_CLEAR; out < 3; out += 0.1) {
      const v = [end[0] + sign * ax[0] * out, end[1] + sign * ax[1] * out];
      if (!crosses(p, v, a, b, LYING_CLEAR) && !crosses(v, q, a, b, LYING_CLEAR)) return v;
    }
    return null;
  };
  const ways = [past(b, 1), past(a, -1)].filter(Boolean);
  if (!ways.length) throw new Error("[dog] no way round the tree");
  const via = ways.reduce((u, v) => (dist(p, u) + dist(u, q) <= dist(p, v) + dist(v, q) ? u : v));
  return [via, q];
}

// His training. Outside, he goes to his owner and stays by him, steering
// round the tree; arrived, he sits facing him, wagging. Inside with the
// door shut, he lies on his bed, or sits wherever he was told to wait.
export function standing(me, view) {
  const world = view.world;
  if (!isOutdoors([me.x, me.z])) { me.posture = me.at === "dog's bed" ? "lying" : "sit"; return { walk: { speed: 0, heading: me.heading }, pose: { wag: me.posture === "sit" ? 0.4 : 0 } }; }
  const here = [me.x, me.z], goal = besideOwner(world), owner = world.actors.husband, tr = world.tree;
  const d = dist(here, goal), toOwner = headingTo(here, [owner.x, owner.z]);
  // Arrived (and until his owner moves well away): he stands a moment, then
  // sits, watching his owner, wagging.
  if (d < 0.25 && Math.abs(me.speed) < 0.3) me.settled = true;
  if (d > 0.7) { me.settled = false; me.settledFor = 0; }
  if (me.settled) {
    me.settledFor += 1;
    me.posture = me.settledFor > 18 ? "sit" : "stand";
    return { walk: { speed: 0, heading: toOwner }, pose: { wag: 0.7 } };
  }
  // Steering: toward the goal; near the tree, round it, always on the side
  // he first chose (so he doesn't dither), more sharply the closer he is.
  let h = headingTo(here, goal);
  const R = clearance(tr), dt = dist(here, [tr.x, tr.z]);
  if (R > 0 && dt < R + 0.8) {
    const away = headingTo([tr.x, tr.z], here);
    me.avoidSide = me.avoidSide ?? (wrap(h - away) >= 0 ? 1 : -1);
    const push = clamp((R + 0.8 - dt) / 0.8, 0, 1), round = wrap(away + me.avoidSide * (Math.PI / 2) * (1 - 0.6 * push));
    if (Math.abs(wrap(h - away)) > Math.PI / 2 - 0.2) h = round;
  } else me.avoidSide = undefined;
  // Slower near the goal, and while turning hard; never a dead stop mid-trot.
  const err = Math.abs(wrap(h - me.heading));
  const speed = Math.min(TROT, 0.25 + Math.sqrt(2 * gait.decel * 0.6 * d)) * (err > 1.5 ? 0.3 : 0.55 + 0.45 * Math.cos(err));
  me.posture = "move";
  return { walk: { speed, heading: h }, pose: { wag: 0.9 } };
}
