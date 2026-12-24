// The cat stalks (scene mischief, Steve 12-24: "somewhat steadily and stealthily"): a slow,
// steady walk, low on his legs (LOW), along a way of points, his eyes on what he watches. Up
// where he is (the armchair's seat) or on the floor: he walks at the height he is at.
//
// The task: "stalks", `way` (points [x, z]). Done when he has stopped at its end.
//
//   stalks(me, view, s, mem) -> decision
//   STALK   his pace, m/s
//   LOW     how far up on his legs he goes, stalking (poses.mjs `rise`): low, but walking
//   GAIT    his body's limits stalking: he eases into it and out of it

import { followPath } from "../../pace/follow_path.mjs";
import { watches } from "./watches.mjs";

export const STALK = 0.35, LOW = 0.8;
export const GAIT = { accel: 0.8, decel: 1.2, yawRate: 2, yawAccel: 6 };

export function stalks(me, view, s, mem) {
  const out = followPath(me, s.way, mem, STALK, GAIT);
  return { walk: { speed: out.speed, heading: out.heading }, gait: GAIT, pose: { ...watches(me, view), rise: LOW, leap: 0 }, done: !!out.done };
}
