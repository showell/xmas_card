// Scene the-oven's marks: where he comes in from and where he stands to open the oven, how wide, where
// she steps aside to, and the camera. From the plan (world/plan.mjs), the oven (house/oven_works.mjs)
// and scene kitchen's marks. Metres and radians; x east, z north.
//
//   FROM       where he is at "action", a fade after scene to-the-kitchen: in the hall a step short of
//              the kitchen doorway, facing in (west)
//   OPENING    his opening's marks (actors/husband/opens_oven.mjs): his stance at the oven, facing
//              it (north), back far enough that the door, open wide, clears his feet; how wide he
//              opens it (OPEN) and where on the handle his right hand takes it
//   SHIFT      where she is at "action": scene kitchen's last frame, all of it, this far west (and
//              a little north): about where it left her, but off the camera's line to the oven,
//              so that she doesn't hide him as he comes in and opens it
//   ASIDE      where she backs away to, out of his way: west of him, by the counter, facing him (so that
//              the camera, in the south-west corner, sees her face in profile)
//   CAMERA     the set-up: scene kitchen's tripod, in the kitchen's south-west corner (Steve 12-24:
//              "the camera in the same SW corner as the earlier split-screen shot"), full screen
//   KEEP       what the operator keeps in frame: him, her, and the oven with the air over it

import { PLAN } from "../world/plan.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { SIZE as OVEN_SIZE } from "../furniture/oven.mjs";
import { SH } from "../actors/husband/lifting_body.mjs";
import { headingTo } from "../world/ground.mjs";
import { setUp, INDOORS } from "../crew/tripod.mjs";
import { TRIPOD, THE_OVEN, READY } from "./kitchen_marks.mjs";

const kitchen = PLAN.openings.kitchen, ovenFront = OVEN.at[1] - OVEN_SIZE.deep / 2;
export const SHIFT = [-0.85, 0.45];

export const FROM = { hips: [kitchen.x + 0.8, kitchen.mid], heading: -Math.PI / 2 };

// Wide: well over twice her careful 0.4 (actors/wife/sees_to_oven.mjs), the door well down.
export const OPEN = 0.95;
// (His right shoulder over the handle's middle; 0.9 m back from the oven's front: the door open
// OPEN reaches about 0.45 m out, low, and his knees come forward as he crouches to it.)
const STANCE = { hips: [OVEN.at[0] - SH, ovenFront - 0.9], heading: 0 };
export const OPENING = { from: FROM, stance: STANCE, oven: OVEN, open: OPEN, grip: 0 };

// (Straight back from where she stands, facing the doorway he comes in by, so she backs off the
// moment she sees him: scene kitchen's READY, moved by SHIFT.)
const BACK = 0.6, ASIDE_AT = [READY.stance[0] + SHIFT[0] - Math.sin(READY.facing) * BACK, READY.stance[1] + SHIFT[1] - Math.cos(READY.facing) * BACK];
export const ASIDE = { stance: ASIDE_AT, facing: headingTo(ASIDE_AT, STANCE.hips) };

// (Aimed between where she steps to and the oven, as the operator will frame the two of them.)
export const CAMERA = () => setUp(TRIPOD, [OVEN.at[0] - 0.7, 0.95, ovenFront - 0.8], 52, INDOORS);
export const KEEP = ["husband", "wife", THE_OVEN];
