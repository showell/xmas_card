// The cat walks somewhere, on his feet, at an easy trot (WALK): not his
// full speed, a cat who knows where he is going and has all the time in
// the world. He follows a way of spots (world/places.mjs SPOTS, by name, or
// points [x, z]) and stops at its end, his head on what he watches. Nobody
// steps on a cat: while someone big is near him (NEAR), he waits, still,
// watching, and goes on once they have passed.
//
// The task: "walks to", `way` (a list of spots or points). Done when he
// has stopped at its end.
//
//   walksTo(me, view, s, mem) -> decision
//   GAIT   his body's limits walking

import { SPOTS } from "../../world/places.mjs";
import { followPath } from "../../pace/follow_path.mjs";
import { watches } from "./watches.mjs";

const WALK = 1.6;
// Someone this close, metres, and he waits.
const NEAR = 1.2;
export const GAIT = { accel: 3, decel: 4, yawRate: 4, yawAccel: 18 };

export function walksTo(me, view, s, mem) {
  mem.points = mem.points ?? s.way.map((p) => (typeof p === "string" ? SPOTS[p] : p));
  const look = watches(me, view), big = ["husband", "wife"].map((n) => view.world.actors[n]).filter(Boolean);
  if (big.some((b) => Math.hypot(b.x - me.x, b.z - me.z) < NEAR)) return { walk: { speed: 0, heading: me.heading }, gait: GAIT, pose: { ...look, rise: 1, leap: 0 } };
  const out = followPath(me, mem.points, mem, WALK, GAIT);
  return { walk: { speed: out.speed, heading: out.heading }, gait: GAIT, pose: { ...look, rise: 1, leap: 0 }, done: !!out.done && Math.abs(me.speed) < 0.02 };
}
