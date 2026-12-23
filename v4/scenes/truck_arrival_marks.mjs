// Scene truck-arrival's marks on the lot, as the call sheet (truck_arrival.mjs) uses them:
// the dog's spot by the driveway, where all of the tree is on the lawn, and the camera's.
//
//   TWO_FEET                   two feet, metres
//   fromDriveway([x, z]) -> metres   how far a point is from the driveway (0 on it)
//   OUT_TOWARD                 where the dog heads out for: two feet from the driveway,
//                              three metres in from its street end, [x, z]
//   allOnTheLawn(tree) -> bool all of the tree is on the lawn, past its edge with the
//                              driveway (its bundle's girth too)
//   turnsIn(view) -> bool      the truck has turned in, its middle over the kerb
//   RIGHT_EDGE                 the marks for the operator's right edge (crew/operator/frames.mjs):
//                              name -> { at, keep, leaves? }: "the cat" (just past him on the sill),
//                              "the door" (just past its right jamb), "short of the door" (just left
//                              of it and its trim, to leave it out: `leaves`, its outermost trim)
//   rolling(frame, cam) -> bool   whether the movie has started rolling at this stored frame (below)

import { ROOMS } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { LENGTH, pointAt, radiusOf } from "../props/tree.mjs";

export const TWO_FEET = 0.61;

// The truck turns in: its middle (a metre behind its place, as the operator judges it:
// rolling, below) over the kerb, onto the driveway. The operator's cue to close in from the wide (Steve 12-23).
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

export const RIGHT_EDGE = {
  "the cat": { at: [PLAN.spots.sill[0] + 0.4, PLAN.spots.sill[1]], keep: true },
  "the door": { at: [PLAN.door.b + 0.3, PLAN.F], keep: true },
  "short of the door": { at: [PLAN.door.a - 0.15, PLAN.F], keep: false, leaves: [PLAN.door.a - 0.1, PLAN.F] },
};

// He starts rolling once the truck's middle (a metre behind its place, a
// metre up) is in view at or left of the middle of his frame, so the movie
// never opens on an empty street. `cam` is the camera already projected
// (crew/projection.mjs project), not tripod.mjs's unprojected lens.
export function rolling(frame, cam) {
  const t = frame.truck, mid = [t.x - Math.sin(t.heading), 1.0, t.z - Math.cos(t.heading)];
  const p = cam.project(mid);
  return p !== null && p.x <= cam.W / 2;
}
