// The husband playing his routine for bringing the tree in (routine.mjs)
// as his directions in scenes 2a and 2b: a task per phase (husband/plays.mjs
// playsFrom), his head his own. The routine is planned once, from the
// scene's marks (scenes/bring_in_marks.mjs) and the front door as it stands
// at "action" (open against its stop).
//
//   bringInFor() -> routine     his routine (routine.mjs bringIn), made once
//   bringInTasks                his tasks, by the call sheet's names: one per phase (routine.mjs PHASES)

import { bringIn, PHASES } from "./routine.mjs";
import { playsFrom } from "../plays.mjs";
import { MARKS } from "../../../scenes/bring_in_marks.mjs";
import { PLAN } from "../../../world/plan.mjs";

let made = null;
export const bringInFor = () => (made = made ?? bringIn(MARKS, { angle: PLAN.door.stopRadians, omega: 0 }));
const plays = playsFrom(bringInFor);

export const bringInTasks = Object.fromEntries(PHASES.map((p) => [p, plays(p, p)]));
