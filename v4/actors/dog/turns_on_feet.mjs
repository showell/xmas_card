// The dog turning on the spot on his feet, unhurried: his paws tread as he
// turns (`me.treads`, how far they have gone, moves his legs: draw/dog/
// trot.mjs). Returns his choice while he turns, or null once he faces
// `heading`; then his turn rate is spent (`me.yaw` 0), so he turns no
// further.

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
