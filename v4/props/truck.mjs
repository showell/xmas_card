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
//   spots(park, heading?, beside?) -> { name: [x, z] }  where he stands around it, parked
//   CLEAR                               how far outside its footprint a body stays
//   onTheGround(truck) -> [{ box }]     its body and wheels on the ground, as drawn
//   halfWidthAt(forward, span?) -> metres   how far it reaches to either side there (within span of it)
//   wheelAt(forward, span?) -> boolean       a wheel there
//   UNDERSIDE                            its body's underside's height (below it, only its wheels)
//   EDGES                               the walks between those spots
//   footprint(truck) -> { c, ax, hl, hw }  the rectangle it covers on the ground
//   middle(truck) -> [x, y, z]          its middle
//   figure(cam, truck, load) -> { fig, hides(o), overlaps(o) }  drawn, with what lies
//                                       in its bed; whether it stands between the
//                                       camera and a body, whether they overlap on the pane
//
// It moves as a bicycle: its yaw is its speed times its steering curvature,
// which its turning circle limits. The driver chooses { speed, curvature }
// (how he steers in: truck_turn.mjs).

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { clamp, approach } from "../world/numbers.mjs";
import { segmentHitsBox } from "../world/segments.mjs";
import { truckArt, HALF_WIDTH, PARTS, WHEELS, WHEEL, WHEEL_AHEAD } from "./truck_art.mjs";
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

// Its shape on the ground, as it is drawn (truck_art.mjs): its body, bumper
// to tailgate, as wide as its bed, and each wheel, out a tyre's width
// beyond it; each { box } for world/ways.mjs (`clear` the walker's own).
export function onTheGround(t) {
  const [sx, sz] = [Math.sin(t.heading), Math.cos(t.heading)], mid = [t.x - sx * WHEEL_AHEAD, t.z - sz * WHEEL_AHEAD];
  const at = (r, f) => [mid[0] + r * sz + f * sx, mid[1] - r * sx + f * sz];
  const bodyHalf = Math.max(...PARTS.map(({ b }) => Math.max(-b.x0, b.x1)));
  return [
    { box: { c: [t.x - sx * 1.0, t.z - sz * 1.0], ax: [sx, sz], hl: (SIZE.wheelToBumper + SIZE.wheelToTailgate) / 2, hw: bodyHalf } },
    ...WHEELS.map(([r, f]) => ({ box: { c: at(r, f), ax: [sx, sz], hl: WHEEL.r, hw: WHEEL.width / 2 } })),
  ];
}
// How far it reaches to either side of its middle line, anywhere within
// `span` metres of `forward` metres ahead of its middle (truck_art.mjs
// frame): its bed, or a wheel there.
export function halfWidthAt(forward, span = 0) {
  const bodyHalf = Math.max(...PARTS.map(({ b }) => Math.max(-b.x0, b.x1)));
  return wheelAt(forward, span) ? HALF_WIDTH : bodyHalf;
}
// Is a wheel within `span` metres of `forward` (truck_art.mjs frame)?
export const wheelAt = (forward, span = 0) => WHEELS.some(([, f]) => Math.abs(forward - f) < WHEEL.r + span);
// How high its body's underside is off the ground, metres: below it, only its wheels.
export const UNDERSIDE = Math.min(...PARTS.map(({ b }) => b.y0));
// Its footprint on the ground: a rectangle from its front bumper to its
// tailgate, centred a metre behind the wheel, as wide as it is drawn
// (truck_art.mjs HALF_WIDTH, its wheels' outer faces).
export function footprint(t) {
  const ax = [Math.sin(t.heading), Math.cos(t.heading)];
  return { c: [t.x - ax[0] * 1.0, t.z - ax[1] * 1.0], ax, hl: (SIZE.wheelToBumper + SIZE.wheelToTailgate) / 2, hw: HALF_WIDTH };
}

// The truck's middle, a metre behind its wheel, at bed height.
export const middle = (t) => [t.x - Math.sin(t.heading) * 1.0, 0.9, t.z - Math.cos(t.heading) * 1.0];

// The truck as one figure: its parts, and `load` (what lies in its bed),
// sorted among themselves. Returns the figure and, for a body standing at
// { x, z } (a column BODY_HALF wide, BODY_TALL high), whether the truck
// stands between the camera and it (`hides`: the line on the ground from
// the camera to its middle or either side crosses the footprint), and
// whether they overlap on the pane (`overlaps`). A body the truck doesn't
// hide but overlaps is in front of every part of it it overlaps: on the
// ground, nothing of the truck lies between.
const BODY_HALF = 0.25, BODY_TALL = 2.2, TRUCK_TALL = 2.0;
export function figure(cam, t, load) {
  const mid = middle(t), parts = [], fp = footprint(t);
  truckArt(parts, cam, [t.x, t.z], t.heading);
  load(parts);
  parts.sort((p, q) => q.d - p.d);
  const d = cam.depth(mid), C = [cam.C[0], cam.C[2]];
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [fp.c[0] + fp.ax[0] * fp.hl * a + fp.ax[1] * fp.hw * b, fp.c[1] + fp.ax[1] * fp.hl * a - fp.ax[0] * fp.hw * b]);
  const mine = onPane(cam, corners.flatMap(([x, z]) => [[x, 0, z], [x, TRUCK_TALL, z]]));
  const sides = (o) => { const dx = o.x - C[0], dz = o.z - C[1], n = Math.hypot(dx, dz) || 1, s = [dz / n * BODY_HALF, -dx / n * BODY_HALF]; return [[o.x, o.z], [o.x + s[0], o.z + s[1]], [o.x - s[0], o.z - s[1]]]; };
  return {
    fig: { d, name: "truck", draw: (ctx) => { for (const p of parts) p.draw(ctx); } },
    hides: (o) => sides(o).some((p) => segmentHitsBox(C, p, fp.c, fp.ax, fp.hw, fp.hl)),
    overlaps: (o) => { const b = onPane(cam, sides(o).flatMap(([x, z]) => [[x, 0, z], [x, BODY_TALL, z]])); return !!b && !!mine && b.x0 < mine.x1 && mine.x0 < b.x1 && b.y0 < mine.y1 && mine.y0 < b.y1; },
  };
}
// The box on the pane round the points in front of the camera (null if none is).
function onPane(cam, pts) {
  const q = pts.map((p) => cam.project(p)).filter(Boolean);
  if (!q.length) return null;
  return { x0: Math.min(...q.map((v) => v.x)), x1: Math.max(...q.map((v) => v.x)), y0: Math.min(...q.map((v) => v.y)), y1: Math.max(...q.map((v) => v.y)) };
}
