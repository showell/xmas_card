// The driveway: from the kerb to the garage door, as wide as the garage.
// Metres; x east, z north.
//
//   place(garageBox, kerb) -> { x0, x1, z0, z1 }
//   draw(prims, cam, driveway)

import { groundPatch } from "../draw/polygons.mjs";

export function place(garage, kerb) {
  return { x0: garage.x0, x1: garage.x1, z0: kerb, z1: garage.z0 };
}

export function draw(prims, cam, dw) {
  groundPatch(prims, cam, [[dw.x0, dw.z0], [dw.x1, dw.z0], [dw.x1, dw.z1], [dw.x0, dw.z1]], "#c9d0d6");
}
