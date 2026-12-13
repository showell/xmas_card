// The husband, his truck and the tree drawn as one group (docs/depth-order.md:
// background, husband_truck_tree, dog, wife). Every truck part, the tree, and
// each of his drawn parts (each leg, each upper arm and forearm, his torso, his head) is an
// object with its hull (draw/hulls.mjs), and the group paints them in the
// cover order (draw/cover_order.mjs): whatever covers another from the
// camera is painted after it, by geometry, and an order that can't be found
// throws. His own parts are ordered the same way, but for two that meet at
// a joint (cover_order.mjs `owner`).
//
//   groupFigure(cam, f) -> { d, draw(ctx), name, order }   the group, one primitive among the
//     frame's; `order` its objects' names, in the order painted

import { truckArt } from "../props/truck_art.mjs";
import { draw as drawTree } from "../props/tree.mjs";
import { middle } from "../props/truck.mjs";
import { truckHulls, treeHull, robotHull } from "./hulls.mjs";
import { coverOrder } from "./cover_order.mjs";
import { figure, robotPose } from "./figures.mjs";
import { SCALE } from "../actors/husband/size.mjs";

// The truck's parts by name, in truck_art.mjs's order (its PARTS, then its WHEELS), as truckHulls gives them.
const TRUCK_PARTS = ["chassis", "bonnet", "cab", "bed floor", "bed's left side", "bed's right side", "bed's front", "left rear wheel", "right rear wheel", "left front wheel", "right front wheel"];
// Which hull pieces each of his drawn parts is (hulls.mjs robotHull names them).
const HIS_PIECES = { "left leg": /^left (thigh|shin|foot)$/, "right leg": /^right (thigh|shin|foot)$/, "left upper arm": /^left upper arm$/, "left forearm": /^left forearm$/, "right upper arm": /^right upper arm$/, "right forearm": /^right forearm$/, torso: /^torso$/, head: /^head$/ };

export function groupFigure(cam, f) {
  const objects = [];
  // The truck: each part drawn as truck_art draws it, with its own box.
  const art = [];
  truckArt(art, cam, [f.truck.x, f.truck.z], f.truck.heading);
  const boxes = truckHulls(f.truck);
  art.forEach((p, i) => objects.push({ name: `truck's ${TRUCK_PARTS[i]}`, pieces: [boxes[i]], draw: p.draw }));
  // The tree, its bundle's pieces, drawn as it draws itself.
  const tree = [];
  drawTree(tree, cam, f.tree, f.tree.inBed ? middle(f.truck) : undefined);
  tree.sort((p, q) => q.d - p.d);
  objects.push({ name: "tree", pieces: treeHull(f.tree), draw: (ctx) => { for (const p of tree) p.draw(ctx); } });
  // Him, part by part; his hands are on what they touch, so his hull stops short of them (as solid).
  const h = f.actors.husband, fig = figure(cam, "husband", h, f.t), hull = robotHull(h, robotPose("husband", h, SCALE), SCALE, false);
  const mine = [...fig.parts].sort((p, q) => q.d - p.d);
  for (const p of mine) objects.push({ name: `husband's ${p.name}`, owner: "husband", pieces: hull.filter((b) => HIS_PIECES[p.name].test(b.name)), draw: p.draw });
  const order = coverOrder(cam, objects);
  return { name: "husband, truck and tree", order: order.map((o) => o.name), d: cam.depth([f.truck.x, 0.7, f.truck.z]), draw: (ctx) => { for (const o of order) o.draw(ctx); } };
}
