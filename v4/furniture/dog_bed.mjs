// The dog's bed by the east wall: a round cushion in a soft rim, flat on
// the floor and painted with it (no hull: he lies on it). Metres.
//
//   SIZE                   its width and depth, its rim's width
//   floor(ctx, cam, p)     p { at [x, z], heading }
//   spots(p) -> { "the dog's bed": [x, z] }

import { screenPoly, fillPoly } from "../draw/polygons.mjs";
import { dirOf, rightOf } from "../world/ground.mjs";

export const SIZE = { width: 0.95, depth: 0.75, rim: 0.12 };
const RIM = "#5b6f8a", CUSHION = "#c9cfd8";

export function floor(ctx, cam, { at, heading }) {
  const f = dirOf(heading), r = rightOf(heading);
  const ring = (w, d, y) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, s = (Math.cos(a) * w) / 2, k = (Math.sin(a) * d) / 2; return [at[0] + r[0] * s + f[0] * k, y, at[1] + r[1] * s + f[1] * k]; });
  for (const [w, d, colour, y] of [[SIZE.width, SIZE.depth, RIM, 0.01], [SIZE.width - 2 * SIZE.rim, SIZE.depth - 2 * SIZE.rim, CUSHION, 0.012]]) {
    const sp = screenPoly(cam, ring(w, d, y)); if (sp) fillPoly(ctx, sp, colour, "rgba(0,0,0,0.2)");
  }
}
export const spots = ({ at }) => ({ "the dog's bed": at });
