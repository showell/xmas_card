// Scene kitchen's marks: where its things are, where she stands for each
// job, and its camera, from the kitchen's fixtures (house/kitchen.mjs) and
// her reach (actors/wife/hands.mjs). Metres; x east, z north, y up.
//
//   BOWLS       the pets' bowls on the counter, near its front (in her short reach), west of
//               where she works: the dog's (his food
//               in it already), the cat's (empty) (props/bowl.mjs)
//   FEEDING     her marks for feeding the cat (actors/wife/feeds_cat.mjs): her place at the
//               counter facing it, by the fridge (where she is at "action"), how far its door is
//               ajar then and where her hand has its handle, where the lid and the tin go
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

const K = PLAN.kitchen, counter = PLAN.fixtures.find((p) => p.name === "counter");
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

// At the counter's west end, by the fridge, turned a little toward the cat's bowl from the fridge on
// her left: her left hand reaches its handle, ajar and shut, her right the cat's bowl, both standing;
// she stands clear of the door's swing, her left shoulder a hand in front of the door, ajar.
// (Worked out on the napkin: from no place clear of the door can her left hand also reach the tin
// over the cat's bowl, bar at full stretch, so she brings it in before her to open it.)
const stance = [WORK_X - 0.3, front - her(0.36)];

export const FEEDING = {
  stance, facing: 0.2, bowl: "cat",
  // (Ajar enough for the light inside to show in the gap, no more: Steve 12-24, "open enough so light
  // peeks out but not open enough that we need detail for the inside".)
  door: { ajar: 0.15, grip: 0.9 },
  // Where her right hand holds the tin as her left opens it: before her, over the worktop.
  holdAt: [WORK_X - 0.25, top + 0.12, front + 0.04],
  // The lid set down by her left hand, west of the dog's bowl; the tin by her right, east of the cat's.
  lidAt: [WORK_X - 0.65, top + 0.002, front + 0.1],
  tinAt: [WORK_X + 0.15, top + TIN / 2 + 0.001, front + 0.1],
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
// down at about 4.4 s and the tin in the bin by 13.8 s, and wipes the counter till it buzzes.)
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
// (As far back as she works at the counter, BACK: turning away after, her hanging arms clear its edge.
// West of her rounds' middle, so her right hand wipes before her: from further back or further east,
// the rounds were past her reach however she bent, found once she had time for a round before the
// timer buzzed. She arrives a few centimetres short of her place.)
export const WIPING = { stance: [WORK_X + 0.15, front - BACK], facing: 0, around: [WORK_X + 0.25, top, front + 0.1], edge: { y: top, z: front } };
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
