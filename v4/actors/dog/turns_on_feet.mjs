// The dog turning on the spot on his feet, unhurried: his paws tread as he
// turns (`me.treads`, how far they have gone, moves his legs: draw/dog/
// trot.mjs). Returns his choice while he turns, or null once he faces
// `heading`; then he plants himself, with no turn left in him.

import { DT } from "../../world/clock.mjs";
import { wrap } from "../../world/ground.mjs";
import { TURNING } from "./gaits.mjs";

// How far his paws travel for each radian he turns (metres).
const TREAD = 0.25;

export function turnsOnFeet(me, heading) {
  const turned = Math.abs(me.speed) < 0.02 && Math.abs(wrap(heading - me.heading)) < 0.06 && Math.abs(me.yaw) < 0.1;
  if (turned) { me.yaw = 0; return null; }
  me.treads = (me.treads ?? 0) + Math.abs(me.yaw) * DT * TREAD;
  return { walk: { speed: 0, heading }, gait: TURNING, posture: "move" };
}
