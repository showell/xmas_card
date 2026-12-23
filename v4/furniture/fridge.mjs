// The fridge: a tall white box, its door's two handles on its front (its
// left edge, as it faces), both blocks. It stands against a wall; we never
// see it open in this card. Metres; it faces `heading`.
//
//   SIZE                   its width, height and depth
//   blocks(p) -> [block]   p { at [x, z], heading }
//   colourOf(name) -> hex  a block's colour, by its name

import { block, upright } from "../draw/block.mjs";

export const SIZE = { across: 0.75, tall: 1.7, deep: 0.7 };
const COLOURS = { body: "#e9edf0", "upper handle": "#9aa3ab", "lower handle": "#9aa3ab" };
// The handles: on its front, near its left edge (as it faces), one each for the freezer and the fridge below.
const HANDLE = { across: 0.03, deep: 0.04, from: 0.08 };

export function blocks({ at, heading }) {
  const f = [Math.sin(heading), Math.cos(heading)], r = [Math.cos(heading), -Math.sin(heading)];
  const front = (side, ahead) => [at[0] + r[0] * side + f[0] * ahead, at[1] + r[1] * side + f[1] * ahead];
  const h = front(-SIZE.across / 2 + HANDLE.from, SIZE.deep / 2 + HANDLE.deep / 2);
  return [
    block("body", upright(at, 0, heading, [SIZE.across, SIZE.tall, SIZE.deep])),
    block("upper handle", upright(h, 1.25, heading, [HANDLE.across, 0.3, HANDLE.deep])),
    block("lower handle", upright(h, 0.55, heading, [HANDLE.across, 0.45, HANDLE.deep])),
  ];
}
export const colourOf = (n) => COLOURS[n];
