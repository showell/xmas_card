// A point moved along one straight line, easing in and out (pace/eased_axis
// along the line's length), so every component arrives together and the
// path is the line, not a curve made by easing each number on its own.
// Called once a frame; its progress lives in `mem` (a task's memory).
//
//   easedMove(mem, from, to, top, accel) -> the point this frame
//     from, to   points (arrays of numbers, same units); the line is fixed
//                the first time it is called with this `mem`
//     top        its top speed along the line (units a second)
//     accel      how fast that speed may change (units a second squared)
//   arrived(mem) -> true once it is at `to`, at rest

import { DT } from "../world/clock.mjs";
import { easedRate } from "./eased_axis.mjs";

export function easedMove(mem, from, to, top, accel) {
  if (!mem.line) mem.line = { from: [...from], to: [...to], length: Math.hypot(...to.map((v, i) => v - from[i])), along: 0, rate: 0 };
  const L = mem.line;
  if (L.length > 0) {
    L.rate = easedRate(L.rate, L.length - L.along, top, accel);
    L.along = Math.min(L.length, L.along + L.rate * DT);
    if (L.length - L.along < 1e-6 && Math.abs(L.rate) < accel * DT) { L.along = L.length; L.rate = 0; }
  }
  const k = L.length > 0 ? L.along / L.length : 1;
  return L.from.map((v, i) => v + (L.to[i] - v) * k);
}

export const arrived = (mem) => !!mem.line && mem.line.along === mem.line.length && mem.line.rate === 0;
