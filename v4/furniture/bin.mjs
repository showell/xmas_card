// The kitchen's bin: a pedal bin on the floor, open at the top, both blocks
// (its body, and its rim round the top). What she throws in falls in and is
// gone (props/tin.mjs). Metres; it faces `heading`.
//
//   SIZE                   its width, height and depth
//   blocks(p) -> [block]   p { at [x, z], heading }
//   colourOf(name) -> hex
//   mouthAt(p) -> [x, y, z]   the middle of its open top

import { block, upright } from "../draw/block.mjs";

export const SIZE = { across: 0.3, tall: 0.42, deep: 0.3 };
const COLOURS = { body: "#7b8a93", rim: "#4f5b62" };

export const blocks = ({ at, heading }) => [
  block("body", upright(at, 0, heading, [SIZE.across, SIZE.tall - 0.02, SIZE.deep])),
  block("rim", upright(at, SIZE.tall - 0.02, heading, [SIZE.across + 0.01, 0.02, SIZE.deep + 0.01])),
];
export const colourOf = (n) => COLOURS[n];
export const mouthAt = (p) => [p.at[0], SIZE.tall, p.at[1]];
