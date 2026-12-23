// Scene decorating, the first ornaments: from him at the ornament box,
// reaching down for the first ball, to three hung on the tree. A fade in
// from scene entering-house: the tree already up in its stand (Steve 12-23).
// One take, one set-up. The call sheet: what the director told each actor
// before the camera rolled. No times: each direction ends when it is true
// in the world, and the scene takes its natural length. Where things stand
// at "action" and at "cut" is its continuity (decorating_continuity.mjs); its
// marks are decorating_marks.mjs.
//
//   Husband: you're at the box, at the rug's far end from the tree (it never
//            occurs to you to bring it closer: the joke to come). Hang three
//            balls on the tree's west side: down into the box for one, over to
//            the tree, hang it, back for the next. You're coordinated and quick,
//            the steps and the bends your body's own; never more than 4 s from
//            one ornament to the next (Steve 12-23).
//   Dog:     you've scooted off your bed toward the bookcase. Lie there and
//            follow each ornament with your eyes from his hand to the tree,
//            like a ball, and then his face on the way back for the next.
//   Cat:     you're perched on the armchair's arm, facing the action. Alert but
//            coy: follow him with your eyes; an ear twitch now and then, your
//            tail at a rustle; don't draw attention.
//
//   Camera:  fairly steady; keep the ornaments (the box and the tree), the
//            tree and all three in frame. The pets' eyes frame the scene.
//
// It ends with three balls on the tree, him stood back from his work, the
// dog and the cat where they were.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import * as continuity from "./decorating_continuity.mjs";
import { DECORATING, THE_TREE } from "./decorating_marks.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";
import { ornaments } from "../world/effects.mjs";

export const name = "decorating";
export const draw = drawIndoors;
export const effects = { ornaments };
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [{ do: "decorates", marks: DECORATING }] },
  dog: { ...dog, steps: [{ do: "watches", what: "what his owner holds" }] },
  cat: { ...cat, steps: [{ do: "keeps an eye on", subject: "husband", coy: true }] },
};

export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", keep: ["husband", THE_TREE, "the ornament box", "dog", "cat"], fov: 62, ease: 0.6 },
  ] },
};

export const start = continuity.start;
export const endState = (world) => ({ scene: name, ...continuity.end(world) });
export const primary = () => "husband";

// Done when his directions are done and he has come to rest; a second more, and cut.
export function over(world) {
  const a = world.actors;
  if (a.husband.step >= cast.husband.steps.length && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}
