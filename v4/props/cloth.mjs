// A dishcloth, folded, flat on the worktop: where it lies, or where her hand
// wipes it round. Metres.
//
//   cloth: { at [x, y, z] (its middle, on the worktop), heading }
//   paint(ctx, cam, cloth), hull(cloth) -> box

import { box } from "../world/boxes.mjs";
import { screenPoly, fillPoly } from "../draw/polygons.mjs";

const W = 0.16, D = 0.12, BLUE = "#6f9fd8", CHECK = "#e9f0f8";

export function paint(ctx, cam, c) {
  const f = [Math.sin(c.heading), Math.cos(c.heading)], r = [f[1], -f[0]];
  const at = (s, d) => [c.at[0] + r[0] * s * W + f[0] * d * D, c.at[1], c.at[2] + r[1] * s * W + f[1] * d * D];
  const sp = screenPoly(cam, [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)]);
  if (sp) fillPoly(ctx, sp, BLUE, "rgba(0,0,0,0.25)");
  const band = screenPoly(cam, [at(-0.5, -0.1), at(0.5, -0.1), at(0.5, 0.1), at(-0.5, 0.1)]);
  if (band) fillPoly(ctx, band, CHECK);
}

export const hull = (c) => box([c.at[0], c.at[1] + 0.004, c.at[2]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [W / 2 + 0.02, 0.004, W / 2 + 0.02]);
