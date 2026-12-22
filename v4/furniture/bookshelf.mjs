// The bookshelf against a wall: one block, its front painted with its
// shelves and the books on them (the medium book and the small one he'll
// wedge under the stand among them). Metres; it faces `heading`, its back
// to the wall.
//
//   SIZE                   its width, height and depth; its shelves
//   blocks(p) -> [block]   p { at [x, z], heading }
//   paint(ctx, cam, p)
import { block, upright, paintBlock, lit } from "../draw/block.mjs";
import { screenPoly, fillPoly, faces } from "../draw/polygons.mjs";

export const SIZE = { width: 1.4, height: 1.8, depth: 0.3, shelves: 4 };
const WOOD = "#7b5534", INSIDE = "#4a3220";
const BOOKS = ["#a33b2f", "#2f5d8a", "#d9b44a", "#3f7a4a", "#6b3f7a", "#c96f2e", "#2e2e2e", "#8a8f99"];

export const blocks = ({ at, heading }) => [block("shelf", upright(at, 0, heading, [SIZE.width, SIZE.height, SIZE.depth]))];

export function paint(ctx, cam, p) {
  const [b] = blocks(p);
  paintBlock(ctx, cam, b, WOOD);
  const f = [Math.sin(p.heading), 0, Math.cos(p.heading)], r = [Math.cos(p.heading), 0, -Math.sin(p.heading)];
  const front = [p.at[0] + f[0] * (SIZE.depth / 2 + 0.003), 0, p.at[1] + f[2] * (SIZE.depth / 2 + 0.003)];
  if (!faces(cam, f, front)) return;
  // A point on its front: `s` to its right of its middle, `y` up.
  const at = (s, y) => [front[0] + r[0] * s, y, front[2] + r[2] * s];
  const quad = (s0, s1, y0, y1, colour) => { const sp = screenPoly(cam, [at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1)]); if (sp) fillPoly(ctx, sp, lit(colour, f), "rgba(0,0,0,0.3)"); };
  const half = SIZE.width / 2 - 0.05, rise = (SIZE.height - 0.1) / SIZE.shelves;
  for (let k = 0; k < SIZE.shelves; k++) {
    const y0 = 0.05 + k * rise, y1 = y0 + rise - 0.03;
    quad(-half, half, y0, y1, INSIDE);
    // Its books, a fixed row on each shelf, of differing widths and heights.
    let s = -half + 0.02;
    for (let i = 0; s < half - 0.05; i++) {
      const n = k * 7 + i, w = 0.035 + ((n * 37) % 5) * 0.008, h = rise * (0.62 + ((n * 53) % 4) * 0.08);
      quad(s, Math.min(half - 0.02, s + w), y0, y0 + h, BOOKS[n % BOOKS.length]);
      s += w + 0.004;
    }
  }
}
