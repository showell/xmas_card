// The cat's head on his focus (look/focus.mjs, or a point): it turns across to it
// (`turn`, radians from his body's heading, as far as a cat's neck goes)
// and nods down to it or up (`nod`, chin down positive), as it truly lies
// from him, down at the dog just below the window or level at the husband
// across the lawn, with a slow bob as he watches. His body stays as it
// lies.
//
//   headAim(me, world, t) -> { nod, turn }   targets for those pose numbers
//                                            (poses.mjs); `t` in seconds

import { headingTo, wrap, dist } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";
import { whereIs } from "../../look/focus.mjs";

// How far round his head turns from his body (radians).
const NECK = 2.0;

// How high on each he looks (metres): the husband's head (his truck's cab
// while he drives), the dog; a spot, the tree's stand, up among its balls.
const UP_AMONG = 1.1;
function heightOn(world, who) {
  if (!world.actors[who]) return UP_AMONG;
  if (world.actors[who].riding) return 1.2;
  return who === "dog" ? 0.4 : 1.4;
}

// (What he watches may be a point [x, y, z]: the top ball on the tree, the arch.)
export function headAim(me, world, t) {
  const p = Array.isArray(me.watching) ? me.watching : null, at = p ? [p[0], p[2]] : whereIs(world, me.watching), y = p ? p[1] : heightOn(world, me.watching), here = [me.x, me.z];
  const off = wrap(headingTo(here, at) - me.heading);
  const elevation = steepness(y - (me.y + 0.15), dist(here, at));
  const nod = clamp(-elevation + 0.05 * Math.sin(t * 0.9), -0.4, 1.0);
  return { nod, turn: clamp(off, -NECK, NECK) };
}
