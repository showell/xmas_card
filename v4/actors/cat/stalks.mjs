// The cat stalks (scene mischief, Steve 12-24: "somewhat steadily and stealthily"): a slow,
// steady walk, low on his legs (LOW), along a way of points, his eyes on what he watches. Up
// where he is (the armchair's seat) or on the floor: he walks at the height he is at. Hunting, on
// the floor, slower still and close to the ground ("When cats hunt, they walk close to the ground.
// They are like a lion in the savannah").
//
// The task: "stalks", `way` (points [x, z]), `hunting` (true: HUNT). Done when he has stopped at its end.
//
//   stalks(me, view, s, mem) -> decision
//   STALK   his pace, m/s
//   LOW     how far up on his legs he goes, stalking (poses.mjs `rise`): low, but walking
//   HUNT    hunting: { pace, rise }, just high enough to walk (cat/stride.mjs: from half up)
//   GAIT    his body's limits stalking: he eases into it and out of it

import { followPath } from "../../pace/follow_path.mjs";
import { watches } from "./watches.mjs";

export const STALK = 0.2, LOW = 0.8;
export const HUNT = { pace: 0.16, rise: 0.55 };
export const GAIT = { accel: 0.8, decel: 1.2, yawRate: 2, yawAccel: 6 };

export function stalks(me, view, s, mem) {
  const [pace, rise] = s.hunting ? [HUNT.pace, HUNT.rise] : [STALK, LOW], out = followPath(me, s.way, mem, pace, GAIT);
  return { walk: { speed: out.speed, heading: out.heading }, gait: GAIT, pose: { ...watches(me, view), rise, leap: 0 }, done: !!out.done };
}
