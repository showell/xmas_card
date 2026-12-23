// The husband playing his routine for bringing the tree in (routine.mjs)
// as his directions in scene entering-house: a task per phase (husband/plays.mjs
// playsFrom), his head his own. The routine is planned once per set of marks,
// the ones his call sheet's "drags it in" direction hands him (its `marks`).
//
//   bringInFor(marks) -> routine   his routine (routine.mjs bringIn) for those marks, made once
//   bringInTasks                   his tasks, by the call sheet's names: one per phase (routine.mjs PHASES)

import { bringIn, PHASES } from "./routine.mjs";
import { playsFrom } from "../plays.mjs";

const MADE = new Map();
export function bringInFor(marks) {
  if (!MADE.has(marks)) MADE.set(marks, bringIn(marks));
  return MADE.get(marks);
}
const plays = playsFrom((view) => bringInFor(view.scene.cast.husband.steps.find((s) => s.do === "drags it in").marks));

export const bringInTasks = Object.fromEntries(PHASES.map((p) => [p, plays(p, p)]));
