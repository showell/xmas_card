// The cat at rest (his standing orders): on the sill, watching (watches.mjs);
// in the air, stretched out for the landing; on the floor, out of sight,
// landed and still.

import { idlePose } from "./poses.mjs";
import { watches } from "./watches.mjs";

// In the air or on the floor.
export function idle(me) {
  return { walk: { speed: 0, heading: me.heading }, pose: idlePose(!!me.flight) };
}

export function atRest(me, view) {
  if (me.y === 0 || me.flight) return idle(me);
  return { walk: { speed: 0, heading: me.heading }, pose: watches(me, view) };
}
