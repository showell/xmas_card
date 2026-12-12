// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.

import { followPath, headingTo, wrap } from "../world/body.mjs";
import { path, SPOTS, doorEdge } from "../world/house.mjs";

export const name = "wife";
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
const WALK = 1.1;
export const poseRates = { reach: 3 };

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: 0 } };
}

const facing = (me, heading, extra = {}) => ({ walk: { speed: 0, heading }, ...extra, done: Math.abs(wrap(heading - me.heading)) < 0.06 && Math.abs(me.yaw) < 0.15 });

export const tasks = {
  walk(me, view, s, mem) {
    mem.points = mem.points ?? path(me.at, s.to);
    const out = followPath(me, mem.points, mem, WALK, gait);
    if (out.done) me.at = s.to;
    return { walk: out, pose: { reach: 0 }, done: out.done };
  },
  "faces the door handle"(me, view) { return facing(me, headingTo([me.x, me.z], doorEdge(view.world.door.angle))); },
  "faces"(me, view, s) { return facing(me, s.heading); },
  // Her hand on the handle, she pulls it open; once it swings, she lets it go.
  "opens the door"(me, view) {
    const d = view.world.door, going = d.omega >= 1.8;
    return { walk: { speed: 0, heading: headingTo([me.x, me.z], doorEdge(d.angle)) }, pose: { reach: going ? 0 : 1 }, door: going ? 0 : 6, done: going };
  },
  // She swings it shut, and waits for it to latch.
  "shuts the door"(me, view, s, mem) {
    const d = view.world.door;
    if (!mem.pushed) {
      mem.pushed = d.omega <= -1.9;
      return { walk: { speed: 0, heading: headingTo([me.x, me.z], doorEdge(d.angle)) }, pose: { reach: mem.pushed ? 0 : 1 }, door: mem.pushed ? 0 : -6 };
    }
    return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0 }, done: d.angle === 0 && d.omega === 0 };
  },
  "watches"(me, view, s, mem) { return { walk: { speed: 0, heading: me.heading }, done: true }; },
};

// At the stove (or wherever she stands), still but for small shifts.
export function standing(me, view) {
  return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0 } };
}
