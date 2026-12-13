// His pickup truck: its body (how it moves), where a man stands around it,
// who rides in it, and how it looks.
//
//   truck: { x, z, heading, speed, curvature } at its wheel, the driver's end
//     x, z metres; heading radians; speed m/s; curvature 1/metres, positive
//     turning right (clockwise, as headings turn)
//
//   SIZE, LIMITS                        its sizes (metres) and its body's limits
//   step(truck, controls, dt?)          moves it a frame; writes the truck
//   carryRider(truck, rider)            puts the rider in his seat; writes the rider
//   spots(park) -> { name: [x, z] }     where he stands around it, parked
//   EDGES                               the walks between those spots
//   footprint(truck) -> { c, ax, hl, hw }  the rectangle it covers on the ground
//   middle(truck) -> [x, y, z]          its middle
//   figure(cam, truck, load) -> { fig, hides(o) }  drawn, with what lies in its bed
//
// It moves as a bicycle: its yaw is its speed times its steering curvature,
// which its turning circle limits. The driver chooses { speed, curvature }
// (how he steers in: truck_turn.mjs).

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { clamp, approach } from "../world/numbers.mjs";
import { truckArt } from "./truck_art.mjs";

// Its wheel is 1.2 m behind its front bumper; the bed runs 3.2 m back from
// the wheel; the driver sits 0.45 m left of the middle line, 0.2 m back.
export const SIZE = { wheelToBumper: 1.2, wheelToTailgate: 3.2, seatLeft: 0.45, seatBack: 0.2 };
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

// Where he stands around it, parked nose north with its wheel at `park`.
export function spots(park) {
  const x = park[0], rear = park[1] - SIZE.wheelToTailgate;
  return {
    seat: [x - SIZE.seatLeft, park[1] - SIZE.seatBack],
    "cab door": [x - 1.35, park[1] - SIZE.seatBack],
    "truck west rear": [x - 1.35, rear - 1.0],
    "truck rear": [x, rear - 1.1],
  };
}
export const EDGES = [["seat", "cab door"], ["cab door", "truck west rear"], ["truck west rear", "truck rear"], ["truck rear", "tailgate"]];

// Its footprint on the ground: a rectangle from its front bumper to its
// tailgate, centred a metre behind the wheel.
export function footprint(t) {
  const ax = [Math.sin(t.heading), Math.cos(t.heading)];
  return { c: [t.x - ax[0] * 1.0, t.z - ax[1] * 1.0], ax, hl: (SIZE.wheelToBumper + SIZE.wheelToTailgate) / 2, hw: 0.95 };
}

// The truck's middle, a metre behind its wheel, at bed height.
export const middle = (t) => [t.x - Math.sin(t.heading) * 1.0, 0.9, t.z - Math.cos(t.heading) * 1.0];

// The truck as one figure: its parts, and `load` (what lies in its bed),
// sorted among themselves. Returns the figure and a test for whether it
// stands between the camera and a body at { x, z }.
export function figure(cam, t, load) {
  const [sx, sz] = [Math.sin(t.heading), Math.cos(t.heading)], mid = middle(t), parts = [];
  truckArt(parts, cam, [t.x, t.z], t.heading);
  load(parts);
  parts.sort((p, q) => q.d - p.d);
  const d = cam.depth(mid);
  return {
    fig: { d, draw: (ctx) => { for (const p of parts) p.draw(ctx); } },
    hides: (o) => segmentHitsBox([cam.C[0], cam.C[2]], [o.x, o.z], [mid[0], mid[2]], [sx, sz], 0.95, 2.25),
  };
}

// Does the ground-plane segment p..q cross a rectangle centred at c, with
// its long axis along `ax` (half length hl) and half width hw?
function segmentHitsBox(p, q, c, ax, hw, hl) {
  const local = (v) => { const dx = v[0] - c[0], dz = v[1] - c[1]; return [dx * ax[1] - dz * ax[0], dx * ax[0] + dz * ax[1]]; };
  const a = local(p), b = local(q);
  let t0 = 0, t1 = 1;
  for (const [i, h] of [[0, hw], [1, hl]]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > h) return false; continue; }
    let u = (-h - a[i]) / d, v = (h - a[i]) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}
