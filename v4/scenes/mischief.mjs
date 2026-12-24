// Scene mischief, the cat's moment (Steve 12-24): the living room, alone but for the pets, while
// in the kitchen he goes down on his hands. The editor shows it in a box in scene the-oven's
// picture (its `split`), from the frame his hands hit the floor; a cameraman in the living room has
// the same cue. The cat, suddenly the star, senses his moment. Everything slow (Steve 12-24: the
// viewer takes a second to find the new box): lying on the armchair's arm, his ears prick and his head
// scans side to side; he gets up very gently; down to the seat and the floor, more stealthily still;
// and on the floor he hunts his way to the tree, close to the ground, a lion in the savannah. The call sheet: what the
// director told each actor before the camera rolled. No times: each direction ends when it is true
// in the world. Where things stand at "action" and at "cut" is its continuity
// (mischief_continuity.mjs); its marks are mischief_marks.mjs.
//
//   Cat:     your moment, slowly: lying on the arm, ears up, your eyes between the tree, the way
//            out (the arch: where you'd be caught) and the dog; very gently up on all fours; down onto
//            the seat, along it, down to the floor, stealthily; then hunt your way to the tree, long
//            and low, your eyes on the top ball, but for one check of the arch and the dog halfway.
//   Dog:     lie where you are, your eyes on the tree.
//
//   Camera:  in your hands, in the exact middle of the living room. The cat in the middle of the
//            frame, tight, the tightest we have ever been on him (it shows small, in a box), the
//            armchair, most of it, at first; follow him, steady: "quiet" (Steve 12-24). The dog
//            out of the picture.
//
// It ends a beat after he is by the tree, his eyes on its balls. (Not yet shot: what he does there.)

import * as cat from "../actors/cat.mjs";
import * as dog from "../actors/dog.mjs";
import * as operator from "../crew/operator.mjs";
import { SEAT } from "../furniture/armchair.mjs";
import { ON_SEAT, SEAT_FRONT, FLOOR, AT_TREE, ROUND_CAT, ARCH, TOP_BALL } from "./mischief_marks.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";

export const name = "mischief";
// By the tree, his eyes on its top ball (Steve 12-24: "the cat clearly ready to pounce").
export const POUNCE = "the cat is set to pounce";
export const draw = drawIndoors;
// Alone, in its dailies, it plays in the right half: the shape of its box (draw/split.mjs).
export const half = "right";
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  cat: { ...cat, steps: [
    // (The tree, the way out, the dog, and round again: "that's where he would get caught".)
    { do: "scans", looks: ["the stand", ARCH, "dog", "the stand", ARCH, "the stand"] },
    { do: "gets up" },
    { do: "hops down", to: ON_SEAT, onto: SEAT },
    { do: "stalks", way: [SEAT_FRONT] },
    { do: "hops down", to: FLOOR },
    { do: "stalks", way: [AT_TREE], hunting: true, eyes: TOP_BALL, check: { at: 0.5, looks: [ARCH, "dog"] } },
    // (By the tree, his eyes on the top ball: set to pounce. The editor interrupts the movie here:
    // scene the-oven's split, scene emergency.)
    { do: "eyes", subject: TOP_BALL, event: POUNCE },
  ] },
  dog: { ...dog, steps: [{ do: "watches", what: "tree" }] },
};

// The steps before he is by the tree, his eyes on it.
const THERE = cast.cat.steps.length - 1;

export const crew = {
  operator: { ...operator, style: { side: 0.08, top: 0.08, bottom: 0.08, feet: 0.08 }, steps: [
    { do: "frames", keep: [ROUND_CAT], leave: ["dog"], fov: 8, ease: 0.2, hands: 0.08 },
  ] },
};

export * as continuity from "./mischief_continuity.mjs";
export const primary = () => "cat";

// Settled when he is by the tree, his eyes on it.
export const settled = (world) => world.actors.cat.step >= THERE;
