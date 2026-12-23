// What is in his way, walking round the living room as he brings the tree
// in: the tree where it lies (a long thin thing on its side), and each
// piece of furniture with a hull (a body's breadth round its widest), as
// world/obstacles.mjs has them (world/ways.mjs finds his way round them); and the house's
// walls, slab by slab (house/slabs.mjs: those standing on the floor), so
// he keeps clear of a jamb going through a doorway; and the dog's bed, with
// the dog on it (he walks round his dog, never over him).
//
//   inTheWay(tree) -> [obstacle]
//   CLEAR_OF_TREE, CLEAR_OF_THINGS   how far his middle keeps from each, metres

import { PLAN } from "../../../world/plan.mjs";
import { KINDS } from "../../../house/furnishings.mjs";
import { pointAt, LENGTH, WIDEST } from "../../../props/tree.mjs";
import { slabs } from "../../../house/slabs.mjs";
import { SPOTS } from "../../../world/places.mjs";

// His half width, his hanging arms and their swing, and a hair, from what stands as high as
// his hands; from the tree lying on the floor, his legs' half width and the bundle's widest.
export const CLEAR_OF_THINGS = 0.55, CLEAR_OF_TREE = 0.4 + WIDEST + 0.05;

// Each piece's footprint, a rectangle along the way it faces.
const THINGS = PLAN.furniture.filter((p) => KINDS[p.kind].blocks).map((p) => {
  const pts = KINDS[p.kind].blocks(p).flatMap((b) => b.solid.pts), ax = [Math.sin(p.heading), Math.cos(p.heading)];
  const along = pts.map((q) => (q[0] - p.at[0]) * ax[0] + (q[2] - p.at[1]) * ax[1]), across = pts.map((q) => (q[0] - p.at[0]) * ax[1] - (q[2] - p.at[1]) * ax[0]);
  const [a0, a1, c0, c1] = [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)], ma = (a0 + a1) / 2, mc = (c0 + c1) / 2;
  return { box: { c: [p.at[0] + ax[0] * ma + ax[1] * mc, p.at[1] + ax[1] * ma - ax[0] * mc], ax, hl: (a1 - a0) / 2, hw: (c1 - c0) / 2 }, clear: CLEAR_OF_THINGS };
});

// Each wall slab on the floor, as a rectangle (the walls run east-west or north-south).
const WALLS = slabs(PLAN).filter((b) => Math.min(...b.solid.pts.map((q) => q[1])) < 0.01).map((b) => {
  const xs = b.solid.pts.map((q) => q[0]), zs = b.solid.pts.map((q) => q[2]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], alongX = x1 - x0 >= z1 - z0;
  return { box: { c: [(x0 + x1) / 2, (z0 + z1) / 2], ax: alongX ? [1, 0] : [0, 1], hl: (alongX ? x1 - x0 : z1 - z0) / 2, hw: (alongX ? z1 - z0 : x1 - x0) / 2 }, clear: CLEAR_OF_THINGS };
});

// The dog's bed, and the dog lying on it, turning: his length round it, metres.
const DOG = { circle: { c: SPOTS["the dog's bed"], r: 0.6 }, clear: CLEAR_OF_THINGS };

export function inTheWay(tree) {
  const a = pointAt(tree, 0), b = pointAt(tree, LENGTH);
  return [{ segment: { a: [a[0], a[2]], b: [b[0], b[2]] }, clear: CLEAR_OF_TREE }, ...THINGS, ...WALLS, DOG];
}
