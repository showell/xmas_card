// A run of kitchen counter: a cabinet under a worktop that overhangs its
// front a little, both blocks; as wide as its run (`across`). Its height
// is the wife's: she works at it, so it stands about level with her elbows,
// as a kitchen is built for its cook (0.66 m for v1's figure, whose elbows are
// about 0.65 m up: world/robot_body.mjs; at her scale, actors/wife/size.mjs). Metres;
// it faces `heading`.
//
//   SIZE                   its height (the worktop's top), its depth (the worktop's), the cabinet's
//   blocks(p) -> [block]   p { at [x, z], heading, across }
//   colourOf(name) -> hex  a block's colour, by its name

import { block, upright } from "../draw/block.mjs";
import { SCALE as COOK } from "../actors/wife/size.mjs";

export const SIZE = { tall: 0.66 * COOK, deep: 0.64, top: 0.04, cabinet: 0.6 };
const COLOURS = { cabinet: "#b5885a", worktop: "#dcd6c8" };

export function blocks({ at, heading, across }) {
  const f = [Math.sin(heading), Math.cos(heading)], back = (SIZE.deep - SIZE.cabinet) / 2;
  const cab = [at[0] - f[0] * back, at[1] - f[1] * back];
  return [
    block("cabinet", upright(cab, 0, heading, [across, SIZE.tall - SIZE.top, SIZE.cabinet])),
    block("worktop", upright(at, SIZE.tall - SIZE.top, heading, [across, SIZE.top, SIZE.deep])),
  ];
}
export const colourOf = (n) => COLOURS[n];
