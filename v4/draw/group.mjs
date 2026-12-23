// The husband, his truck and the tree drawn as one group (docs/depth-order.md:
// background, husband_truck_tree, dog, wife). Every truck part, the tree, and
// each of his drawn parts (each thigh and shin, upper arm and forearm, his torso, his head) is an
// object with its hull (world/hulls.mjs), and the group paints them in the
// cover order (draw/cover_order.mjs): whatever covers another from the
// camera is painted after it, by geometry, and an order that can't be found
// throws. His own parts are ordered the same way, but for two that meet at
// a joint (cover_order.mjs `owner`). While he rides he is in the cab, not
// drawn.
//
// One stated rule: getting out of the cab (`gettingOut`), he is inside its
// box, coming out through its door, so geometry can't order him against
// the truck. Seen from the door's side, he is painted over it; seen from
// the other (scene truck-arrival's camera), under it: the truck stands between.
//
//   groupFigure(cam, f) -> { d, draw(ctx), name, order, pieces }   the group, one primitive
//     among the frame's; `order` its objects' names, in the order painted; `pieces` all
//     their hulls, for ordering the group against the frame's other groups

import { truckArt } from "../props/truck_art.mjs";
import { draw as drawTree } from "../props/tree.mjs";
import { middle } from "../props/truck.mjs";
import { truckHulls, treeHull, truckPartNames } from "../world/hulls.mjs";
import { sizeOf } from "../props/truck_size.mjs";
import { coverOrder } from "./cover_order.mjs";
import { hisParts } from "./his_parts.mjs";
import { WHEEL_AHEAD } from "../props/truck_art.mjs";
import { isOutdoors } from "../world/places.mjs";

// The cab's door side: its left face, metres right of the truck's middle line (truck_art.mjs, the cab's x0).
const CAB_LEFT = -0.9;

// Is the eye on the cab door's side of the truck (left of its left face)?
function seesTheDoor(eye, t) {
  const c = Math.cos(t.heading), s = Math.sin(t.heading), mx = t.x - s * WHEEL_AHEAD, mz = t.z - c * WHEEL_AHEAD;
  const dx = eye[0] - mx, dz = eye[2] - mz;
  return dx * c - dz * s < CAB_LEFT;
}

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
  objects.push({ name: "tree", pieces: treeHull(f.tree), draw: (ctx) => { for (const p of tree) p.draw(ctx); } });
  // Him, part by part, once he is out of his seat (his_parts.mjs).
  const h = f.actors.husband;
  if (h && !h.riding && isOutdoors([h.x, h.z])) objects.push(...hisParts(cam, h, f.t));
  const outOfTheCab = (A, B) => {
    if (!h?.gettingOut) return undefined;
    const his = (o) => o.owner === "husband", truck = (o) => o.name.startsWith("truck's");
    if (!((his(A) && truck(B)) || (his(B) && truck(A)))) return undefined;
    const over = seesTheDoor(cam.C, f.truck);
    return his(A) === over ? "a" : "b";
  };
  const order = coverOrder(cam, objects, outOfTheCab);
  return { name: "husband, truck and tree", order: order.map((o) => o.name), pieces: objects.flatMap((o) => o.pieces), d: cam.depth([f.truck.x, 0.7, f.truck.z]), draw: (ctx) => { for (const o of order) o.draw(ctx); } };
}
