// Scene kitchen, the turkey's call: from her shutting the fridge, the cat's
// food in her hand, to her calling him in to help with the oven.
// The left half of a split screen (Steve 12-23: "This will happen in a split
// screen"), from the moment scene decorating splits it (its `split`): at the
// same time, in the living room, he hangs the ornaments, and her setup must be
// done before he has hung them all ("the kitchen setup has to be shorter than
// the amount of time that it takes him to put all ~10 ornaments on the tree";
// tests/kitchen.test.mjs holds it to that); she calls him once he is done (her
// timer is set for it: tests/decorating.test.mjs holds the order), and he hears
// her (world/next_room.mjs). One take, one set-up. The call sheet: what the director told her
// before the camera rolled. No times: each direction ends when it is true in
// the world; her timer, set before the scene, is the oven's own. Where things
// stand at "action" and at "cut" is its continuity (kitchen_continuity.mjs);
// its marks are kitchen_marks.mjs.
//
//   Wife:    you've just taken the cat's food out of the fridge: you're at the
//            counter beside it, where the cat's bowl is (the dog's is there too,
//            filled), your left hand on the fridge's handle, its door still
//            ajar, the tin in your right hand. Shut the fridge as you swing the
//            tin over the cat's bowl, all one move; open the tin and plop it into
//            the bowl, and set it down. You don't rush, but you're efficient. Then clear
//            up (the tin and its lid in the bin), and wipe the counter till the
//            timer buzzes. When the
//            oven's timer buzzes, see to it: shut it off, and open the oven
//            carefully, only part way, standing to its side, not leaning into
//            the steam; take a look; close it gently. Then call him, your hands
//            cupped round your mouth: "Honey, please come help me take the turkey
//            out of the oven!" (Steve 12-24)
//
//   Camera:  steady, by the south wall toward its west end, facing as the
//            living room's camera does: keep her and the bowls in frame while she
//            does her chores; when the timer buzzes, her and the oven, the steam
//            over it too.
//
// Why (Steve 12-23): the pets' food, ready on the counter, sets up a later
// scene; the steam foreshadows the comedy to come; and her call takes him out
// of the living room, which lets the cat at the tree.
//
// Retakes (the director's): when the timer buzzes, the cat's food is in its
// bowl and the tin is set down; when she calls him, the oven is shut.
//
// It ends with the food ready in both bowls on the counter, the oven shut, and
// her by it, having called him.

import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import { FEEDING, AT_OVEN, CALLING, THE_BOWLS, THE_OVEN, BIN, AT_BIN, WIPING, AT_MITTS, READY } from "./kitchen_marks.mjs";
import { heard } from "../world/cues.mjs";
import { step as stepOven } from "../house/oven_works.mjs";
import { step as stepSteam } from "../props/steam.mjs";
import { step as stepFood } from "../props/food.mjs";
import { step as stepTin } from "../props/tin.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";
import { tin, lid, plop, oven, mitts, cloth, fridge, says } from "../world/effects.mjs";

export const name = "kitchen";
export const draw = drawIndoors;
// The split screen's left half, alone or beside scene decorating (draw/split.mjs).
export const half = "left";
export const free = [stepOven, stepSteam, stepFood, stepTin];
export const effects = { tin, lid, plop, oven, mitts, cloth, fridge, says };
export const collision = firstCollisionIndoors;
export const rolling = () => true;

export const WORDS = "Honey, please come help me take the turkey out of the oven!";
// Her call, heard all through the house (in the living room too: scene decorating, world/next_room.mjs).
export const CALL = "she calls him";
const BUZZ = "the oven timer buzzes";

export const cast = {
  wife: { ...wife, steps: [
    { do: "feeds the cat", marks: FEEDING },
    // Her chores while the turkey finishes (Steve 12-23: never "completely frozen in time").
    { do: "picks up", what: ["lid", "tin"], stance: FEEDING.stance, facing: FEEDING.facing, edge: FEEDING.edge },
    { do: "throws away", what: ["lid", "tin"], ...AT_BIN, into: BIN },
    { do: "wipes the counter", ...WIPING, until: BUZZ },
    { do: "sees to the oven", marks: AT_OVEN, cue: heard(BUZZ), react: 0.3 },
    { do: "calls", words: WORDS, facing: CALLING, sound: CALL },
    // The mitts to hand, ready for him.
    { do: "picks up", what: ["left mitt", "right mitt"], ...AT_MITTS, edge: FEEDING.edge },
    { do: "carries to", what: ["left mitt", "right mitt"], stance: READY.stance, facing: READY.facing },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [
    // Her chores (the bowls, the bin, the counter): her and the bowls; the oven, by the lens, would
    // keep the frame wide and her small in it.
    { do: "frames", keep: ["wife", THE_BOWLS], fov: 50, ease: 0.8, until: heard(BUZZ) },
    // The timer: her and the oven, the steam over it.
    { do: "frames", keep: ["wife", THE_OVEN], fov: 50, ease: 0.8, cue: heard(BUZZ) },
  ] },
};

export const retakes = {
  "the oven timer buzzes": [
    { expect: "the cat's food is in its bowl", holds: (w) => w.bowls.cat.food === "cat food" },
    { expect: "the empty tin and its lid are in the bin", holds: (w) => w.tin === null && w.lid === null },
  ],
  "she calls him": [
    { expect: "the oven is shut", holds: (w) => w.oven.door === 0 },
  ],
};

export * as continuity from "./kitchen_continuity.mjs";
export const primary = () => "wife";

// Settled when her directions are done and the last of the steam is gone.
export const settled = (world) => world.actors.wife.step >= cast.wife.steps.length && world.steam.length === 0 && !world.food;
