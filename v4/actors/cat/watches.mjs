// The cat on the sill, alert and natural (his standing orders): he
// watches his focus (`me.watching`) with his head and eyes (head_aim.mjs);
// his eyes are wide but for the odd slow blink; his ears flick back and
// forth all the while; for half a second after a sound starts or after he
// notices something, his tail tip twitches. Up and alert once he has
// noticed something (`me.alert`).
//
//   watches(me, view) -> pose   targets for his pose numbers (poses.mjs);
//                               writes `me.heardAt` (seconds) when a sound starts

import { heardStart } from "../../world/hearing.mjs";
import { headAim } from "./head_aim.mjs";

// A slow blink, now and then.
function blinks(t) {
  const cycle = t % 5.3;
  return cycle > 4.6 && cycle < 5.0;
}

export function watches(me, view) {
  const t = view.t, { nod, turn } = headAim(me, view.world, t);
  // A sound that starts (not one going on, like an engine) flicks his ears.
  if (heardStart(me, view)) me.heardAt = t;
  const since = Math.min(t - (me.heardAt ?? -9), t - (me.noticedAt ?? -9));
  const twitch = since < 0.5 ? 1 : 0;
  return { eye: blinks(t) ? 0.15 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.7), twitch, nod, turn, rise: me.alert ? 1 : 0, leap: 0 };
}
