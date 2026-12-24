// Slowing for corners: a walker going round a corner of his way slows into it, the more the sharper
// it is, so he comes round it on his way and doesn't swing wide of it (scene to-the-kitchen: square
// through a doorway off the hall). Points [x, z], metres.
//
//   cornering(w, points, leg, pace, decel) -> the top speed this frame, m/s: `pace`, held down so he
//     can brake (at `decel`, m/s each second) to the corner's own speed by the corner (point `leg`)

import { dist, headingTo, wrap } from "../world/ground.mjs";

// Round a right angle, a share of his pace (a straight way, all of it).
const SQUARE = 0.3;
// He turns for the next leg this far short of a corner (pace/follow_path.mjs): slowed by then.
const TURN_IN = 0.35;

export function cornering(w, points, leg, pace, decel) {
  if (leg >= points.length - 1) return pace;
  const here = [w.x, w.z], c = points[leg], turn = Math.abs(wrap(headingTo(c, points[leg + 1]) - headingTo(here, c)));
  const round = pace * Math.max(SQUARE, Math.cos(Math.min(turn, Math.PI / 2)));
  return Math.min(pace, Math.sqrt(round * round + 2 * decel * Math.max(0, dist(here, c) - TURN_IN)));
}
