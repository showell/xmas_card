// The tree's bag, off it: the netting and its rope crumpled in a heap on
// the floor past the tree's tip, where it slid as the tree sprang open
// (tree_springs.mjs). It stays where it lands. One low block (its hull).
// Metres.
//
//   bag: { x, z, heading, off }   where it lies, the way it slid; `off` 0 .. 1, how far it has come off
//   blocks(bag) -> [block]
//   paint(ctx, cam, bag)

import { block, upright } from "../draw/block.mjs";
import { screenPoly, fillPoly } from "../draw/polygons.mjs";

const SIZE = { width: 0.5, height: 0.1, depth: 0.42 };
const NET = "#e6e0c6", KNOT = "#b9b296", ROPE = "#9b7a4a";

export const blocks = (bag) => [block("bag", upright([bag.x, bag.z], 0, bag.heading, [SIZE.width, SIZE.height, SIZE.depth]))];

export function paint(ctx, cam, bag) {
  const f = [Math.sin(bag.heading), Math.cos(bag.heading)], r = [f[1], -f[0]];
  const at = (s, d, y) => [bag.x + r[0] * s + f[0] * d, y, bag.z + r[1] * s + f[1] * d];
  // A lumpy heap: a ring of points, higher in the middle, its lumps fixed.
  const ring = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * Math.PI, k = 0.75 + 0.25 * Math.sin(i * 2.3); return at(Math.cos(a) * k * SIZE.width / 2, Math.sin(a) * k * SIZE.depth / 2, 0.01); });
  const sp = screenPoly(cam, ring);
  if (sp) fillPoly(ctx, sp, NET, KNOT);
  const hump = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return at(Math.cos(a) * 0.14, Math.sin(a) * 0.11, 0.07); });
  const sh = screenPoly(cam, hump);
  if (sh) fillPoly(ctx, sh, KNOT, null);
  // Its rope, a loop trailing from the heap.
  const rope = [at(0.05, 0.05, 0.06), at(0.25, 0.18, 0.01), at(0.38, 0.02, 0.01), at(0.22, -0.12, 0.01)].map((p) => cam.project(p));
  if (rope.every(Boolean)) { ctx.strokeStyle = ROPE; ctx.lineWidth = Math.max(1, cam.F * 0.012 / cam.view(at(0.2, 0, 0))[2]); ctx.beginPath(); rope.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); }
}
