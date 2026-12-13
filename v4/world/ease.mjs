// Pose numbers ease toward their targets at a bounded rate per second, so
// a pose can't jump either. `rates` maps a key to its most change a second
// (1 for a key it lacks); a number with no value yet, or a target that
// isn't a number, is set at once.
//
//   easeNumbers(cur, target, rates, dt = DT)   moves `cur`'s keys in place

import { DT } from "./clock.mjs";
import { approach } from "./numbers.mjs";

export function easeNumbers(cur, target, rates, dt = DT) {
  for (const k of Object.keys(target)) {
    if (typeof target[k] !== "number") { cur[k] = target[k]; continue; }
    cur[k] = cur[k] === undefined ? target[k] : approach(cur[k], target[k], (rates[k] ?? 1) * dt);
  }
}
