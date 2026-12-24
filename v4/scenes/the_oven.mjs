// Scene the-oven, his haste at the oven (Steve 12-24): a fade from scene to-the-kitchen, he and she
// about where it left them, the camera in the kitchen's south-west corner as in the split screen. He
// comes in, impatient, ready to open the oven; she sees it and backs away to give him room; he
// opens it wider than she did, leaning further down to it, and the steam billows out; he recoils,
// which turns his face to us. For most of it we see him from behind ("seeing him from the back helps
// the viewer to feel his (false) sense of urgency"), her face mostly in profile. The call sheet: what
// the director told each actor before the camera rolled. No times: each direction ends when it is
// true in the world. Where things stand at "action" and at "cut" is its continuity
// (the_oven_continuity.mjs); its marks are the_oven_marks.mjs.
//
//   Husband: in you come, in haste, straight to the oven, and open it with your bare hand, wide,
//            leaning well down to it; peer in, till the steam is in your face; recoil, and turn
//            to her.
//   Wife:    the mitts in your hands, ready: when you see him coming, back away a few steps, out
//            of his way, and keep your eyes on him.
//
//   Camera:  on the tripod in the corner: keep the two of them and the oven, the steam over it.
//
// It ends a beat after his recoil. (Not yet shot: what comes after, and the split screen back to the
// living room, where the cat knocks the ornaments off: Steve 12-24.)

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import * as kitchen from "./kitchen.mjs";
import { OPENING, ASIDE, KEEP } from "./the_oven_marks.mjs";
import { saw } from "../world/cues.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";

export const name = "the-oven";
export const draw = drawIndoors;
export const free = kitchen.free;
export const effects = kitchen.effects;
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [{ do: "opens the oven", marks: OPENING, away: "wife" }] },
  wife: { ...wife, steps: [
    { do: "backs to", what: ["left mitt", "right mitt"], ...ASIDE, cue: saw("he comes in"), react: 0.2 },
    { do: "watches", what: ["left mitt", "right mitt"], who: "husband" },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [{ do: "frames", keep: KEEP, fov: 50, ease: 0.8 }] },
};

export * as continuity from "./the_oven_continuity.mjs";
export const primary = () => "husband";

// Settled when he has recoiled and had his beat (she watches him to the end).
export const settled = (world) => world.actors.husband.step >= cast.husband.steps.length;
