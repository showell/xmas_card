// The cat on the sill, alert and natural (his standing orders): he
// watches one subject with his head and eyes (his body stays as it lies);
// his eyes are wide but for the odd slow blink; his ears flick at a sound
// or when he notices something; his tail tip twitches. Up and alert once
// he has noticed something (`me.alert`).

import { headingTo, wrap, dist } from "../../world/ground.mjs";
import { clamp } from "../../world/numbers.mjs";
import { steepness } from "../../look/aim.mjs";

// Where his subject is, and how high to look: the husband (or his truck,
// while he rides), or the dog.
function subject(world, who) {
  const a = world.actors[who], t = world.truck;
  if (who === "husband" && a.riding) return { at: [t.x, t.z], y: 1.2 };
  return { at: [a.x, a.z], y: who === "dog" ? 0.4 : 1.4 };
}

// His pose this frame, watching `me.watching`.
export function watches(me, view) {
  const t = view.t, s = subject(view.world, me.watching), here = [me.x, me.z];
  const bearing = headingTo(here, s.at), off = wrap(bearing - me.heading);
  // The head points where the subject is, down at the dog just below the
  // window or level at the husband across the lawn (the drawing is side on,
  // so pointing is turning the head down or up), and the eyes do the rest.
  const elevation = steepness(s.y - (me.y + 0.25), dist(here, s.at));
  const nod = clamp(-elevation * 2.5 + 0.08 * Math.sin(t * 0.9), -0.4, 1.0);
  const look = clamp(off * 1.5, -1, 1);
  // A slow blink now and then; an ear flick at a sound or when he notices something.
  const cycle = t % 5.3, blink = cycle > 4.6 && cycle < 5.0;
  // A sound that starts (not one going on, like an engine) flicks his ears.
  if (view.heard.some((n) => !(me.lastHeard ?? []).includes(n))) me.heardAt = t;
  me.lastHeard = view.heard;
  const since = Math.min(t - (me.heardAt ?? -9), t - (me.noticedAt ?? -9));
  const twitch = since < 0.5 ? 1 : 0;
  return { eye: blink ? 0.15 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.7), twitch, nod, look, rise: me.alert ? 1 : 0, leap: 0 };
}
