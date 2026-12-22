// The world is solid indoors too (docs/depth-order.md, section 7): each
// frame the sim asks for the first collision among what moves indoors (the
// husband, the wife, the tree, the dog, the cat) and everything they could pass into
// (the house's slabs and the front door's panel, house/slabs.mjs; the
// furniture, house/furnishings.mjs; each other), by the same hulls the
// painter orders (draw/hulls.mjs), and stops the scene on one, naming the
// two pieces. Solids that touch (CONTACT) are apart; a hand on what it
// holds is no collision (his hull, as solid, stops short of his hands); and
// the netted bundle gives under an arm, as outdoors (solids.mjs giveOf).
// What lies flat on the floor (the rug, the dog's bed) has no hull, and a
// cat's tail bends round what it meets.
//
//   firstCollisionIndoors(world) -> "<piece> passes into <piece>" or null

import { apart } from "./boxes.mjs";
import { giveOf } from "./solids.mjs";
import { PLAN } from "./plan.mjs";
import { slabs, doorPanel } from "../house/slabs.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { robotHull, treeHull, dogHull, catHull } from "../draw/hulls.mjs";
import { robotPose } from "../draw/figures.mjs";
import { SCALE } from "../actors/husband/size.mjs";

const SLABS = slabs(PLAN).map((b) => ({ name: b.name, pieces: [b.solid] }));
const FURNITURE = PLAN.furniture.filter((p) => KINDS[p.kind].blocks).map((p) => ({ name: p.name, pieces: KINDS[p.kind].blocks(p).map((b) => b.solid) }));
const DOOR = (angle) => ({ name: "front door", pieces: [doorPanel(PLAN, angle).solid] });

export function firstCollisionIndoors(world) {
  const a = world.actors, movers = [];
  if (a.husband) movers.push({ name: "husband", pieces: robotHull(a.husband, robotPose("husband", a.husband, SCALE), SCALE, false) });
  if (a.wife) movers.push({ name: "wife", pieces: robotHull(a.wife, robotPose("wife", a.wife, 1), 1, false) });
  if (world.tree) movers.push({ name: "tree", pieces: treeHull(world.tree) });
  if (a.dog) movers.push({ name: "dog", pieces: [Object.assign(dogHull(a.dog, world.t), { name: "body" })] });
  // (His tail bends round what it meets: draw/hulls.mjs catHull.)
  if (a.cat) movers.push({ name: "cat", pieces: [Object.assign(catHull(a.cat, world.t, false), { name: "body" })] });
  const fixed = [...SLABS, DOOR(world.door.angle), ...FURNITURE];
  const check = (A, B) => { for (const p of A.pieces) for (const q of B.pieces) if (!apart(p, q, giveOf(p, q))) return `${A.name}'s ${p.name ?? "body"} passes into ${B.name}'s ${q.name ?? "body"}`; return null; };
  for (let i = 0; i < movers.length; i++) {
    for (const f of fixed) { const hit = check(movers[i], f); if (hit) return hit; }
    for (let j = i + 1; j < movers.length; j++) { const hit = check(movers[i], movers[j]); if (hit) return hit; }
  }
  return null;
}
