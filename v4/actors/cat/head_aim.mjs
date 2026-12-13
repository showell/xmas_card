// The cat's head and eyes on his focus (look/focus.mjs): his head points
// where it is, down at the dog just below the window or level at the
// husband across the lawn (the drawing is side on, so pointing is turning
// the head down or up: `nod`), and his eyes do the rest (`look`). His body
// stays as it lies. Returns { nod, look }, his pose numbers (poses.mjs).

import { headingTo, wrap, dist } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";
import { whereIs } from "../../look/focus.mjs";

// How high on each he looks (metres): the husband's head (his truck's cab
// while he drives), the dog.
function heightOn(world, who) {
  if (who === "husband" && world.actors.husband.riding) return 1.2;
  return who === "dog" ? 0.4 : 1.4;
}

export function headAim(me, world, t) {
  const at = whereIs(world, me.watching), y = heightOn(world, me.watching), here = [me.x, me.z];
  const off = wrap(headingTo(here, at) - me.heading);
  const elevation = steepness(y - (me.y + 0.25), dist(here, at));
  // A slow bob of the head as he watches.
  const nod = clamp(-elevation * 2.5 + 0.08 * Math.sin(t * 0.9), -0.4, 1.0);
  return { nod, look: clamp(off * 1.5, -1, 1) };
}
