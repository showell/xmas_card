// The cat at rest (his standing orders): on the sill, watching (watches.mjs);
// in the air, stretched out for the landing; on the floor, out of sight,
// landed and still. He stays where he is and keeps his heading.
//
//   atRest(me, view) -> decision   his standing orders, wherever he is
//   idle(me) -> decision           in the air or on the floor

import { idlePose } from "./poses.mjs";
import { watches } from "./watches.mjs";

// In the air (`me.flight`) or on the floor.
export function idle(me) {
  return { walk: { speed: 0, heading: me.heading }, pose: idlePose(!!me.flight) };
}

// On the floor (`me.y` 0) or in the air, idle; on the sill, watching.
export function atRest(me, view) {
  if (me.y === 0 || me.flight) return idle(me);
  return { walk: { speed: 0, heading: me.heading }, pose: watches(me, view) };
}
