// The street: two lanes running east-west, its centre line at z = 0. The
// truck comes in along the north lane, the one nearer the house. Metres;
// z north.
//
//   SIZE                      its width
//   NORTH_LANE                the north lane's middle (z)
//   SOUTH_EDGE, NORTH_EDGE    its edges (z)
//   draw(prims, cam)

import { groundPatch } from "../draw/polygons.mjs";

export const SIZE = { width: 8 };
export const NORTH_LANE = SIZE.width / 4;      // the north lane's middle
export const SOUTH_EDGE = -SIZE.width / 2, NORTH_EDGE = SIZE.width / 2;

export function draw(prims, cam) {
  groundPatch(prims, cam, [[-80, SOUTH_EDGE], [100, SOUTH_EDGE], [100, NORTH_EDGE], [-80, NORTH_EDGE]], "#9aa3ab");
}
