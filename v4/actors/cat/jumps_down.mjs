// The cat jumps down off the sill into the room, as a cat does: once he
// is up and has had his look (LOOK seconds), he gathers and springs,
// twisting in toward the room as he pushes off and in the air (a cat
// turns in the air; he never spins round on the sill). He falls behind the
// wall below the window, lands, and on the floor he idles.
//
// The task: he jumps down to `to`, a spot on the floor (world/places.mjs
// SPOTS). Done when he lands ("the cat lands").
//
//   jumpsDown(me, view, s, mem) -> decision   the "jumps down" task; its
//                                             `leap` starts his flight (world/flight.mjs)
// It remembers his heading into the room (`mem.heading`) and that he has
// begun to gather (`mem.gathering`); it writes nothing on `me`.

import { SPOTS } from "../../world/places.mjs";
import { headingTo } from "../../world/ground.mjs";
import { leap } from "../../world/flight.mjs";
import { PUSH, AIR } from "./poses.mjs";
import { idle, atRest } from "./at_rest.mjs";

// Leaping, he twists his body round: from the push, and on in the air.
const TWIST = { accel: 2, decel: 3, yawRate: 3, yawAccel: 15 };
// How long he looks at what he noticed before he jumps down (seconds): a
// glance, he's quick; how hard he springs up as he leaves the sill (m/s).
const LOOK = 0.35, SPRING = 1.2;

export function jumpsDown(me, view, s, mem) {
  // Landed: done, and seen to be down (the operator's cue to let him go).
  if (me.y === 0 && !me.flight) return { ...idle(me), done: true, keep: true, events: mem.gathering ? [{ name: "the cat lands" }] : [] };
  const to = SPOTS[s.to], here = [me.x, me.z];
  mem.heading = mem.heading ?? headingTo(here, to);
  const inward = { walk: { speed: 0, heading: mem.heading }, gait: TWIST };
  if (me.flight) return { ...idle(me), ...inward };
  const look = atRest(me, view);
  if (!mem.gathering && (me.pose.rise < 0.98 || view.t - me.noticedAt < LOOK)) return look;
  // He gathers (his head and body turning in toward the room), and at the push, he's off.
  mem.gathering = true;
  const pose = { ...look.pose, nod: 0, turn: 0, leap: PUSH };
  if (me.pose.leap < PUSH - 1e-9) return { ...inward, pose };
  return { ...inward, pose: { ...pose, leap: AIR }, leap: leap(here, me.y, to, SPRING) };
}
