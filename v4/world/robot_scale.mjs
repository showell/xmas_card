// Each robot's scale against v1's robot, by name: one lookup for whoever places or draws a robot
// (his art units are 100 to the metre times it: world/robot_rig.mjs). Each robot's own size module
// is its home.
//
//   scaleOf(name) -> k   "husband" or "wife"

import { SCALE as HUSBAND } from "../actors/husband/size.mjs";
import { SCALE as WIFE } from "../actors/wife/size.mjs";

const SCALES = { husband: HUSBAND, wife: WIFE };
export function scaleOf(name) {
  const k = SCALES[name];
  if (k === undefined) throw new Error(`[robot] no robot called "${name}"`);
  return k;
}
