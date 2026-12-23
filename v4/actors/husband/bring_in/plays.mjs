// The husband playing his routine for bringing the tree in (routine.mjs)
// as his directions in scene entering-house: a task per phase (husband/plays.mjs
// playsFrom), his head his own. The routine is planned once, from the
// scene's marks (scenes/entering_house_marks.mjs).
//
//   bringInFor() -> routine     his routine (routine.mjs bringIn), made once
//   bringInTasks                his tasks, by the call sheet's names: one per phase (routine.mjs PHASES)

import { bringIn, PHASES } from "./routine.mjs";
import { playsFrom } from "../plays.mjs";
import { MARKS } from "../../../scenes/entering_house_marks.mjs";

let made = null;
export const bringInFor = () => (made = made ?? bringIn(MARKS));
const plays = playsFrom(bringInFor);

export const bringInTasks = Object.fromEntries(PHASES.map((p) => [p, plays(p, p)]));
