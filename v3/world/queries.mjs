// The director's queries for the dog's good deed (characters.md, the dog 5):
// which ornament he fetches, and where he lies down. Neither is authored:
// each is a pure function of where the strike left the ornaments, with a
// named, deterministic rule for ties, so the same story always gives the
// same answer.
//
//   furthestResting(candidates, from) -> the candidate resting furthest from
//       a point: [{ machine, point }] in the group's order; a tie (within
//       TIE_METRES) goes to the first in that order.
//   lyingSpot({ near, room, fixtures, ornaments }) -> the nearest clear spot
//       to `near`, or null: rings outward from it, LYING_SEARCH_STEP_METRES
//       apart, each ring tried at LYING_BEARINGS bearings, starting with the
//       bearing toward the room's centre (he lies on the room's side of the
//       tree, not against a wall) and going clockwise.
//   lyingSpotFails(spot, { room, fixtures, ornaments }) -> why a spot isn't
//       clear, or null: the dog's footprint (a circle DOG_LYING_METRES across)
//       stays inside his room, off every fixture, and overlaps no ornament
//       (each a circle as wide as the ornament).

import { distance } from "./geometry.mjs";

export const TIE_METRES = 1e-9;
// The dog lying curled up: his footprint, a circle this many metres across.
export const DOG_LYING_METRES = 0.7;
export const LYING_SEARCH_STEP_METRES = 0.05;
export const LYING_SEARCH_MAX_METRES = 2;
export const LYING_BEARINGS = 16;

export function furthestResting(candidates, from) {
  let best = null;
  for (const c of candidates) {
    const d = distance(c.point, from);
    if (best === null || d > best.d + TIE_METRES) best = { ...c, d };
  }
  return best === null ? null : { machine: best.machine, point: best.point };
}

// The overlap of a circle and a box, by the box's nearest point.
function circleMeetsBox([x, z], r, b) {
  const nx = Math.max(b.x0, Math.min(b.x1, x)), nz = Math.max(b.z0, Math.min(b.z1, z));
  return Math.hypot(x - nx, z - nz) < r;
}

export function lyingSpotFails(spot, { room, fixtures, ornaments }) {
  const r = DOG_LYING_METRES / 2;
  const [x, z] = spot;
  if (x - r < room.x0 || x + r > room.x1 || z - r < room.z0 || z + r > room.z1) return `his footprint at [${x.toFixed(2)}, ${z.toFixed(2)}] runs out of his room`;
  for (const f of fixtures) if (circleMeetsBox(spot, r, f.box)) return `his footprint at [${x.toFixed(2)}, ${z.toFixed(2)}] lies on the ${f.name}`;
  for (const o of ornaments) {
    const d = distance(spot, o.point);
    if (d < r + o.radius) return `his footprint at [${x.toFixed(2)}, ${z.toFixed(2)}] lies on ${o.machine}, ${d.toFixed(2)} m away; he never lies on an ornament`;
  }
  return null;
}

export function lyingSpot({ near, room, fixtures, ornaments }) {
  const centre = [(room.x0 + room.x1) / 2, (room.z0 + room.z1) / 2];
  const toCentre = distance(near, centre) > 0 ? Math.atan2(centre[0] - near[0], centre[1] - near[1]) : 0;
  const rings = Math.round(LYING_SEARCH_MAX_METRES / LYING_SEARCH_STEP_METRES);
  for (let i = 0; i <= rings; i++) {
    const radius = i * LYING_SEARCH_STEP_METRES;
    for (let k = 0; k < (i === 0 ? 1 : LYING_BEARINGS); k++) {
      const bearing = toCentre + (2 * Math.PI * k) / LYING_BEARINGS;
      const spot = [near[0] + radius * Math.sin(bearing), near[1] + radius * Math.cos(bearing)];
      if (lyingSpotFails(spot, { room, fixtures, ornaments }) === null) return spot;
    }
  }
  return null;
}
