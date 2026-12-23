// The cat on the sill, alert and natural (his standing orders): he
// watches his focus (`me.watching`) with his head and eyes (head_aim.mjs);
// his eyes are wide but for the odd slow blink; his ears flick back and
// forth all the while; for half a second after a sound starts or after he
// notices something, his tail tip twitches. Up and alert once he has
// noticed something (`me.alert`). Coy (`me.coy`: "alert but coy", Steve 12-23: "it's trying
// not to draw too much attention"), he lies low, and his ears flick only now and then
// (COY_FLICK), never all the while.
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

// Coy, his ears flick for EARS seconds once in every COY_FLICK.
const COY_FLICK = 3.7, EARS = 0.5;

export function watches(me, view) {
  const t = view.t, { nod, turn } = headAim(me, view.world, t);
  // A sound that starts (not one going on, like an engine) flicks his ears.
  if (heardStart(me, view)) me.heardAt = t;
  const since = Math.min(t - (me.heardAt ?? -9), t - (me.noticedAt ?? -9));
  const twitch = since < 0.5 ? 1 : 0;
  const flick = me.coy ? (t % COY_FLICK < EARS ? (t % COY_FLICK < EARS / 2 ? 1 : 0) : 0.5) : 0.5 + 0.5 * Math.sin(t * 1.7);
  return { eye: blinks(t) ? 0.15 : 1, flick, twitch, nod, turn, rise: me.alert && !me.coy ? 1 : 0, leap: 0 };
}
