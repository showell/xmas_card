// Lying, the dog watches (watches.mjs): only his neck turns; his body
// never turns on the ground. (At attention, he turns as a dog does:
// attention.mjs.)

import { gazesAtFocus } from "./watches.mjs";

export function liesWatching(me, view) {
  return { posture: "lying", look: gazesAtFocus(me, view), pose: { wag: 0.3, down: 1 } };
}
