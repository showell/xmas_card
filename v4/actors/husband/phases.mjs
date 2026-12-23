// A routine's phases in seconds: each from its first frame to the first
// frame of the next (the last, to the routine's end and a frame on).
//
//   phasesOf(names, phaseAt, seconds) -> { [name]: [from, to] seconds }
//     phaseAt(t, n) -> the phase's index at second t, the n-th frame

import { DT } from "../../world/clock.mjs";

export function phasesOf(names, phaseAt, seconds) {
  const firsts = [];
  for (let n = 0, t = 0; t <= seconds + 1e-9; n++, t = n * DT) { const p = phaseAt(t, n); if (firsts[p] === undefined) firsts[p] = t; }
  return Object.fromEntries(names.map((name, i) => [name, [firsts[i], firsts[i + 1] ?? seconds + DT]]));
}
