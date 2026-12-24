// Scene the-oven, his haste at the oven (Steve 12-24): a fade from scene to-the-kitchen, he and she
// about where it left them (he at the oven, never back in time), the camera in the kitchen's
// south-west corner as in the split screen. He goes for the oven, impatient; she sees it and backs
// away to give him room; he yanks it open a little wider than she did and leans right over the gap,
// not foreseeing the steam, which jets up into his face; a startled beat, and he recoils, his head
// first, twisting away into a stumble down onto his hands, which turns his face to us; she steps in to
// catch him, but he catches himself; he catches his breath, and only then takes the mitts from her and
// puts them on. For most of it we see him from behind ("seeing him from the back helps
// the viewer to feel his (false) sense of urgency"), her face mostly in profile. The call sheet: what
// the director told each actor before the camera rolled. No times: each direction ends when it is
// true in the world. Where things stand at "action" and at "cut" is its continuity
// (the_oven_continuity.mjs); its marks are the_oven_marks.mjs.
//
//   Husband: at the oven, step back to give yourself room, and open it with your bare hand,
//            impatient, and lean right over it to peer in; the steam in your face, recoil: your head
//            first, then all of you, twisting away and stumbling down onto your hands; up to your
//            hands on your knees to catch your breath, your eyes on the ground; slowly straighten;
//            only then, to her for the mitts; on with them, then back to the oven, the shorter way
//            round, and open it wide: the turkey.
//   (Steve 12-24: the steam has mostly gone by then, the door open all through his recoil and the mitts.)
//   Wife:    the mitts in your hands, ready: when you see him go for the oven, back away a few
//            steps, out of his way (you know what's coming, but there's no time to stop him, and
//            maybe he'll learn); when the steam comes out, a gentle step away from the oven the
//            way he stumbles, to catch him; keep your eyes on him: his hands at the mitts and the oven,
//            then the turkey, as you wait for him to take it out.
//
//   Camera:  on the tripod in the corner: keep the two of them and the oven, the steam over it; once
//            he has the mitts, just the two of them, closer; once they're on, as he opens the oven,
//            ease the tripod round to his side, and keep the two of them and the turkey.
//
//   Editor:  when his hands hit the floor, scene mischief in a box in the top right (`split`).
//
// It ends a beat after he has looked in at the turkey. (Not yet shot: what comes after, and the split screen back to the
// living room, where the cat knocks the ornaments off: Steve 12-24.)

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import * as kitchen from "./kitchen.mjs";
import { OPENING, ASIDE, CATCH, KEEP, MITTS_KEEP, TURKEY_KEEP, ON_THE_COUNTER, SIDE } from "./the_oven_marks.mjs";
import { saw } from "../world/cues.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { inOven, pointOf } from "../props/turkey.mjs";
import { turkey } from "../world/effects.mjs";
import { POUNCE } from "./mischief.mjs";

const midpointOf = (ps) => [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length);
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";

export const name = "the-oven";
export const draw = drawIndoors;
export const free = kitchen.free;
export const effects = { ...kitchen.effects, turkey };
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [{ do: "opens the oven", marks: OPENING, eyes: "wife", offered: "she holds out the mitts", wide: true, turkey: ON_THE_COUNTER }] },
  wife: { ...wife, steps: [
    { do: "backs to", what: ["left mitt", "right mitt"], ...ASIDE, cue: saw("he goes for the oven"), react: 0.2 },
    { do: "carries to", what: ["left mitt", "right mitt"], stance: CATCH.stance, cue: saw("he opens the oven"), react: 0.25, interrupts: true },
    // (She watches him go down and catch his breath, the mitts held to her; a little into his breath,
    // she holds them out to him where she is.)
    { do: "watches", what: ["left mitt", "right mitt"], who: "husband", until: "he catches his breath", after: 0.8 },
    { do: "holds out", what: ["left mitt", "right mitt"], to: "husband", until: "he takes the mitts" },
    { do: "lets go" },
    // (Her eyes on his hands' work, the mitts, as he fumbles them on and opens the oven wide; then on
    // the turkey, as she waits for him to take it out.)
    { do: "watches", who: "husband", eyes: (world) => midpointOf(world.mitts.map((m) => m.at)), until: "the turkey shows", after: 0.3 },
    { do: "watches", who: "husband", eyes: (world) => pointOf(world.turkey ?? inOven(OVEN), 0, 0.15, 0) },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", keep: KEEP, fov: 50, ease: 0.8, until: saw("he takes the mitts") },
    // The mitts: closer, on the two of them, the oven let go.
    { do: "frames", keep: MITTS_KEEP, fov: 50, ease: 0.8, until: saw("his mitts are on") },
    // As he goes to open it wide, round to his side (SIDE): the two of them and the turkey, as he takes
    // it out and sets it on the counter, past his shoulder (Steve 12-24).
    { do: "frames", keep: TURKEY_KEEP, fov: 50, ease: 0.3, to: SIDE },
  ] },
};

export * as continuity from "./the_oven_continuity.mjs";
export const primary = () => "husband";

// Settled when he has recoiled and had his beat (she watches him to the end).
// The cat's moment: from the frame his hands hit the floor, scene mischief in a box in the picture's
// top right, over the dead space there (Steve 12-24: "box-in-a-box").
// Once the cat's feet hit the floor, the box grows to the right half over half a second, the picture
// sliding left, his half of the kitchen in the left (Steve 12-24).
// And once the cat is set to pounce, the editor cuts: the emergency broadcast (scene emergency).
export const split = { cue: "he catches himself", inset: "mischief", grows: { cue: "the cat lands", seconds: 0.5 }, cut: POUNCE };

export const settled = (world) => world.actors.husband.step >= cast.husband.steps.length;
