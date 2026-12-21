// The marks for the operator's right edge (operator.mjs): just past what
// he keeps in frame (with a margin), or just short of what he leaves out
// (the door, trim and all). A mark that leaves something out names it,
// `leaves`: its outermost trim. Places [x, z], metres.
//
//   MARKS   name -> { at, keep, leaves? }: "the cat" (just past him on the sill), "the door"
//           (just past its right jamb), "short of the door" (just left of it and its trim)

import { PLAN } from "../world/plan.mjs";

export const MARKS = {
  "the cat": { at: [PLAN.spots.sill[0] + 0.4, PLAN.spots.sill[1]], keep: true },
  "the door": { at: [PLAN.door.b + 0.3, PLAN.F], keep: true },
  "short of the door": { at: [PLAN.door.a - 0.15, PLAN.F], keep: false, leaves: [PLAN.door.a - 0.1, PLAN.F] },
};
