// The snow: the whole ground, painted first, everything else laid on it.
// His front yard is the snowy lawn between the driveway and the east hedge
// (the lawn's rectangle, for the actors, is world/plan.mjs's).
//
//   draw(prims, cam)

import { groundPatch } from "../draw/polygons.mjs";

export function draw(prims, cam) {
  groundPatch(prims, cam, [[-80, -60], [100, -60], [100, 80], [-80, 80]], "#f3f6f9");
}
