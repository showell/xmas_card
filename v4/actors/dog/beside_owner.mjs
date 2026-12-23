// Where the dog goes to be by his owner: a spot beside him, clear of what
// is in his way (in_his_way.mjs), on the lawn or the driveway.
//
//   picksSpotBeside(me, owner, obs) -> [x, z]   writes `me.side` (the spot's index in BESIDE)
//
// `owner` is his owner's body { x, z, heading }; `obs` the obstacles
// (world/obstacles.mjs).

import { dist } from "../../world/ground.mjs";
import { roomAt } from "../../world/places.mjs";
import { clearance } from "../../world/obstacles.mjs";
import { STRONG } from "../husband/handed.mjs";

// Spots beside his owner, [to his right, ahead of him] in metres, as his
// owner faces, in the order he prefers them: at the hand he doesn't carry
// things with, a little behind (he carries them on his strong side:
// actors/husband/handed.mjs STRONG), then the others round him.
const BESIDE = [[-1.3, -0.4], [-1.4, 0.5], [-0.3, -1.5], [1.3, -0.4], [1.4, 0.5], [-1.8, -1.4], [1.8, -1.4], [-0.3, 1.6]].map(([s, f]) => [STRONG * s, f]);

// The spot beside him he has been keeping (`me.side`), while he is within
// 2 m of it and it is not clearly blocked (0.3 m of slack, so he doesn't
// dither); else the clear one nearest him, each place down his preferences
// counting as 0.4 m farther. If none is clear, the one he kept (or the
// first) all the same.
export function picksSpotBeside(me, owner, obs) {
  const h = owner, here = [me.x, me.z];
  const fwd = [Math.sin(h.heading), Math.cos(h.heading)], right = [fwd[1], -fwd[0]];
  const spot = (i) => [h.x + right[0] * BESIDE[i][0] + fwd[0] * BESIDE[i][1], h.z + right[1] * BESIDE[i][0] + fwd[1] * BESIDE[i][1]];
  const ok = (i, slack) => {
    const p = spot(i);
    return obs.every((o) => clearance(p, o) >= -slack) && ["lawn", "driveway"].includes(roomAt(p));
  };
  if (me.side !== undefined && dist(here, spot(me.side)) < 2 && ok(me.side, 0.3)) return spot(me.side);
  let best = -1;
  for (let i = 0; i < BESIDE.length; i++) if (ok(i, 0) && (best < 0 || dist(here, spot(i)) + 0.4 * i < dist(here, spot(best)) + 0.4 * best)) best = i;
  if (best < 0) return spot(me.side ?? 0);
  me.side = best;
  return spot(best);
}
