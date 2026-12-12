// The wife: her body and what she knows how to do. She is the house's
// primary: she acts on her cues and fixes what she sees.

import { followPath, headingTo, wrap, dist, dirOf } from "../world/body.mjs";
import { path, SPOTS } from "../world/places.mjs";
import { doorEdge } from "../house/door_opening.mjs";

export const name = "wife";
export const gait = { accel: 1.4, decel: 2.0, yawRate: 2.4, yawAccel: 8 };
const WALK = 1.1, STEP_BACK = 0.45;
// How far her hand reaches from where she stands.
const REACH = 0.95;
export const poseRates = { reach: 3 };

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, heading, speed: 0, yaw: 0, odometer: 0, at: spot, pose: { reach: 0 } };
}

const turned = (me, heading) => Math.abs(wrap(heading - me.heading)) < 0.06 && Math.abs(me.yaw) < 0.15;

export const tasks = {
  walk(me, view, s, mem) {
    mem.points = mem.points ?? path(me.at, s.to);
    const out = followPath(me, mem.points, mem, WALK, gait);
    if (out.done) me.at = s.to;
    return { walk: out, pose: { reach: 0 }, done: out.done };
  },
  "faces the knob"(me, view) {
    const h = headingTo([me.x, me.z], doorEdge(view.world.door.angle));
    return { walk: { speed: 0, heading: h }, pose: { reach: 0.5 }, done: turned(me, h) };
  },
  "faces"(me, view, s) { return { walk: { speed: 0, heading: s.heading }, pose: { reach: 0 }, done: turned(me, s.heading) }; },
  // Her hand on the knob, she pulls the door toward her and steps back as
  // it comes, out of its way; once it is swinging well, she lets go and it
  // swings on to its stop.
  "opens the door"(me, view, s, mem) {
    const d = view.world.door, knob = doorEdge(d.angle), here = [me.x, me.z];
    const holding = !mem.letGo && dist(here, knob) < REACH && d.angle < 0.9;
    if (!holding) mem.letGo = true;
    // How far she still has to step back (straight back from where she faces).
    const [dx, dz] = dirOf(me.heading), to = SPOTS[s.to];
    const left = -((to[0] - me.x) * dx + (to[1] - me.z) * dz);
    const back = left > 0.02 ? -Math.min(STEP_BACK, Math.sqrt(2 * gait.decel * 0.8 * left)) : 0;
    const done = mem.letGo && left <= 0.02 && Math.abs(me.speed) < 0.02;
    if (done) me.at = s.to;
    return { walk: { speed: back, heading: me.heading }, pose: { reach: holding ? 1 : 0 }, door: holding && d.omega < 1.5 ? 6 : 0, done };
  },
  // She pushes it shut, and waits for it to latch.
  "shuts the door"(me, view, s, mem) {
    const d = view.world.door, edge = doorEdge(d.angle), h = headingTo([me.x, me.z], edge);
    if (!mem.pushed) {
      // A firm push: once her hand is on it, she drives it until it swings
      // fast enough to latch on its own, or it leaves her reach.
      const inReach = dist([me.x, me.z], edge) < REACH + 0.1;
      if (inReach && turned(me, h)) mem.pushing = true;
      mem.pushed = mem.pushing && (d.omega <= -2.1 || !inReach);
      return { walk: { speed: 0, heading: h }, pose: { reach: 1 }, door: mem.pushing && !mem.pushed ? -14 : 0 };
    }
    return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0 }, done: d.angle === 0 && d.omega === 0 };
  },
};

// Standing: still, but for small shifts.
export function standing(me, view) {
  return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0 } };
}
