// Down, the dog watches his owner, his head and eyes on his owner's face,
// and shuffles round, very gradually, to keep his owner before him (quicker
// if his owner nears the end of his neck's reach). He never gets up, and
// never walks a step. If he is still moving when told, he stops first.

import { headingTo, wrap } from "../../world/ground.mjs";
import { LYING_GAIT, SHUFFLE } from "./gaits.mjs";
import { REACH_SAFE, gazesAtOwner } from "./neck.mjs";

export function liesWatching(me, view) {
  const owner = view.world.actors.husband, here = [me.x, me.z];
  const toOwner = headingTo(here, [owner.x, owner.z]);
  const look = gazesAtOwner(me, view);
  if (Math.abs(me.speed) > 0.02) { me.posture = "stand"; return { walk: { speed: 0, heading: me.heading }, look, pose: { wag: 0.4, down: 0 } }; }
  me.posture = "lying";
  const gait = Math.abs(wrap(toOwner - me.heading)) > REACH_SAFE ? SHUFFLE : LYING_GAIT;
  return { walk: { speed: 0, heading: toOwner }, gait, look, pose: { wag: 0.3, down: 1 } };
}

// The task: he stops where he is and lies down, and stays down: from now on
// he watches his owner from there (his standing orders, `me.down`).
export function liesDown(me, view) {
  me.down = true;
  const out = liesWatching(me, view);
  return { ...out, done: me.posture === "lying" };
}
