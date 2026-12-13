// The dog up on all fours, watching (`me.attention` "up"): still, unless
// `toward` is past a lazy turn of his neck (`pastLazy`, attention.mjs);
// then he turns on his feet till he faces it ("turning", turns_on_feet.mjs).
//
//   standsWatching(me, toward, pastLazy, look) -> decision
//
// `toward`: the heading he'd turn to (radians); `pastLazy`: whether it is
// past a lazy turn; `look`: the point he looks at, passed through. Writes
// `me.attention` and clears `me.paws` (up, his paws are no longer planted).

import { turnsOnFeet } from "./turns_on_feet.mjs";

const UP = { wag: 0.5, down: 0, rise: 0 };

export function standsWatching(me, toward, pastLazy, look) {
  me.paws = null;
  if (me.attention === "turning" || pastLazy) {
    const turn = turnsOnFeet(me, toward);
    me.attention = turn ? "turning" : "up";
    if (turn) return { ...turn, look, pose: UP };
  }
  return { posture: "stand", look, pose: UP };
}
