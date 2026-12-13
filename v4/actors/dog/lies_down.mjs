// The task "lies down": the dog stops where he is, turns on his feet to
// face his owner (turns_on_feet.mjs), lies down facing him, and stays
// down: from then on he watches from there (his standing orders, `me.down`).
//
//   liesDown(me, view, s, mem) -> decision   done once he faces his owner
//
// Writes `me.down` (true) and `mem.facing`; his gaze is on his owner
// throughout (watches.mjs).

import { headingTo } from "../../world/ground.mjs";
import { ownerOf } from "./owner.mjs";
import { gazesAtOwner } from "./watches.mjs";
import { turnsOnFeet } from "./turns_on_feet.mjs";
import { liesWatching } from "./lies_watching.mjs";

export function liesDown(me, view, s, mem) {
  me.down = true;
  const owner = ownerOf(me, view.world), toOwner = headingTo([me.x, me.z], [owner.x, owner.z]);
  if (!mem.facing) {
    const look = gazesAtOwner(me, view), turn = turnsOnFeet(me, toOwner);
    if (turn) return { ...turn, look, pose: { wag: 0.4, down: 0 } };
    mem.facing = true;
  }
  return { ...liesWatching(me, view), done: true, keep: true };
}
