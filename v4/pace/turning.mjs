// How turning slows a body, and when a turn is done. Each walker picks the
// rule that suits how it moves. Angles are radians.
//
//   faceFirst(err) -> a fraction of its speed: turn on the spot first: none
//                while off by over a radian, then the square of the cosine
//                (a person walking off)
//   curving(turn, least) -> a fraction of its pace: curve as it goes, slower
//                the harder it turns, never below `least` (the dog trotting)
//   cornerSpeed(turn, corner, top) -> m/s: a corner taken at `corner`
//                divided by the radians turned, at most `top` (the dog darting)
//   turnedTo(me, heading, within, still) -> boolean
import { wrap } from "../world/ground.mjs";

export const faceFirst = (err) => (err > 1.0 ? 0 : Math.cos(err) ** 2);
export const curving = (turn, least) => Math.max(least, (1 + Math.cos(turn)) / 2);
export const cornerSpeed = (turn, corner, top) => Math.min(top, corner / Math.max(0.1, turn));

// Has a walker turned to `heading` (within `within` radians) and stopped
// turning (its turn rate under `still`)?
export const turnedTo = (me, heading, within, still) => Math.abs(wrap(heading - me.heading)) < within && Math.abs(me.yaw) < still;
