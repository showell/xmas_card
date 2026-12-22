// The tree stand, set up in the corner (she set it up): a squat green bowl
// on three splayed red legs, a red collar round its cup where the trunk
// will go, and the eye bolts that will hold it. Each part a block. Metres.
//
//   SIZE                   the bowl's width and height, the collar's, the legs'
//   CUP                    the cup's height, where the trunk's butt sits
//   blocks(p) -> [block]   p { at [x, z], heading }
//   paint(ctx, cam, p)
//   colourOf(name) -> hex  a block's colour, by its name
//   spots(p) -> { "the stand": [x, z] }

import { block, upright, paintBlocks } from "../draw/block.mjs";

export const SIZE = { bowl: 0.36, bowlHeight: 0.13, collar: 0.16, collarHeight: 0.09, leg: [0.05, 0.05, 0.2] };
export const CUP = 0.04 + SIZE.bowlHeight + SIZE.collarHeight;
const COLOURS = { bowl: "#2f6b3a", collar: "#b8322b", leg: "#b8322b" };

export function blocks({ at, heading }) {
  const out = [block("bowl", upright(at, 0.04, heading, [SIZE.bowl, SIZE.bowlHeight, SIZE.bowl])), block("collar", upright(at, 0.04 + SIZE.bowlHeight, heading, [SIZE.collar, SIZE.collarHeight, SIZE.collar]))];
  // Three legs splayed out from under the bowl, a third of a turn apart.
  for (let k = 0; k < 3; k++) {
    const h = heading + (k * 2 * Math.PI) / 3, r = SIZE.bowl / 2 + SIZE.leg[2] / 2 + 0.005;
    out.push(block(`leg ${k}`, upright([at[0] + Math.sin(h) * r, at[1] + Math.cos(h) * r], 0, h, SIZE.leg)));
  }
  return out;
}
export const colourOf = (n) => COLOURS[n.split(" ")[0]];
export const paint = (ctx, cam, p) => paintBlocks(ctx, cam, blocks(p), colourOf);
export const spots = ({ at }) => ({ "the stand": at });
