// A block: a box standing in the world, one geometry for the sim and the
// painter. Its solid is the hull the cover order and the sim's solidity
// use (world/boxes.mjs); its faces are what is painted, the same corners.
// Furniture, the house's wall slabs and the like are made of blocks.
// Metres; x east, z north, y up.
//
//   upright(at, y0, heading, size) -> { c, u, h }   a block standing on y0 at [x, z], facing
//                                     heading (0 north), size [across, tall, deep] (its right, up, forward)
//   block(name, { c, u, h }) -> { name, solid, faces: [{ pts, normal }] }
//   lit(hex, normal) -> colour        a face's colour, lit from above and a little south
//   paintBlock(ctx, cam, b, colour, edge?)   its faces turned to the camera, far to near
//   paintBlocks(ctx, cam, blocks, colourOf)   several blocks of one thing, touching, in the
//                                     cover order among themselves; colourOf(name) -> hex
//   blockObject(name, blocks, paint) -> { name, pieces, draw(ctx) }   for the cover order: its
//                                     blocks' solids, painted by paint(ctx)

import { box } from "../world/boxes.mjs";
import { screenPoly, fillPoly, faces, centre } from "./polygons.mjs";
import { shade } from "./colour.mjs";
import { coverOrder } from "./cover_order.mjs";

export function upright([x, z], y0, heading, [across, tall, deep]) {
  const f = [Math.sin(heading), 0, Math.cos(heading)], r = [Math.cos(heading), 0, -Math.sin(heading)];
  return { c: [x, y0 + tall / 2, z], u: [r, [0, 1, 0], f], h: [across / 2, tall / 2, deep / 2] };
}

export function block(name, { c, u, h }) {
  const corner = (a, sa, b, sb, d, sd) => [0, 1, 2].map((n) => c[n] + u[a][n] * h[a] * sa + u[b][n] * h[b] * sb + u[d][n] * h[d] * sd);
  const out = [];
  for (const a of [0, 1, 2]) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, d = (a + 2) % 3;
    out.push({ pts: [corner(a, s, b, 1, d, 1), corner(a, s, b, 1, d, -1), corner(a, s, b, -1, d, -1), corner(a, s, b, -1, d, 1)], normal: u[a].map((v) => v * s) });
  }
  const solid = box(c, u, h);
  solid.name = name;
  return { name, solid, faces: out };
}

const LIGHT = (() => { const l = [0.25, 1, -0.45], n = Math.hypot(...l); return l.map((v) => v / n); })();
export const lit = (hex, n) => shade(hex, 0.72 + 0.28 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]));

export function paintBlock(ctx, cam, b, colour, edge = "rgba(0,0,0,0.25)") {
  const shown = b.faces.filter((f) => faces(cam, f.normal, centre(f.pts))).map((f) => ({ f, d: cam.depth(centre(f.pts)) })).sort((p, q) => q.d - p.d);
  for (const { f } of shown) { const sp = screenPoly(cam, f.pts); if (sp) fillPoly(ctx, sp, lit(colour, f.normal), edge); }
}

export function paintBlocks(ctx, cam, blocks, colourOf) {
  const order = coverOrder(cam, blocks.map((b) => ({ name: b.name, owner: "one thing", pieces: [b.solid], b })));
  for (const o of order) paintBlock(ctx, cam, o.b, colourOf(o.name));
}

export const blockObject = (name, blocks, paint) => ({ name, pieces: blocks.map((b) => b.solid), draw: paint });
