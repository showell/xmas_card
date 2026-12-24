// Scene kitchen's marks: where its things are, where she stands for each
// job, and its camera, from the kitchen's fixtures (house/kitchen.mjs) and
// her reach (actors/wife/hands.mjs). Metres; x east, z north, y up.
//
//   BOWLS       the pets' bowls on the counter, near its front (in her short reach), west of
//               where she works: the dog's (his food
//               in it already), the cat's (empty) (props/bowl.mjs)
//   START       where she is at "action": just past the fridge, walking to the counter, the
//               tin in her hand: { at [x, z], heading, speed }
//   FEEDING     her marks for feeding the cat (actors/wife/feeds_cat.mjs): her place at the
//               counter facing it, where she holds the tin open, where the lid and the tin go
//   AT_OVEN     her place beside the oven's door (west of it, clear of its swing and of the
//               steam that rises in front of it), facing a little east of north toward it
//               (actors/wife/sees_to_oven.mjs)
//   CALLING     the way she faces to call him: toward him, by the tree, through the wall
//   TIMER       the oven's timer at "action", seconds (it was set before the scene)
//   BIN, AT_BIN, CLOTH, WIPING, MITTS, AT_MITTS, READY   her chores' marks (below)
//   TRIPOD, CAMERA   the one set-up: a tripod by the south wall toward its west end, facing about
//               north-north-east as the living room's does, framed for the split screen's left half
//               (aspect 9/8)
//   THE_BOWLS, THE_OVEN   the operator's marks (crew/operator/subjects.mjs): the bowls; the oven
//               and the air over it, where the steam goes

import { PLAN } from "../world/plan.mjs";
import { SIZE as COUNTER } from "../furniture/counter.mjs";
import { SIZE as OVEN_SIZE } from "../furniture/oven.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { HEIGHT as TIN } from "../props/tin.mjs";
import { setUp, INDOORS } from "../crew/tripod.mjs";
import { headingTo } from "../world/ground.mjs";
import { SPOTS } from "../world/places.mjs";
import { SCALE } from "../actors/wife/size.mjs";

const K = PLAN.kitchen, counter = PLAN.fixtures.find((p) => p.name === "counter"), fridge = PLAN.fixtures.find((p) => p.kind === "fridge");
const top = COUNTER.tall, front = counter.at[1] - COUNTER.deep / 2;
// Where she works at the counter: her hips this far back from its front.
// (Far enough back that, turning away from it, her arms, hanging splayed a little from her sides,
// clear its edge.)
// (Her distances from what she works at, worked out for v1's figure, go with her scale: actors/wife/size.mjs.)
const her = (m) => m * SCALE;
const BACK = her(0.42), WORK_X = counter.at[0] - 0.12;

export const BOWLS = {
  dog: { at: [WORK_X - 0.45, top, front + 0.16], radius: 0.095, food: "kibble", whose: "dog" },
  cat: { at: [WORK_X - 0.05, top, front + 0.12], radius: 0.075, food: null, whose: "cat" },
};

const stance = [WORK_X, front - BACK], fridgeFront = fridge.at[1] - 0.35;
// (A step out from the fridge's door, clear of it, on her way.)
const from = [fridge.at[0] + 0.45, fridgeFront - 0.55];
export const START = { at: from, heading: headingTo(from, stance), speed: 0.9 };

export const FEEDING = {
  stance, facing: 0, bowl: "cat",
  holdAt: [WORK_X - 0.13, top + 0.12, front + 0.04],
  lidAt: [WORK_X + 0.22, top + 0.002, front + 0.1],
  tinAt: [WORK_X - 0.25, top + TIN / 2 + 0.001, front + 0.1],
  edge: { y: top, z: front },
};

// Beside the oven's door, west of it, a little back from the counter's front.
const ovenFront = OVEN.at[1] - OVEN_SIZE.deep / 2;
// (Worked out on the napkin: from here the least bends that reach the button and the handle, shut and
// open, are all within hers, and her head, bent deepest, stays a hand west of the steam's edge.)
// (She comes up to it from behind, straight in, and stops a few centimetres short.)
// (At her height, searched again over a grid by a run of the scene each: a few centimetres nearer, her
// upper arm went into the worktop as she bent to the button; further, the handle was past her reach.
// Found for her SCALE 1.2, not worked out from it: a change of her size searches again.)
export const AT_OVEN = { stance: [OVEN.at[0] - OVEN_SIZE.door.across / 2 - 0.37, ovenFront - 0.53], facing: 0.3 };
// Toward him, through the wall: he is by the tree, in the living room's north-east corner, almost
// due east of her (Steve 12-23: calling toward the doorway, "she's technically facing the wrong
// way"); on the split screen, toward his half.
export const CALLING = headingTo(AT_OVEN.stance, SPOTS["the stand"]);

// (So that she calls him a moment after he has hung the twelfth ball, beside her in the split screen,
// and stepped back from his work: the story's "only then does the turkey call come"
// (docs/story/characters.md); tests/decorating.test.mjs holds the order. She has the cat's food
// down at about 7.7 s and the tin in the bin by 14.5 s, and wipes the counter till it buzzes.)
export const TIMER = 19.5;

// Her chores while the turkey finishes: the tin and its lid into the bin (from her place at it, south-
// east of it, facing it); the counter wiped where she worked, round and round till the timer buzzes;
// and once she has called him, the mitts, lying at the counter's end by the oven, to hand.
export const BIN = PLAN.fixtures.find((p) => p.kind === "bin");
// (South-east of it, facing it: her right arm clear of the fridge's handles beside it.)
// (Searched over a grid of stances by a run of the scene each: from nearer, her head or arm went into the
// wall or the fridge as she leaned; from further, the bin was past her reach.)
const binStance = [BIN.at[0] + her(0.46), BIN.at[1] - her(0.17)];
export const AT_BIN = { stance: binStance, facing: headingTo(binStance, BIN.at) };
export const CLOTH = { at: [WORK_X + 0.45, top + 0.003, front + 0.1], heading: 0.25 };
// (A little further back than she works at the bowls: she arrives a few centimetres short of her
// place, and turning away after, her hanging arms must clear the edge.)
export const WIPING = { stance: [WORK_X + 0.35, front - her(0.48)], facing: 0, around: [WORK_X + 0.25, top, front + 0.1], edge: { y: top, z: front } };
const mittsX = OVEN.at[0] - OVEN_SIZE.across / 2 - 0.15;
export const MITTS = [-0.08, 0.08].map((dx) => ({ at: [mittsX + dx, top + 0.016, front + 0.12], heading: 0.1, held: false }));
export const AT_MITTS = { stance: [mittsX, front - her(0.42)], facing: 0 };
// Holding the mitts, out of his way to the oven, facing the doorway he will come in by: ready for him.
// (South of the line from the doorway to the oven, so that, coming in, he doesn't hide her from the
// camera following him in: scene to-the-kitchen.)
const READY_AT = [AT_OVEN.stance[0] + 0.25, AT_OVEN.stance[1] - 0.9];
export const READY = { stance: READY_AT, facing: headingTo(READY_AT, SPOTS["kitchen doorway, hall side"]) };

// South of her work, toward the kitchen's south-west corner, a little above her head, facing about
// north-north-east, as the living room's camera does in its room (Steve 12-23: "the camera should be
// more directly south of her ... facing more or less the same direction as the living camera"): the
// house's geometry reads the same in both halves of the split screen, east to the right, so she calls
// toward his half.
// (Scene the-oven shoots from this corner too, full screen: the-oven_marks.mjs.)
export const TRIPOD = [K.x0 + 0.6, 1.9, K.z0 + 0.45];
export const CAMERA = () => setUp(TRIPOD, [WORK_X + 0.3, 0.8, front - 0.1], 58, INDOORS, 9 / 8);

export const THE_BOWLS = { name: "the bowls", pts: Object.values(BOWLS).flatMap((b) => [[b.at[0] - b.radius, top, b.at[2]], [b.at[0] + b.radius, top + 0.05, b.at[2]]]) };
export const THE_OVEN = { name: "the oven", pts: [[OVEN.at[0] - 0.38, 0, ovenFront], [OVEN.at[0] + 0.38, 0, ovenFront], [OVEN.at[0], 1.5, ovenFront - 0.2]] };
