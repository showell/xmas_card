// The oven mitts, a pair: red, quilted, each a mitten shape, flat: lying on
// the worktop, or carried flat on her hand. Metres.
//
//   mitts: [{ at [x, y, z] (its middle), heading, held }, { ... }]   left and right
//   SIZE                     a mitt's length, width and thickness
//   inHand(hand) -> [x, y, z]   a held mitt's middle, flat on her hand
//   paint(ctx, cam, mitt), hull(mitt) -> box

import { box } from "../world/boxes.mjs";
import { screenPoly, fillPoly } from "../draw/polygons.mjs";

export const SIZE = { long: 0.24, wide: 0.13, thick: 0.03 };
const RED = "#b8322a", CUFF = "#e8e0d0";

export const inHand = (hand) => [hand[0], hand[1] - 0.045, hand[2]];

// Its outline: a mitten, its cuff at -1 along it and its thumb to one side, in its own plane.
const OUTLINE = [[-0.5, -0.4], [-0.5, 0.4], [0.15, 0.45], [0.38, 0.35], [0.5, 0.1], [0.45, -0.25], [0.3, -0.42], [0.1, -0.4], [0.05, -0.62], [-0.08, -0.6], [-0.12, -0.42]];

export function paint(ctx, cam, m) {
  // Flat, along its heading.
  const along = [Math.sin(m.heading), 0, Math.cos(m.heading)], across = [Math.cos(m.heading), 0, -Math.sin(m.heading)];
  const pt = ([a, b], k = 1) => [0, 1, 2].map((i) => m.at[i] + along[i] * a * SIZE.long * k + across[i] * b * SIZE.wide * k);
  const sp = screenPoly(cam, OUTLINE.map((p) => pt(p)));
  if (sp) fillPoly(ctx, sp, RED, "rgba(0,0,0,0.35)");
  const cuff = screenPoly(cam, [[-0.5, -0.4], [-0.5, 0.4], [-0.33, 0.42], [-0.33, -0.42]].map((p) => pt(p)));
  if (cuff) fillPoly(ctx, cuff, CUFF);
}

export const hull = (m) => box(m.at, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [SIZE.long / 2, SIZE.thick / 2, SIZE.long / 2]);
