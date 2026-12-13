// The cat on the sill, alert and natural (his standing orders): he
// watches his focus with his head and eyes (head_aim.mjs); his eyes are
// wide but for the odd slow blink; his ears flick, and flick hard at a
// sound or when he notices something; his tail tip twitches then. Up and
// alert once he has noticed something (`me.alert`). Returns his pose
// numbers (poses.mjs).

import { listens } from "../../world/hearing.mjs";
import { headAim } from "./head_aim.mjs";

// A slow blink, now and then.
function blinks(t) {
  const cycle = t % 5.3;
  return cycle > 4.6 && cycle < 5.0;
}

export function watches(me, view) {
  const t = view.t, { nod, look } = headAim(me, view.world, t);
  // A sound that starts (not one going on, like an engine) flicks his ears.
  if (listens(me, view)) me.heardAt = t;
  const since = Math.min(t - (me.heardAt ?? -9), t - (me.noticedAt ?? -9));
  const twitch = since < 0.5 ? 1 : 0;
  return { eye: blinks(t) ? 0.15 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.7), twitch, nod, look, rise: me.alert ? 1 : 0, leap: 0 };
}
