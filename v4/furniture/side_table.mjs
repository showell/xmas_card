// The little side table beside the armchair: a round-cornered top on one
// pedestal, both blocks. Metres; it faces `heading`.
//
//   SIZE                   its top's width and height, its pedestal's width
//   blocks(p) -> [block]   p { at [x, z], heading }
//   paint(ctx, cam, p)
//   colourOf(name) -> hex   a block's colour, by its name

import { block, upright, paintBlocks } from "../draw/block.mjs";

export const SIZE = { top: 0.48, height: 0.58, thick: 0.04, leg: 0.08 };
const COLOURS = { top: "#6e4a2c", leg: "#5a3a22" };

export const blocks = ({ at, heading }) => [
  block("leg", upright(at, 0, heading, [SIZE.leg, SIZE.height - SIZE.thick, SIZE.leg])),
  block("top", upright(at, SIZE.height - SIZE.thick, heading, [SIZE.top, SIZE.thick, SIZE.top])),
];
export const colourOf = (n) => COLOURS[n];
export const paint = (ctx, cam, p) => paintBlocks(ctx, cam, blocks(p), colourOf);
