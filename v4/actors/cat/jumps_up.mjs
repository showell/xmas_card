// The cat jumps up onto something (the armchair's seat): from the floor
// beside it he gathers and springs (SPRING), twisting in the air to land
// facing `facing` (a cat turns in the air), and comes down on it at its
// height. On it, he settles: he lies down where he lands (no longer
// alert), and watches.
//
// The task: "jumps up", `to` (a spot), `onto` (its height, metres),
// `facing` (radians). Done when he lands: "the cat settles on the armchair".
//
//   jumpsUp(me, view, s, mem) -> decision   its `leap` starts his flight (world/flight.mjs)

import { SPOTS } from "../../world/places.mjs";
import { leap } from "../../world/flight.mjs";
import { PUSH, AIR, idlePose } from "./poses.mjs";
import { watches } from "./watches.mjs";

// How hard he springs up, m/s; in the air he twists round this quickly.
const SPRING = 3.5;
const TWIST = { accel: 2, decel: 3, yawRate: 5, yawAccel: 25 };

export function jumpsUp(me, view, s, mem) {
  const to = SPOTS[s.to];
  if (mem.leapt && !me.flight) { me.alert = false; return { walk: { speed: 0, heading: me.heading }, pose: watches(me, view), events: [{ name: "the cat settles on the armchair" }], done: true, keep: true }; }
  if (me.flight) return { walk: { speed: 0, heading: s.facing }, gait: TWIST, pose: idlePose(true) };
  // He gathers, then springs.
  const pose = { ...watches(me, view), rise: 1, leap: PUSH };
  if (me.pose.leap < PUSH - 1e-9) return { walk: { speed: 0, heading: me.heading }, pose };
  mem.leapt = true;
  return { walk: { speed: 0, heading: s.facing }, gait: TWIST, pose: { ...pose, leap: AIR }, leap: leap([me.x, me.z], me.y, to, SPRING, s.onto) };
}
