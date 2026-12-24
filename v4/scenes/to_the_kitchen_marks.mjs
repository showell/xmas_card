// Scene to-the-kitchen's marks: his way from the tree to the kitchen, and what the operator keeps
// in frame. From the plan (world/plan.mjs) and the camera where scene decorating left it. Metres;
// x east, z north.
//
//   WAY        his way: from where he stands by his work, across the living room past the
//              cameraman (who stands by the arch, decorating_marks.mjs CAMERA), through the arch at
//              the hall's front end, up the hall, and in through the kitchen doorway, to the oven
//   HIM        the operator's mark: his head and shoulders, square to the lens
//   HER        her from the waist up (the mitts in her hands), square to the lens
//   HIM_AND_HER   his head and shoulders, and her too once he is in the kitchen with her

import { PLAN } from "../world/plan.mjs";
import { roomAt } from "../world/places.mjs";
import { HEIGHT as HUSBAND } from "../actors/husband/size.mjs";
import { HEIGHT as WIFE } from "../actors/wife/size.mjs";
import { CAMERA } from "./decorating_marks.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { SIZE as OVEN_SIZE } from "../furniture/oven.mjs";

const arch = PLAN.openings.arch, kitchen = PLAN.openings.kitchen, hall = PLAN.hall, C = CAMERA().position;
const hallMiddle = (hall.x0 + hall.x1) / 2, doorway = kitchen.mid;
// (Napkin: about 18 m, some 11 s at his hurried 1.7 m/s.)
export const WAY = [
  // Past the cameraman on his south-east, nearer the arch, 0.8 m off.
  [C[0] + 0.65, C[2] - 0.45],
  // Through the arch at its middle, and round into the hall, up its middle.
  [arch.x, (arch.a + arch.b) / 2],
  [hallMiddle, arch.b],
  [hallMiddle, doorway - 0.8],
  // Round, and square through the doorway's middle (it is a metre wide, his swinging arms nearly
  // that), and in to the oven, short of its door.
  [kitchen.x + 0.8, doorway],
  [kitchen.x - 0.3, doorway],
  [OVEN.at[0] + 0.06, OVEN.at[1] - OVEN_SIZE.deep / 2 - 0.55],
];

// His head and shoulders, square to the lens, as subjects.mjs squares a body: his breadth, from his
// shoulders to the top of his head.
const SHOULDERS = 1.45;
const square = (world, a, r, y0, y1) => {
  const P = world.camera.position, dx = a.x - P[0], dz = a.z - P[2], d = Math.hypot(dx, dz) || 1, across = [dz / d, -dx / d], out = [];
  for (const s of [-r, r]) for (const y of [y0, y1]) out.push([a.x + across[0] * s, y, a.z + across[1] * s]);
  return out;
};
export const HIM = { name: "his head and shoulders", pts: (world) => square(world, world.actors.husband, 0.3, SHOULDERS, HUSBAND) };
// Her, from her waist (the mitts in her hands) up.
const WAIST = 0.6;
export const HER = { name: "her, waist up", pts: (world) => square(world, world.actors.wife, 0.25, WAIST, WIFE) };
export const HIM_AND_HER = { name: "him, and her once he is in with her", pts: (world) => {
  const h = world.actors.husband, w = world.actors.wife, both = roomAt([h.x, h.z]) === roomAt([w.x, w.z]);
  return [...HIM.pts(world), ...(both ? HER.pts(world) : [])];
} };
