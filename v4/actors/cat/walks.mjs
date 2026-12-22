// The cat on the move: a dash, agile (RUN), and in control (Steve 12-22:
// "The cat, when moving, is very agile, and will avoid getting stepped on,
// but will cut very close to your feet. The cat is in control."). He
// follows a way of spots (world/places.mjs SPOTS, by name, or points
// [x, z]) and stops at its end, his head on what he watches. He waits for
// nobody: he goes round feet at a whisker's width (the scene's way is his
// line; the sim's solids hold him to it).
//
// The task: "runs to", `way` (a list of spots or points). Done when he
// has stopped at its end.
//
//   runsTo(me, view, s, mem) -> decision
//   RUN    his speed, metres a second: quick, well short of his sprint
//   GAIT   his body's limits on the move: he gets going and pulls up in a stride or two

import { SPOTS } from "../../world/places.mjs";
import { followPath } from "../../pace/follow_path.mjs";
import { watches } from "./watches.mjs";

export const RUN = 6;
export const GAIT = { accel: 12, decel: 12, yawRate: 10, yawAccel: 60 };

export function runsTo(me, view, s, mem) {
  mem.points = mem.points ?? s.way.map((p) => (typeof p === "string" ? SPOTS[p] : p));
  const look = watches(me, view), out = followPath(me, mem.points, mem, RUN, GAIT);
  return { walk: { speed: out.speed, heading: out.heading }, gait: GAIT, pose: { ...look, rise: 1, leap: 0 }, done: !!out.done && Math.abs(me.speed) < 0.02 };
}
