// Scene mischief, the cat's moment (Steve 12-24): the living room, alone but for the pets, while
// in the kitchen he goes down on his hands. The editor shows it in a box in scene the-oven's
// picture (its `split`), from the frame his hands hit the floor; a cameraman in the living room has
// the same cue. The cat, suddenly the star, senses his moment: already perked up on the armchair's
// arm, he gets down off the chair, quietly, and stalks to the tree. The call sheet: what the
// director told each actor before the camera rolled. No times: each direction ends when it is true
// in the world. Where things stand at "action" and at "cut" is its continuity
// (mischief_continuity.mjs); its marks are mischief_marks.mjs.
//
//   Cat:     your moment: down off the armchair's arm onto its seat, along it, down to the floor,
//            and on to the tree, steadily and stealthily, your eyes on the tree.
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
import { ON_SEAT, SEAT_FRONT, FLOOR, AT_TREE, ROUND_CAT } from "./mischief_marks.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";

export const name = "mischief";
export const draw = drawIndoors;
// Alone, in its dailies, it plays in the right half: the shape of its box (draw/split.mjs).
export const half = "right";
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  cat: { ...cat, steps: [
    { do: "hops down", to: ON_SEAT, onto: SEAT },
    { do: "stalks", way: [SEAT_FRONT] },
    { do: "hops down", to: FLOOR },
    { do: "stalks", way: [AT_TREE] },
    { do: "eyes", subject: "the stand" },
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
