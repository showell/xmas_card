// The dog flinches, lying, at something sudden close by (the tree springing
// open across the room): his front end jerks up onto his paws (`rise`),
// his ears go back, and he scoots back a little, away from it (SCOOT, in
// JOLT); he holds a moment, wary (HOLD), then settles back down. He never
// runs: his owner did it, on purpose, and nothing chases him. His eyes stay
// on his owner all the while (watches.mjs: the number one invariant).
//
// The task: "flinches", `from` (a thing in the world by name: "tree").
// Done when he has settled.
//
//   flinches(me, view, s, mem) -> decision

import { DT } from "../../world/clock.mjs";
import { pointAt, TREE_HALF } from "../../props/tree.mjs";
import { gazesAtFocus } from "./watches.mjs";

// The jolt and the hold, seconds; how far he scoots back, metres; how fast he
// rises and settles (his pose's rate, a second).
const JOLT = 0.25, HOLD = 0.7, SCOOT = 0.12;
const QUICK = { rise: 8, down: 1.5, wag: 3 }, SLOW = { rise: 1.2, down: 1.5, wag: 3 };

export function flinches(me, view, s, mem) {
  mem.t = (mem.t ?? 0) + DT;
  const look = gazesAtFocus(me, view);
  if (mem.t <= JOLT) {
    // Back, away from it: along his heading or against it, whichever leads away.
    const m = pointAt(view.world.tree, TREE_HALF), away = Math.sin(me.heading) * (me.x - m[0]) + Math.cos(me.heading) * (me.z - m[2]) >= 0 ? 1 : -1;
    return { posture: "lying", look, pose: { wag: 0, down: 1, rise: 0.8 }, poseRates: QUICK, walk: { speed: (away * SCOOT) / JOLT, heading: me.heading }, gait: { accel: 20, decel: 20, yawRate: 0, yawAccel: 0 } };
  }
  const done = mem.t > JOLT + HOLD && me.pose.rise < 0.02;
  return { posture: "lying", look, pose: { wag: 0, down: 1, rise: mem.t > JOLT + HOLD ? 0 : 0.8 }, poseRates: SLOW, walk: { speed: 0, heading: me.heading }, done };
}
