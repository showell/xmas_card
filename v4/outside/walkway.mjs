// The walk up to the front door: straight from the kerb, as wide as the door.
// Metres; x east, z north.
//
//   place(door, kerb) -> { x0, x1, z0, z1 }
//   draw(prims, cam, walkway)

import { groundPatch } from "../draw/polygons.mjs";

export function place(door, kerb) {
  return { x0: door.a, x1: door.b, z0: kerb, z1: door.z };
}

export function draw(prims, cam, w) {
  groundPatch(prims, cam, [[w.x0, w.z0], [w.x1, w.z0], [w.x1, w.z1], [w.x0, w.z1]], "#d2d8dd");
}
