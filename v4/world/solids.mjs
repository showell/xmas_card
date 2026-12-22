// The world is solid (docs/depth-order.md): no two things outdoors pass
// into each other. Each frame the sim asks for the first collision among
// the objects outdoors, by their hulls (draw/hulls.mjs, built from the
// points each is drawn from; solids that touch, CONTACT, are apart), and
// stops the scene on one, naming the two pieces. Exempt, and only these:
//   - the truck's parts against each other: it is one rigid truck;
// and the netted bundle gives under an arm, holding it or not: an arm and
// the tree are apart pressed in up to SQUASH.
//   - someone getting out of the cab, against the truck, from the moment he
//     gets down (`gettingOut`, set by the sim) till the first frame all of
//     him is clear of it; the sim holds him to moving out meanwhile
//     (truck.mjs CLEAR).
//
//   firstCollision(world) -> "<piece> passes into <piece>" or null
//   outOfTheCab(world) -> [name]   ends `gettingOut` for whoever is now clear of the truck, naming them
//   giveOf(p, q) -> metres or undefined   how far two pieces may press together: an arm on the bundle

import { apart } from "./boxes.mjs";
import { objectsOutdoors } from "../draw/hulls.mjs";
import { SCALE } from "../actors/husband/size.mjs";

// A netted bundle gives where an arm presses on it, metres.
const SQUASH = 0.06;
const isArm = (p) => / arm$|forearm$/.test(p.name), isTree = (p) => p.name.startsWith("tree");
// How far the bundle gives under an arm (world/solids_indoors.mjs keeps the same rule).
export const giveOf = (p, q) => {
  const arm = isArm(p) && isTree(q) ? p : isArm(q) && isTree(p) ? q : null;
  if (!arm) return undefined;
  // Measured at the arm's surface, as the hull is: its thickness too.
  return SQUASH + ARM_THICK;
};
// An arm's half thickness, metres (draw/hulls.mjs: LIMB 10 of his units).
const ARM_THICK = (5 * SCALE) / 100;

const isTruck = (o) => o.name.startsWith("truck's");

export function firstCollision(world) {
  const objs = objectsOutdoors(world, false);
  const inCab = (o) => !!world.actors[o.name]?.gettingOut;
  for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
    const A = objs[i], B = objs[j];
    if (isTruck(A) && isTruck(B)) continue;
    if ((isTruck(A) && inCab(B)) || (isTruck(B) && inCab(A))) continue;
    for (const p of A.pieces) for (const q of B.pieces) if (!apart(p, q, giveOf(p, q))) return `${A.name}'s ${p.name} passes into ${B.name}'s ${q.name}`.replace(/(truck's [^']+)'s \1/g, "$1");
  }
  return null;
}

export function outOfTheCab(world) {
  const objs = objectsOutdoors(world, false), truck = objs.filter(isTruck), out = [];
  for (const o of objs) {
    const a = world.actors[o.name];
    if (a?.gettingOut && o.pieces.every((p) => truck.every((t) => t.pieces.every((q) => apart(p, q))))) { a.gettingOut = false; out.push(o.name); }
  }
  return out;
}
