// The cat hops down from where he stands onto something lower, quietly (scene mischief: the
// armchair's arm to its seat, the seat to the floor): he turns to where he'll land, gathers low, and
// hops, a small spring (HOP), up a little to clear what he leaves, after a slow, quiet turn and gather; he lands, his legs taking it, his
// eyes on what he watches all the way.
//
// The task: "hops down", `to` [x, z], `onto` the height he lands at (metres; the floor if not
// given). Done when he lands; on the floor, "the cat lands" (the editor's cue: scene the-oven's
// box grows to a split screen).
//
//   hopsDown(me, view, s, mem) -> decision   its `leap` starts his flight (world/flight.mjs)
// It remembers his heading to where he lands (`mem.heading`) and that he is off (`mem.hopped`).

import { headingTo, wrap } from "../../world/ground.mjs";
import { leap } from "../../world/flight.mjs";
import { PUSH, AIR, poseRates } from "./poses.mjs";
import { watches } from "./watches.mjs";
import { LOW } from "./stalks.mjs";

// How hard he springs up, m/s: a hop; how quickly he turns to it on his feet, and in the air.
const HOP = 1.2;
const TURN = { accel: 2, decel: 3, yawRate: 1.2, yawAccel: 4 };
// He gathers slowly, quietly (poses.mjs `leap`, a second).
const GATHER = 0.8;
// Turned to within this of where he'll land (radians), he gathers.
const SQUARE = 0.15;
// In the air, a hop: halfway from gathered to stretched out (poses.mjs `leap`), not a leap's full reach.
const HOPPING = (PUSH + AIR) / 2;

export function hopsDown(me, view, s, mem) {
  const here = [me.x, me.z], look = { ...watches(me, view), rise: LOW };
  if (mem.hopped && !me.flight) {
    const events = s.onto === undefined && !mem.landed ? [{ name: "the cat lands" }] : [];
    mem.landed = true;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...look, leap: 0 }, done: true, keep: true, events };
  }
  mem.heading = mem.heading ?? headingTo(here, s.to);
  const turned = { walk: { speed: 0, heading: mem.heading }, gait: TURN };
  if (me.flight) return { ...turned, pose: { ...look, leap: HOPPING } };
  if (Math.abs(wrap(mem.heading - me.heading)) > SQUARE) return { ...turned, pose: { ...look, leap: 0 } };
  if (me.pose.leap < PUSH - 1e-9) return { ...turned, pose: { ...look, leap: PUSH }, poseRates: { ...poseRates, leap: GATHER } };
  mem.hopped = true;
  return { ...turned, pose: { ...look, leap: HOPPING }, leap: leap(here, me.y, s.to, HOP, s.onto ?? 0) };
}
