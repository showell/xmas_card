// Scene decorating, the ornaments: from him at the ornament box, reaching
// down for the first ball, to all twelve hung on the tree (Steve 12-23: "he
// puts 12 ornaments on the tree"). After the second, as he steps back for
// the third, the editor splits the screen, scene kitchen in its left half
// (`split`), and the camera reframes for its right half, easing the cat out
// of the picture: "We actually want the viewer to focus on the kitchen a bit
// when it is first introduced." A fade in
// from scene entering-house: the tree already up in its stand (Steve 12-23).
// One take, one set-up. The call sheet: what the director told each actor
// before the camera rolled. No times: each direction ends when it is true
// in the world, and the scene takes its natural length. Where things stand
// at "action" and at "cut" is its continuity (decorating_continuity.mjs); its
// marks are decorating_marks.mjs.
//
//   Husband: you're at the box, at the rug's far end from the tree (it never
//            occurs to you to bring it closer: the joke to come). Hang all
//            twelve balls, round the tree's west and south-west: down into the
//            box for one, over to the tree, hang it, back for the next. You're coordinated and quick,
//            the steps and the bends your body's own; never more than 4 s from
//            one ornament to the next (Steve 12-23).
//            When she calls from the kitchen, turn toward the way out, the
//            arch by the front door: not rushed, but you heard her.
//   Dog:     you've scooted off your bed toward the bookcase. Lie there and
//            follow each ornament with your eyes from his hand to the tree,
//            like a ball, and then his face on the way back for the next. When
//            she calls from the kitchen, look the way it came, then at him as
//            he turns to go.
//   Cat:     you're perched on the armchair's arm, facing the action. Alert but
//            coy: follow him with your eyes; an ear twitch now and then, your
//            tail at a rustle; don't draw attention.
//
//   Camera:  fairly steady; keep the ornaments (the box and the tree), the
//            tree and all three in frame. The pets' eyes frame the scene. When
//            he steps back for the third, the picture is half as wide (the
//            split screen): reframe for it, him, the tree, the box and the dog,
//            and let the cat go out of it, unhurried (Steve 12-23: "he can
//            exclude the cat from the picture gradually").
//
//   Editor:  when he steps back for the third, split the screen: scene kitchen
//            in the left half, this in the right (`split`).
//
// It ends with twelve balls on the tree, him stood back from his work, the
// dog and the cat where they were.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import { DECORATING, THE_TREE } from "./decorating_marks.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";
import { ornaments } from "../world/effects.mjs";
import { saw, heard } from "../world/cues.mjs";
import { nextRoom } from "../world/next_room.mjs";
import * as kitchen from "./kitchen.mjs";

export const name = "decorating";
// Her call, heard from the kitchen.
const CALL = kitchen.CALL;
export const draw = drawIndoors;
export const effects = { ornaments };
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [
    { do: "decorates", marks: DECORATING },
    // Her call from the kitchen (Steve 12-23: "Her announcement is a cue for the husband actor to
    // start turning toward the living room entrance near the front door. He should react relatively
    // quickly but not rushed").
    { do: "turns toward", to: "arch, front end", cue: heard(CALL), react: 0.5, interrupts: true },
  ] },
  dog: { ...dog, steps: [
    { do: "watches", what: "what his owner holds" },
    // Her call: his eyes go the way it came, through the arch, and then to his owner as he turns to go.
    { do: "watches", what: "arch, front end", cue: heard(CALL), react: 0.3, interrupts: true },
    { do: "watches", what: "husband", cue: saw("he turns to go"), react: 0.3 },
  ] },
  cat: { ...cat, steps: [{ do: "keeps an eye on", subject: "husband", coy: true }] },
};

// The cue for the split screen: his first step back for the third ball.
export const SPLIT = "he steps back for ornament 3";
export const split = { cue: SPLIT, left: kitchen.name };
// The kitchen, playing beside it from the split: her call is heard here.
const nextDoor = nextRoom(kitchen, SPLIT);
export const free = [nextDoor.step];
export const events = nextDoor.events;

export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", keep: ["husband", THE_TREE, "the ornament box", "dog", "cat"], fov: 62, ease: 0.6, until: saw(SPLIT) },
    { do: "frames", keep: ["husband", THE_TREE, "the ornament box", "dog"], leave: ["cat"], aspect: 9 / 8, fov: 44, ease: 1.0, cue: saw(SPLIT) },
  ] },
};

export * as continuity from "./decorating_continuity.mjs";
export const primary = () => "husband";

// Settled when his directions are done.
export const settled = (world) => world.actors.husband.step >= cast.husband.steps.length;
