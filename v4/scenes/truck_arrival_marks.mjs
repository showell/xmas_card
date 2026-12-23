// Scene truck-arrival's marks on the lot, as the call sheet (truck_arrival.mjs) uses them:
// the dog's spot by the driveway, and where all of the tree is on the lawn.
//
//   TWO_FEET                   two feet, metres
//   fromDriveway([x, z]) -> metres   how far a point is from the driveway (0 on it)
//   OUT_TOWARD                 where the dog heads out for: two feet from the driveway,
//                              three metres in from its street end, [x, z]
//   allOnTheLawn(tree) -> bool all of the tree is on the lawn, past its edge with the
//                              driveway (its bundle's girth too)
//   turnsIn(view) -> bool      the truck has turned in, its middle over the kerb

import { ROOMS } from "../world/places.mjs";
import { LENGTH, pointAt, radiusOf } from "../props/tree.mjs";

export const TWO_FEET = 0.61;

// The truck turns in: its middle (a metre behind its place, as the operator judges it: crew/operator.mjs
// rolling) over the kerb, onto the driveway. The operator's cue to close in from the wide (Steve 12-23).
export const turnsIn = (v) => { const t = v.world.truck; return t.z - Math.cos(t.heading) > ROOMS.driveway.z0; };

export function fromDriveway([x, z]) {
  const d = ROOMS.driveway;
  return Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1));
}

export const OUT_TOWARD = [ROOMS.driveway.x1 + TWO_FEET, ROOMS.driveway.z0 + 3.0];

export function allOnTheLawn(tree) {
  for (let st = 0; st <= LENGTH; st += 0.05) if (pointAt(tree, st)[0] - radiusOf(st) < ROOMS.lawn.x0) return false;
  return true;
}
