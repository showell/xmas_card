// The husband playing his routine for decorating (routine.mjs) as his
// direction "decorates" in scene decorating: his body and pose as the plan has
// them, frame by frame, his eyes on what the plan has him look at (the next
// ball in the box, then where it goes), the balls out of the box where his
// plan has them. The routine is planned once per set of marks, the ones the
// direction hands him (its `marks`), with the director's `most`.
//
//   decoratingFor(marks) -> routine   (routine.mjs decorates), made once
//   decorates(me, view, s, mem) -> decision   the task

import { decorates as plan } from "./routine.mjs";
import { eyesOn } from "../glances.mjs";
import { DT } from "../../../world/clock.mjs";

const MADE = new Map();
export function decoratingFor(marks) {
  if (!MADE.has(marks)) MADE.set(marks, plan(marks));
  return MADE.get(marks);
}

export function decorates(me, view, s, mem) {
  const r = decoratingFor(s.marks), t = (mem.t = mem.t === undefined ? 0 : mem.t + DT);
  if (t > r.seconds + 1e-9) return { done: true };
  const f = r.at(t), head = eyesOn(me, view, f.eyes);
  return { placed: { body: f.body, pose: f.pose }, pose: { headTurn: head.headTurn ?? 0, headTilt: head.headTilt ?? f.pose.headTilt }, ornaments: f.ornaments, events: f.events, sounds: f.sounds };
}
