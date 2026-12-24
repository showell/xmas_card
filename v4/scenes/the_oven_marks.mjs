// Scene the-oven's marks: where he comes in from and where he stands to open the oven, how wide, where
// she steps aside to, and the camera. From the plan (world/plan.mjs), the oven (house/oven_works.mjs)
// and scene kitchen's marks. Metres and radians; x east, z north.
//
//   OPENING    his opening's marks (actors/husband/opens_oven.mjs): his stance at the oven, facing
//              it (north), where he is at "action" (a fade after scene to-the-kitchen, which leaves
//              him at the oven: never back in time, Steve 12-24), back far enough that the door, open,
//              clears his feet; how wide he opens it (OPEN) and where on the handle his right hand
//              takes it
//   SHIFT      where she is at "action": scene kitchen's last frame, all of it, this far west (and
//              a little north): about where it left her, but off the camera's line to the oven,
//              so that she doesn't hide him as he comes in and opens it
//   CATCH      where she steps to as the steam comes out, a gentle step away from the oven the way
//              he stumbles, to catch him; where she holds the mitts out to him, after (he
//              steps in to take them)
//   ASIDE      where she backs away to, out of his way: west of him, by the counter, facing him (so that
//              the camera, in the south-west corner, sees her face in profile)
//   CAMERA     the set-up: scene kitchen's tripod, in the kitchen's south-west corner (Steve 12-24:
//              "the camera in the same SW corner as the earlier split-screen shot"), full screen
//   KEEP       what the operator keeps in frame: him, her, and the oven with the air over it
//   MITTS_KEEP   then, as he puts the mitts on: the two of them from the waist up
//   SIDE       where the camera eases round to as he opens the oven wide: the south wall's east end
//   TURKEY_KEEP  then, there: the two of them from the waist up, and the turkey
//   ON_THE_COUNTER   where on the counter beside the oven he sets the turkey down, its pan's middle, [x, z]
//              (Steve 12-24: "The counter beside the oven is perfect"): on the counter west of it, the
//              one wide enough, just clear of the oven and over the cloth's edge

import { OVEN } from "../house/oven_works.mjs";
import { hull as turkeyHull, inOven } from "../props/turkey.mjs";
import { corners } from "../world/boxes.mjs";
import { SIZE as OVEN_SIZE } from "../furniture/oven.mjs";
import { SH } from "../actors/husband/lifting_body.mjs";
import { restOf } from "../actors/husband/opens_oven.mjs";
import { headingTo } from "../world/ground.mjs";
import { setUp, INDOORS } from "../crew/tripod.mjs";
import { squareTo, BODY } from "../crew/operator/subjects.mjs";
import { HEIGHT as HUSBAND } from "../actors/husband/size.mjs";
import { HEIGHT as WIFE } from "../actors/wife/size.mjs";
import { TRIPOD, THE_OVEN, READY } from "./kitchen_marks.mjs";
import { WAY } from "./to_the_kitchen_marks.mjs";

const ovenFront = OVEN.at[1] - OVEN_SIZE.deep / 2;
export const SHIFT = [-0.85, 0.45];
export const ON_THE_COUNTER = [OVEN.at[0] - OVEN_SIZE.across / 2 - 0.4, OVEN.at[1] - 0.07];

// A little wider than her careful 0.4 (actors/wife/sees_to_oven.mjs) (Steve 12-24: "I forgot how tall
// he is relative to the oven ... you can make the angle he opens the oven a little less severe").
export const OPEN = 0.55;
// (His right shoulder over the handle's middle. At first as far back from the oven's front as scene
// to-the-kitchen leaves him (its WAY's end), no further; then he steps back to 0.85 m from it, to lean
// to it naturally (Steve 12-24: "He is tall and knows his own height"): bent, his head is over the
// gap.)
const START = { hips: [OVEN.at[0] - SH, WAY[WAY.length - 1][1]], heading: 0 };
const STANCE = { hips: [START.hips[0], ovenFront - 0.85], heading: 0 };
export const OPENING = { start: START, stance: STANCE, oven: OVEN, open: OPEN, grip: 0 };
// Where he catches his breath after his lunge out of the steam (actors/husband/opens_oven.mjs).
const REST = restOf(STANCE);

// (Straight back from where she stands, facing the doorway he comes in by, so she backs off the
// moment she sees him: scene kitchen's READY, moved by SHIFT.)
const BACK = 0.6, ASIDE_AT = [READY.stance[0] + SHIFT[0] - Math.sin(READY.facing) * BACK, READY.stance[1] + SHIFT[1] - Math.cos(READY.facing) * BACK];
export const ASIDE = { stance: ASIDE_AT, facing: headingTo(ASIDE_AT, STANCE.hips) };
// Where she steps to as the steam comes out, gently, away from the oven the way he stumbles, to catch
// him (Steve 12-24; he catches himself): from where she backed to, this far along his stumble's way,
// turned this much toward him (radians: less of a turn for her, there and back). Where it leaves him is
// a little south of her: watching him there, her face is in profile to the camera.
const STEP = 0.28, TOWARD = 0.5, way = headingTo(STANCE.hips, REST) - TOWARD;
const CATCH_AT = [ASIDE_AT[0] + Math.sin(way) * STEP, ASIDE_AT[1] + Math.cos(way) * STEP];
export const CATCH = { stance: CATCH_AT };

// (Aimed between her and the oven, the two of them whole, as the operator will keep them.)
export const CAMERA = () => setUp(TRIPOD, [OVEN.at[0] - 0.7, 1.1, ovenFront - 0.8], 58, INDOORS);
export const KEEP = ["husband", "wife", THE_OVEN];
// Then, the mitts: the two of them from the waist up (their hands, the mitts, their faces).
const WAIST = 0.85;
export const MITTS_KEEP = [
  { name: "him, waist up", pts: (world) => squareTo(world, world.actors.husband, BODY.husband[0], WAIST, HUSBAND) },
  { name: "her, waist up", pts: (world) => squareTo(world, world.actors.wife, BODY.wife[0], WAIST, WIFE) },
];
// As he opens the oven wide, the camera eases round to his side (Steve 12-24: "queue the camera
// change ... We don't necessarily need to see the entire turkey"): along the south wall to its east
// end, clear of them both, where it sees him from his right, her facing him, and the turkey come out
// past his shoulder onto the counter, some of it.
export const SIDE = [9.8, 2.1, 21.4];
// There: the two of them from the waist up (too close for him whole), and the turkey wherever it is
// (props/turkey.mjs).
export const TURKEY_KEEP = [...MITTS_KEEP, { name: "the turkey", pts: (world) => corners(turkeyHull(world.turkey ?? inOven(OVEN))) }];
