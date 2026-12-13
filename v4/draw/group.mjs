// The husband, his truck and the tree drawn as one group (docs/depth-order.md:
// background, husband_truck_tree, dog, wife). Every truck part, the tree, and
// each of his drawn parts (each thigh and shin, upper arm and forearm, his torso, his head) is an
// object with its hull (draw/hulls.mjs), and the group paints them in the
// cover order (draw/cover_order.mjs): whatever covers another from the
// camera is painted after it, by geometry, and an order that can't be found
// throws. His own parts are ordered the same way, but for two that meet at
// a joint (cover_order.mjs `owner`).
//
// Holding the tree pressed to his strong side, under his strong arm (a
// rolled-up rug), three layers lie along the line from the bundle's axis to
// his torso: his body (torso and strong thigh, what it presses), the bundle, and the
// arm round it. They touch, the bundle squashed, so no plane parts them;
// the side of that contact the camera is on orders them (`pressed`): from
// the arm's side, body, bundle, arm; from the body's side, the reverse.
//
//   groupFigure(cam, f) -> { d, draw(ctx), name, order }   the group, one primitive among the
//     frame's; `order` its objects' names, in the order painted

import { truckArt } from "../props/truck_art.mjs";
import { draw as drawTree } from "../props/tree.mjs";
import { middle } from "../props/truck.mjs";
import { truckHulls, treeHull, robotHull, truckPartNames, FIT } from "./hulls.mjs";
import { sizeOf } from "../props/truck_size.mjs";
import { coverOrder } from "./cover_order.mjs";
import { CONTACT } from "../world/boxes.mjs";
import { SQUASH, STRONG } from "../actors/husband/hands.mjs";
import { pointAt, LENGTH } from "../props/tree.mjs";
import { figure, robotPose } from "./figures.mjs";
import { SCALE } from "../actors/husband/size.mjs";

// Which hull pieces each of his drawn parts is (hulls.mjs robotHull names them).
const HIS_PIECES = { "left thigh": /^left thigh$/, "left shin": /^left (shin|foot)$/, "right thigh": /^right thigh$/, "right shin": /^right (shin|foot)$/, "left upper arm": /^left upper arm$/, "left forearm": /^left forearm$/, "right upper arm": /^right upper arm$/, "right forearm": /^right forearm$/, torso: /^torso$/, head: /^head$/ };

export function groupFigure(cam, f) {
  const objects = [];
  // The truck: each part drawn as truck_art draws it, with its own box.
  const art = [];
  truckArt(art, cam, [f.truck.x, f.truck.z], f.truck.heading, sizeOf(f.truck));
  const boxes = truckHulls(f.truck), names = truckPartNames(f.truck);
  art.forEach((p, i) => objects.push({ name: `truck's ${names[i]}`, pieces: [boxes[i]], draw: p.draw }));
  // The tree, its bundle's pieces, drawn as it draws itself.
  const tree = [];
  drawTree(tree, cam, f.tree, f.tree.inBed ? middle(f.truck) : undefined);
  tree.sort((p, q) => q.d - p.d);
  // Held, the netted bundle yields where he presses it, SQUASH deep, touching, and its hull's FIT
  // (cover_order.mjs `give`).
  objects.push({ name: "tree", give: f.tree.held ? SQUASH + CONTACT + FIT : undefined, pieces: treeHull(f.tree), draw: (ctx) => { for (const p of tree) p.draw(ctx); } });
  // Him, part by part; his hands are on what they touch, so his hull stops short of them (as solid).
  const h = f.actors.husband, fig = figure(cam, "husband", h, f.t), hull = robotHull(h, robotPose("husband", h, SCALE), SCALE, false);
  const mine = [...fig.parts].sort((p, q) => q.d - p.d);
  for (const p of mine) objects.push({ name: `husband's ${p.name}`, owner: "husband", pieces: hull.filter((b) => HIS_PIECES[p.name].test(b.name)), draw: p.draw });
  const order = coverOrder(cam, objects, f.tree.held === "husband" ? pressed(cam, f.tree, hull) : []);
  return { name: "husband, truck and tree", order: order.map((o) => o.name), d: cam.depth([f.truck.x, 0.7, f.truck.z]), draw: (ctx) => { for (const o of order) o.draw(ctx); } };
}

// The layers of a bundle pressed to his strong side, as [under, over] pairs for the camera at hand.
function pressed(cam, tree, hull) {
  const side = STRONG > 0 ? "right" : "left", torso = hull.find((b) => b.name === "torso").c;
  const a = pointAt(tree, 0), b = pointAt(tree, LENGTH), ab = b.map((v, i) => v - a[i]), k = ab.reduce((s, v, i) => s + v * (torso[i] - a[i]), 0) / ab.reduce((s, v) => s + v * v, 0);
  const onAxis = a.map((v, i) => v + ab[i] * k), n = [torso[0] - onAxis[0], 0, torso[2] - onAxis[2]];
  const eyeOnBody = n.reduce((s, v, i) => s + v * (cam.C[i] - onAxis[i]), 0) > 0;
  const body = ["torso", `${side} thigh`].map((p) => `husband's ${p}`), arm = [`${side} upper arm`, `${side} forearm`].map((p) => `husband's ${p}`);
  const [inner, outer] = eyeOnBody ? [arm, body] : [body, arm];
  return [...inner.map((p) => [p, "tree"]), ...outer.map((p) => ["tree", p])];
}
