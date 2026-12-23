// His pickup truck: its body (how it moves), where a man stands around it,
// and who rides in it.
//
//   truck: { x, z, heading, speed, curvature } at its wheel, the driver's end
//     x, z metres; heading radians; speed m/s; curvature 1/metres, positive
//     turning right (clockwise, as headings turn)
//
//   SIZE, LIMITS                        its sizes (metres) and its body's limits
//   step(truck, controls, dt?)          moves it a frame; writes the truck
//   carryRider(truck, rider)            puts the rider in his seat; writes the rider
//   spots(park, heading?, beside?) -> { name: [x, z] }  where he stands around it, parked
//   CLEAR                               how far outside its footprint a body stays
//   EDGES                               the walks between those spots
//   footprint(truck) -> { c, ax, hl, hw }  the rectangle it covers on the ground
//   middle(truck) -> [x, y, z]          its middle
//
// How it looks is truck_art.mjs's (drawn part by part in the cover order:
// draw/group.mjs).
//
// It moves as a bicycle: its yaw is its speed times its steering curvature,
// which its turning circle limits. The driver chooses { speed, curvature }
// (how he steers in: truck_turn.mjs).

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { clamp, approach } from "../world/numbers.mjs";
import { HALF_WIDTH, WHEEL_AHEAD } from "./truck_art.mjs";
import { SIZE } from "./truck_size.mjs";

export { SIZE };
// Its brakes stop it hard (5 m/s/s; an emergency stop is about 8).
// accel and decel m/s/s; its tightest turn's radius, metres; how fast its
// curvature may change, 1/metres a second.
export const LIMITS = { accel: 1.4, decel: 5.0, minRadius: 3.2, steerRate: 0.5 };

// One frame: it moves on its speed and curvature, then they move toward the
// driver's `controls` ({ speed, curvature }) within its limits.
export function step(t, controls, dt = DT) {
  const [dx, dz] = dirOf(t.heading);
  t.x += dx * t.speed * dt; t.z += dz * t.speed * dt;
  t.heading = wrap(t.heading + t.speed * t.curvature * dt);
  t.speed = approach(t.speed, controls.speed, (controls.speed > t.speed ? LIMITS.accel : LIMITS.decel) * dt);
  const k = clamp(controls.curvature, -1 / LIMITS.minRadius, 1 / LIMITS.minRadius);
  t.curvature = approach(t.curvature, k, LIMITS.steerRate * dt);
}

// Step 6 of the frame: the driver, while he rides, sits in his seat.
export function carryRider(t, rider) {
  const [dx, dz] = dirOf(t.heading), right = [dz, -dx];
  rider.x = t.x - right[0] * SIZE.seatLeft - dx * SIZE.seatBack; rider.z = t.z - right[1] * SIZE.seatLeft - dz * SIZE.seatBack;
  rider.heading = t.heading; rider.speed = 0; rider.yaw = 0;
}

// Where he stands around it, parked with its wheel at `park` and its nose
// `heading` (radians; 0 north): so many metres to its right (negative: its
// left) and ahead of its wheel, turned with it. Beside it, `beside` metres
// out from its middle line: as far as the one walking there needs
// (actors/husband.mjs works his out from his body).
const AROUND = (beside) => ({
  seat: [-SIZE.seatLeft, -SIZE.seatBack],
  "cab door": [-beside, -SIZE.seatBack],
  "truck west rear": [-beside, -SIZE.wheelToTailgate - 1.0],
  "truck west corner": [-beside, -SIZE.wheelToTailgate - 0.35],
  "truck rear": [0, -SIZE.wheelToTailgate - 1.1],
});
export function spots(park, heading = 0, beside = 1.35) {
  const [fx, fz] = dirOf(heading), [rx, rz] = [fz, -fx];
  return Object.fromEntries(Object.entries(AROUND(beside)).map(([k, [r, f]]) => [k, [park[0] + rx * r + fx * f, park[1] + rz * r + fz * f]]));
}
// How far outside its footprint a body's middle stays, metres: a foot's
// breadth (at the tailgate he stands 0.15 m back, his toes under the
// bumper). The world holds every body to it (world/sim.mjs).
export const CLEAR = 0.1;
export const EDGES = [["seat", "cab door"], ["cab door", "truck west corner"], ["cab door", "truck west rear"], ["truck west rear", "truck rear"], ["truck rear", "tailgate"]];

// Its footprint on the ground: a rectangle from its front bumper to its
// tailgate, centred a metre behind the wheel, as wide as it is drawn
// (truck_art.mjs HALF_WIDTH, its wheels' outer faces).
export function footprint(t) {
  const ax = [Math.sin(t.heading), Math.cos(t.heading)];
  return { c: [t.x - ax[0] * WHEEL_AHEAD, t.z - ax[1] * WHEEL_AHEAD], ax, hl: (SIZE.wheelToBumper + SIZE.wheelToTailgate) / 2, hw: HALF_WIDTH };
}

// The truck's middle, behind its wheel (truck_art.mjs WHEEL_AHEAD), at bed height.
export const middle = (t) => [t.x - Math.sin(t.heading) * WHEEL_AHEAD, 0.9, t.z - Math.cos(t.heading) * WHEEL_AHEAD];
