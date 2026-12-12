// The dog: he always reacts. His training (standing orders): go to his
// owner, the husband, unless told to stay; keep clear of anything big that
// is moving or might drop. Shut in, he waits on his bed.

import { followPath, headingTo, wrap, dist, dirOf, clamp } from "../world/body.mjs";
import { path, SPOTS, isOutdoors } from "../world/house.mjs";
import { TREE_HALF } from "../props/tree.mjs";

export const name = "dog";
export const gait = { accel: 3, decel: 4, yawRate: 4, yawAccel: 14 };
const TROT = 1.5;
export const poseRates = { wag: 3 };

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, posture: "lying", pose: { wag: 0 }, settledFor: 0 };
}

// How far he keeps from the tree's middle: past its ends, further while
// it is held or swinging, less once it lies still.
const clearOf = (tree) => (tree.inBed ? 0 : tree.resting ? TREE_HALF + 0.3 : TREE_HALF + 0.9);

// Where he goes to be by his owner: beside him, on the camera's side
// (south-east), and clear of the tree.
function besideOwner(world) {
  const r = world.actors.robot, tr = world.tree;
  let p = [r.x + 1.7, r.z - 0.6];
  const R = clearOf(tr) + 0.25, d = dist(p, [tr.x, tr.z]);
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
    const out = followPath(me, mem.points, mem, TROT, gait);
    me.posture = out.done ? "stand" : "move";
    if (out.done) me.at = s.to;
    return { walk: out, pose: { wag: 0.6 }, done: out.done };
  },
  "faces"(me, view, s) {
    me.posture = "sit";
    return { walk: { speed: 0, heading: s.heading }, pose: { wag: 0.4 }, done: Math.abs(wrap(s.heading - me.heading)) < 0.08 };
  },
  // Out through the open door, the way he always goes.
  "goes out"(me, view, s, mem) {
    mem.points = mem.points ?? [SPOTS["inside the doorway"], SPOTS.doorstep];
    const out = followPath(me, mem.points, mem, TROT, gait);
    me.posture = "move";
    return { walk: { ...out, speed: Math.max(out.speed, 0.6) }, pose: { wag: 0.8 }, done: dist([me.x, me.z], SPOTS.doorstep) < 0.35 };
  },
};

// His training. Outside, he goes to his owner and stays by him, steering
// round the tree; arrived, he sits facing him, wagging. Inside with the
// door shut, he lies on his bed.
export function standing(me, view) {
  const world = view.world;
  if (!isOutdoors([me.x, me.z])) { me.posture = "lying"; return { walk: { speed: 0, heading: me.heading }, pose: { wag: 0 } }; }
  const here = [me.x, me.z], goal = besideOwner(world), owner = world.actors.robot, tr = world.tree;
  const d = dist(here, goal);
  if (d < 0.2 && Math.abs(me.speed) < 0.3) {
    me.settledFor += 1;
    me.posture = me.settledFor > 10 ? "sit" : "stand";
    return { walk: { speed: 0, heading: headingTo(here, [owner.x, owner.z]) }, pose: { wag: 0.7 } };
  }
  if (d > 0.45) me.settledFor = 0;
  if (d < 0.45 && me.settledFor > 0) return { walk: { speed: 0, heading: headingTo(here, [owner.x, owner.z]) }, pose: { wag: 0.7 } };
  // Steering: toward the goal, turned away from the tree when close to it.
  let h = headingTo(here, goal);
  const R = clearOf(tr), dt = dist(here, [tr.x, tr.z]);
  if (R > 0 && dt < R + 0.6) {
    const away = headingTo([tr.x, tr.z], here), side = wrap(h - away) >= 0 ? 1 : -1;
    const push = clamp((R + 0.6 - dt) / 0.6, 0, 1);
    h = wrap(away + side * (Math.PI / 2) * (1 - push));
  }
  const err = Math.abs(wrap(h - me.heading));
  const speed = Math.min(TROT, Math.sqrt(2 * gait.decel * 0.7 * d)) * (err > 1.2 ? 0.2 : Math.cos(err) ** 2);
  me.posture = "move";
  return { walk: { speed, heading: h }, pose: { wag: 0.9 } };
}
