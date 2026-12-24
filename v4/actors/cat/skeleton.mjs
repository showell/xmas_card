// The cat's skeleton: a quadruped's (world/quadruped.mjs), up from what he
// stands on (`o.y`), in the shape his pose numbers make of his shapes
// (shapes.mjs, poses.mjs). Lying, he rises to his arched stance by `rise`, and prowls, long and
// low, by `prowl`;
// leaping, the leap's phase takes him from the arch down into the crouch
// (to PUSH), out into the stretch (to AIR), and back into the crouch as he
// lands. His front end (chest, neck, front legs) goes with his shoulders.
//
//   shapeOf(o) -> shape          his shape now, blended from SHAPES
//   LEGS, partPoint, neckPivotAt, pawRest   a quadruped's (world/quadruped.mjs)

import { quadruped } from "../../world/quadruped.mjs";
import { mix } from "../../world/blend.mjs";
import { SHAPES } from "./shapes.mjs";
import { PUSH, AIR } from "./poses.mjs";

// Where his spine bends: the middle of his back.
const SPINE = -0.01;

// The shape he is in.
export function shapeOf(o) {
  const p = o.pose, leap = p.leap ?? 0, S = SHAPES;
  // (Hunting, he prowls: from up on his feet, long and low, by `prowl`.)
  if (leap <= 0) return mix(mix(S.lie, S.arch, p.rise ?? 0), S.prowl, p.prowl ?? 0);
  if (leap <= PUSH) return mix(S.arch, S.crouch, leap / PUSH);
  if (leap <= AIR) return mix(S.crouch, S.stretch, (leap - PUSH) / (AIR - PUSH));
  return mix(S.stretch, S.crouch, (leap - AIR) / (1 - AIR));
}

export const { LEGS, partPoint, neckPivotAt, pawRest } = quadruped({ shapeOf, spineAt: SPINE, front: ["chest", "pivot", "front"] });
