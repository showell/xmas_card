// The cat stalks (scene mischief, Steve 12-24: "somewhat steadily and stealthily"): a slow,
// steady walk, low on his legs (LOW), along a way of points, his eyes on what he watches. Up
// where he is (the armchair's seat) or on the floor: he walks at the height he is at. Hunting, on
// the floor, slower still, long and low, prowling ("When cats hunt, they walk close to the ground.
// They are like a lion in the savannah"; "a little sleeker ... stretch out its body more"), his eyes
// on his prey, but for one check about halfway ("mostly focused on the hunt ... with just one check of
// the door and dog when it's about halfway across").
//
// The task: "stalks", `way` (points [x, z]); `hunting` (HUNT); `eyes` (what he watches: a subject
// or a point [x, y, z]); `check` { at (the share of the way), looks (subjects, a glance each) }.
// Done when he has stopped at its end.
//
//   stalks(me, view, s, mem) -> decision
//   STALK   his pace, m/s
//   LOW     how far up on his legs he goes, stalking (poses.mjs `rise`): low, but walking
//   HUNT    hunting: his pace, and how far he prowls (poses.mjs `prowl`)
//   GAIT    his body's limits stalking: he eases into it and out of it

import { DT } from "../../world/clock.mjs";
import { followPath, pathLeft } from "../../pace/follow_path.mjs";
import { watches } from "./watches.mjs";
import { GLANCE } from "./scans.mjs";

export const STALK = 0.2, LOW = 0.8;
export const HUNT = { pace: 0.16, prowl: 1 };
export const GAIT = { accel: 0.8, decel: 1.2, yawRate: 2, yawAccel: 6 };

export function stalks(me, view, s, mem) {
  const here = [me.x, me.z];
  mem.total = mem.total ?? pathLeft(here, s.way, 0);
  // His eyes: on `eyes`, but for the check, a glance at each of its looks, once he is that far along.
  if (s.eyes) me.watching = s.eyes;
  const along = 1 - pathLeft(here, s.way, mem.leg ?? 0) / (mem.total || 1);
  if (s.check && mem.checkFrom === undefined && along >= s.check.at) mem.checkFrom = view.t;
  if (mem.checkFrom !== undefined) { const k = Math.floor((view.t - mem.checkFrom) / GLANCE); if (k < s.check.looks.length) me.watching = s.check.looks[k]; }
  const out = followPath(me, s.way, mem, s.hunting ? HUNT.pace : STALK, GAIT);
  const body = s.hunting ? { rise: 1, prowl: HUNT.prowl } : { rise: LOW, prowl: 0 };
  return { walk: { speed: out.speed, heading: out.heading }, gait: GAIT, pose: { ...watches(me, view), ...body, leap: 0 }, done: !!out.done };
}
