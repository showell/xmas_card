// The dog turning on the spot on his feet, unhurried (the TURNING gait):
// his paws tread as he turns (`me.treads`, metres they have gone, moves
// his legs: draw/dog/trot.mjs).
//
//   turnsOnFeet(me, heading) -> decision | null
//
// Returns his choice while he turns, or null once he is still and faces
// `heading` (within 0.06 rad, turning slower than 0.1 rad a second); then
// it sets `me.yaw` to 0, so he turns no further. Writes `me.treads`, `me.yaw`.

import { DT } from "../../world/clock.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { TURNING } from "./gaits.mjs";

// How far his paws travel for each radian he turns (metres).
const TREAD = 0.25;

export function turnsOnFeet(me, heading) {
  const turned = Math.abs(me.speed) < 0.02 && turnedTo(me, heading, 0.06, 0.1);
  if (turned) { me.yaw = 0; return null; }
  me.treads = (me.treads ?? 0) + Math.abs(me.yaw) * DT * TREAD;
  return { walk: { speed: 0, heading }, gait: TURNING, posture: "move" };
}
