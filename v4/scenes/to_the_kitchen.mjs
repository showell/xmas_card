// Scene to-the-kitchen, the call answered: from him turned toward the arch, her call just heard, to
// him in the kitchen with her and the mitts (Steve 12-24). A straight cut from scene decorating: the
// editor goes back to the living room's camera, full screen, and the cat and the armchair are back
// in the picture, the cat where he was ("the cat's con is that it's just watching harmlessly"). The
// action part of the card: his haste before the chaos the cat unleashes next. One take; the camera
// leaves its tripod. The call sheet: what the director told each actor before the camera rolled.
// No times: each direction ends when it is true in the world. Where things stand at "action" and at
// "cut" is its continuity (to_the_kitchen_continuity.mjs); its marks are to_the_kitchen_marks.mjs.
//
//   Husband: you heard her; go, in some haste (slightly rattled by the oven): to the front door's
//            end of the room, through the arch, up the hall, and into the kitchen, to the oven.
//   Wife:    go on as you were (scene kitchen's call sheet): the mitts to hand, and ready for him,
//            out of his way, facing the doorway.
//   Dog:     your eyes on him as he goes.
//   Cat:     stay where you are, coy, watching him go.
//
//   Camera:  you heard her as he did. Pretty quickly, tighten on just him, the pets out of the
//            picture; keep on his face as he comes toward you; step back east out of his way, so he
//            cuts the corner on the inside of you; as he goes past you, he gets ahead:
//            off the tripod and after him, through the hall into the kitchen, seen from behind,
//            the camera in your hands: "a little more shaky and urgent ... supposed to make us feel
//            tense" (Steve 12-24).
//
// It ends as he is in the kitchen and we see her with the mitts (Steve 12-24: "You can cut as soon as
// he crosses into the kitchen and we see her with the mitts").

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import * as kitchen from "./kitchen.mjs";
import { ornaments } from "../world/effects.mjs";
import { WAY, HIM, HIM_AND_HER, HER, ASIDE } from "./to_the_kitchen_marks.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";
import { roomAt } from "../world/places.mjs";
import { dist } from "../world/ground.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";

export const name = "to-the-kitchen";
// Cut straight in from the scene before: no fade (crew/editor.mjs).
export const fade = false;
export const draw = drawIndoors;
export const free = kitchen.free;
export const effects = { ornaments, ...kitchen.effects };
export const collision = firstCollisionIndoors;
export const rolling = () => true;

// His hurry: some haste, not a run.
const HASTE = 1.15;
// He's near the camera: the cameraman's cue to take it in hand.
const NEAR = 3.4;

export const cast = {
  husband: { ...husband, steps: [{ do: "hurries to", way: WAY, quick: HASTE }] },
  wife: { ...wife, steps: kitchen.cast.wife.steps },
  dog: { ...dog, steps: [{ do: "watches", what: "husband" }] },
  cat: { ...cat, steps: [{ do: "keeps an eye on", subject: "husband", coy: true }] },
};

const near = (view) => { const h = view.world.actors.husband, P = view.world.camera.position; return dist([h.x, h.z], [P[0], P[2]]) < NEAR; };
export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", keep: [HIM], leave: ["cat", "dog"], fov: 34, ease: 0.35, until: near },
    { do: "follows on foot", after: "husband", aside: ASIDE, behind: 1.6, pace: 2.2, height: 1.6, aim: HIM_AND_HER, fov: 45 },
  ] },
};

export * as continuity from "./to_the_kitchen_continuity.mjs";
export const primary = () => "husband";

// Whom the lens sees whole, in the picture (a subject: subjects.mjs).
export function seen(world, n) {
  const P = project(lens(world.camera), ...pane(world.camera));
  return pointsOf(world, n).every((p) => { const q = P.project(p); return q && q.x >= 0 && q.x <= P.W && q.y >= 0 && q.y <= P.H; });
}
// Settled when he is in the kitchen, there, and she is ready with the mitts, in the picture (the mitts
// in her hands and up).
export const settled = (world) => {
  const h = world.actors.husband, w = world.actors.wife;
  return h.step >= cast.husband.steps.length && roomAt([h.x, h.z]) === "kitchen" && w.step >= cast.wife.steps.length && seen(world, HER);
};
