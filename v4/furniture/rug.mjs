// The rug in the middle of the room: flat on the floor, painted with it
// (no hull: feet stand on it). Metres; it lies along `heading`.
//
//   SIZE                     its width and length, its border's width
//   floor(ctx, cam, p)       p { at [x, z], heading }

import { screenPoly, fillPoly } from "../draw/polygons.mjs";

export const SIZE = { width: 1.8, length: 2.6, border: 0.12 };
const FIELD = "#9b3d3d", BORDER = "#d8c29a";

export function floor(ctx, cam, { at, heading }) {
  const f = [Math.sin(heading), Math.cos(heading)], r = [Math.cos(heading), -Math.sin(heading)];
  const rect = (w, l, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [at[0] + r[0] * i * w / 2 + f[0] * j * l / 2, y, at[1] + r[1] * i * w / 2 + f[1] * j * l / 2]);
  for (const [w, l, colour, y] of [[SIZE.width, SIZE.length, BORDER, 0.003], [SIZE.width - 2 * SIZE.border, SIZE.length - 2 * SIZE.border, FIELD, 0.004]]) {
    const sp = screenPoly(cam, rect(w, l, y)); if (sp) fillPoly(ctx, sp, colour);
  }
}
