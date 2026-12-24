// The frame's groups outdoors (docs/depth-order.md): the husband with his
// truck and the tree (group.mjs), the dog, and the wife, each with its
// hull, and the house's objects given (its doorway: house/front_door.mjs
// draw), in the cover order (cover_order.mjs): a group is painted after
// every group it covers. Two groups that would interleave (a piece of each
// covering a piece of the other) are a fault in the composition: the frame
// stops, naming them.
//
//   outdoorGroups(cam, f, house = []) -> [{ name, d, draw(ctx), pieces }]   in the order to paint them

import { isOutdoors } from "../world/places.mjs";
import { groupFigure } from "./group.mjs";
import { figure } from "./figures.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { scaleOf } from "../world/robot_scale.mjs";
import { dogHull, robotHull } from "../world/hulls.mjs";
import { coverOrder } from "./cover_order.mjs";

export function outdoorGroups(cam, f, house = []) {
  const groups = [groupFigure(cam, f), ...house];
  for (const [n, o] of Object.entries(f.actors)) {
    if (n === "husband" || n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
    const pieces = n === "dog" ? [dogHull(o, f.t)] : robotHull(o, robotPose(n, o, scaleOf(n)), scaleOf(n));
    groups.push({ ...figure(cam, n, o, f.t), name: n, pieces });
  }
  return coverOrder(cam, groups);
}
