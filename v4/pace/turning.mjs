// How turning slows a body, and when a turn is done. Each walker picks the
// rule that suits how it moves:
//
//   faceFirst    turn on the spot first: no speed while off by over a
//                radian, then the square of the cosine (a person walking off)
//   curving      curve as it goes: slower the harder it turns, never below
//                `least` of its pace (the dog trotting)
//   cornerSpeed  a corner taken at `corner` m/s for each radian turned,
//                at most `top` (the dog darting)
import { wrap } from "../world/ground.mjs";

export const faceFirst = (err) => (err > 1.0 ? 0 : Math.cos(err) ** 2);
export const curving = (turn, least) => Math.max(least, (1 + Math.cos(turn)) / 2);
export const cornerSpeed = (turn, corner, top) => Math.min(top, corner / Math.max(0.1, turn));

// Has a walker turned to `heading` (within `within` radians) and stopped
// turning (its turn rate under `still`)?
export const turnedTo = (me, heading, within, still) => Math.abs(wrap(heading - me.heading)) < within && Math.abs(me.yaw) < still;
