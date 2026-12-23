// The rug, long, from the room's middle up to the tree stand (where he will
// stand to decorate: his feet on it make the static for the ornaments): flat on the floor, painted with it
// (no hull: feet stand on it). Metres; it lies along `heading`.
//
//   SIZE                     its width and length, its border's width
//   floor(ctx, cam, p)       p { at [x, z], heading }

import { screenPoly, fillPoly } from "../draw/polygons.mjs";
import { dirOf, rightOf } from "../world/ground.mjs";

export const SIZE = { width: 1.8, length: 4.0, border: 0.12 };
const FIELD = "#9b3d3d", BORDER = "#d8c29a";

export function floor(ctx, cam, { at, heading }) {
  const f = dirOf(heading), r = rightOf(heading);
  const rect = (w, l, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [at[0] + r[0] * i * w / 2 + f[0] * j * l / 2, y, at[1] + r[1] * i * w / 2 + f[1] * j * l / 2]);
  for (const [w, l, colour, y] of [[SIZE.width, SIZE.length, BORDER, 0.003], [SIZE.width - 2 * SIZE.border, SIZE.length - 2 * SIZE.border, FIELD, 0.004]]) {
    const sp = screenPoly(cam, rect(w, l, y)); if (sp) fillPoly(ctx, sp, colour);
  }
}
