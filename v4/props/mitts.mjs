// The oven mitts, a pair: red, quilted, each a mitten shape, flat: lying on
// the worktop, or carried flat on her hand, or in his hands, tucked under his
// arm or on his hand, standing in any plane (`along`, `across`). Metres.
//
//   mitts: [{ at [x, y, z] (its middle), heading, held, owner?, along?, across? }, { ... }]   left and
//     right; owner: whose hands it is in ("wife" unless it says), for the painter's order; along, across:
//     unit vectors, cuff to fingers and thumb side, the plane it lies in (else flat, along its heading)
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
  // In its plane: flat along its heading unless it says.
  const along = m.along ?? [Math.sin(m.heading), 0, Math.cos(m.heading)], across = m.across ?? [Math.cos(m.heading), 0, -Math.sin(m.heading)];
  const pt = ([a, b], k = 1) => [0, 1, 2].map((i) => m.at[i] + along[i] * a * SIZE.long * k + across[i] * b * SIZE.wide * k);
  const sp = screenPoly(cam, OUTLINE.map((p) => pt(p)));
  if (sp) fillPoly(ctx, sp, RED, "rgba(0,0,0,0.35)");
  const cuff = screenPoly(cam, [[-0.5, -0.4], [-0.5, 0.4], [-0.33, 0.42], [-0.33, -0.42]].map((p) => pt(p)));
  if (cuff) fillPoly(ctx, cuff, CUFF);
}

// Round what is drawn: in its plane, its length, its thickness, and its width thumb and all (OUTLINE
// reaches 0.62 of its width out on the thumb's side).
export function hull(m) {
  const along = m.along ?? [Math.sin(m.heading), 0, Math.cos(m.heading)], across = m.across ?? [Math.cos(m.heading), 0, -Math.sin(m.heading)];
  const normal = [along[1] * across[2] - along[2] * across[1], along[2] * across[0] - along[0] * across[2], along[0] * across[1] - along[1] * across[0]];
  return box(m.at, [along, normal, across], [SIZE.long / 2, SIZE.thick / 2, SIZE.wide * 0.62]);
}
