// What a decision does to the scene's objects (the sim's step 5, after the
// body moves): an effect a key, applied when a decision carries that key,
// in the order the scene lists them. A scene lists the effects its objects
// take (its `effects`), and a decision carrying an effect the scene doesn't
// list stops the take: the loop names no object of its own.
//
//   drive(world, controls)   the truck driven (props/truck.mjs)
//   door(world, push)        a hand on the front door pushes it (house/door_opening.mjs)
//   tree(world, tree)        a tree a plan moves is where the plan has it (`placed`: its own physics wait)
//   springs(world)           the bow pulled, the tree springs open, a free object again (props/tree_springs.mjs)
//   EFFECTS                  every effect's key

import * as truck from "../props/truck.mjs";
import { springs as sprung } from "../props/tree_springs.mjs";

export const drive = (world, controls) => truck.step(world.truck, controls);
export const door = (world, push) => { world.door.push = push; };
export const tree = (world, t) => { world.tree = { ...t, placed: true }; };
export const springs = (world) => { world.tree = { ...sprung(world.tree), placed: false, resting: true }; };
export const EFFECTS = ["drive", "door", "tree", "springs"];
