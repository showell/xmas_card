// The sidewalks along both sides of the street. The north one ends at the
// kerb, where his lot begins. Metres; z north.
//
//   SIZE              its width
//   KERB              where his lot begins (z): the north sidewalk's north edge
//   draw(prims, cam)

import { groundPatch } from "../draw/polygons.mjs";
import { NORTH_EDGE, SOUTH_EDGE } from "./road.mjs";

export const SIZE = { width: 1.6 };
export const KERB = NORTH_EDGE + SIZE.width;

export function draw(prims, cam) {
  groundPatch(prims, cam, [[-80, NORTH_EDGE], [100, NORTH_EDGE], [100, KERB], [-80, KERB]], "#d7dde2");
  groundPatch(prims, cam, [[-80, SOUTH_EDGE - SIZE.width], [100, SOUTH_EDGE - SIZE.width], [100, SOUTH_EDGE], [-80, SOUTH_EDGE]], "#d7dde2");
}
