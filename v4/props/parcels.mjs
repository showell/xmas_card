// Parcels: small boxes, for a study of his reach (scenes/studies/reach.mjs).
// Each rests on what is under it (the truck's bed floor, or the ground),
// rides in his strong hand while he holds it, and falls when he lets go.
// Metres; a parcel's x, y, z is its middle.
//
//   parcel: { x, y, z, size, heading, held, vy, resting, color }
//   inBed(truck, [right, forward], size, color) -> parcel   one lying in the bed, placed in the
//                                     truck's own frame (from its middle, truck_art.mjs)
//   stepParcels(world)                frame step 1: a falling parcel falls, and comes to rest
//   applyParcel(world, who, d)         a decision's `parcel`: { take: i } or { drop: true }
//   carryParcels(world, handOf)        frame step 6: a held parcel hangs from its holder's hand
//                                     (handOf(name) -> [x, y, z])
//   draw(prims, cam, parcels)          each a box

import { DT } from "../world/clock.mjs";
import { face } from "../draw/polygons.mjs";
import { shade } from "../draw/colour.mjs";
import { SIZE } from "./truck_size.mjs";
import { WHEEL_AHEAD } from "./truck_art.mjs";

const G = 9.8;

export function inBed(truck, [right, forward], size, color) {
  const c = Math.cos(truck.heading), s = Math.sin(truck.heading), mx = truck.x - s * WHEEL_AHEAD, mz = truck.z - c * WHEEL_AHEAD;
  return { x: mx + right * c + forward * s, y: SIZE.bedFloor + size / 2, z: mz - right * s + forward * c, size, heading: truck.heading, held: null, vy: 0, resting: true, color };
}

// What a point rests on: the bed's floor if it is over the bed, else the ground.
function supportAt(truck, x, z) {
  const c = Math.cos(truck.heading), s = Math.sin(truck.heading), mx = truck.x - s * WHEEL_AHEAD, mz = truck.z - c * WHEEL_AHEAD;
  const dx = x - mx, dz = z - mz, right = dx * c - dz * s, forward = dx * s + dz * c;
  return Math.abs(right) < SIZE.bedHalfWidth && forward > -2.2 && forward < 0 ? SIZE.bedFloor : 0;
}

export function stepParcels(world) {
  for (const p of world.parcels ?? []) {
    if (p.held || p.resting) continue;
    p.vy -= G * DT; p.y += p.vy * DT;
    const floor = supportAt(world.truck, p.x, p.z) + p.size / 2;
    if (p.y <= floor) { p.y = floor; p.vy = 0; p.resting = true; }
  }
}

export function applyParcel(world, who, d) {
  if (!d.parcel) return;
  const ps = world.parcels;
  if (d.parcel.take !== undefined) Object.assign(ps[d.parcel.take], { held: who, resting: false, vy: 0 });
  if (d.parcel.drop) for (const p of ps) if (p.held === who) Object.assign(p, { held: null, vy: 0 });
}

export function carryParcels(world, handOf) {
  for (const p of world.parcels ?? []) {
    if (!p.held) continue;
    const h = handOf(p.held);
    Object.assign(p, { x: h[0], y: h[1] - p.size / 2, z: h[2] });
  }
}

export function draw(prims, cam, parcels) {
  for (const p of parcels ?? []) {
    const h = p.size / 2, c = Math.cos(p.heading), s = Math.sin(p.heading);
    const P = (a, b, e) => [p.x + a * c + e * s, p.y + b, p.z - a * s + e * c], n = (a, b, e) => [a * c + e * s, b, -a * s + e * c];
    const quads = [
      [[[-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h]], n(0, 0, -1)], [[[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]], n(0, 0, 1)],
      [[[-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]], n(-1, 0, 0)], [[[h, -h, -h], [h, -h, h], [h, h, h], [h, h, -h]], n(1, 0, 0)],
      [[[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]], n(0, 1, 0)],
    ];
    quads.forEach(([q, nrm], i) => face(prims, cam, q.map((v) => P(...v)), nrm, i < 4 && i % 2 ? shade(p.color) : p.color, "rgba(0,0,0,0.3)"));
  }
}
