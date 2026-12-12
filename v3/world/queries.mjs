// The director's queries for the dog's good deed (characters.md, the dog 5):
// which ornament he fetches, and where he lies down. Neither is authored:
// each is a pure function of where the strike left the ornaments, with a
// named, deterministic rule for ties, so the same story always gives the
// same answer.
//
//   furthestResting(candidates, from) -> the candidate resting furthest from
//       a point: [{ machine, point }] in the group's order; a tie (within
//       TIE_METRES) goes to the first in that order.
//   lyingSpot({ near, room, solids, ornaments }) -> the nearest clear spot
//       to `near`, or null: rings outward from it, LYING_SEARCH_STEP_METRES
//       apart, each ring tried at LYING_BEARINGS bearings, starting with the
//       bearing toward the room's centre (he lies on the room's side of the
//       tree, not against a wall) and going clockwise.
//   lyingSpotFails(spot, { room, solids, ornaments }) -> why a spot isn't
//       clear, or null: the dog's footprint (a circle DOG_LYING_METRES across)
//       is clear (physics.mjs footprintFails: inside his room, on no solid,
//       on no ornament, each a circle as wide as the ornament).

import { distance } from "./geometry.mjs";
import { footprintFails } from "./physics.mjs";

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

export function lyingSpotFails(spot, { room, solids, ornaments }) {
  return footprintFails(spot, DOG_LYING_METRES / 2, { room, solids, props: ornaments.map((o) => ({ name: o.machine, point: o.point, radius: o.radius })) });
}

export function lyingSpot({ near, room, solids, ornaments }) {
  const centre = [(room.x0 + room.x1) / 2, (room.z0 + room.z1) / 2];
  const toCentre = distance(near, centre) > 0 ? Math.atan2(centre[0] - near[0], centre[1] - near[1]) : 0;
  const rings = Math.round(LYING_SEARCH_MAX_METRES / LYING_SEARCH_STEP_METRES);
  for (let i = 0; i <= rings; i++) {
    const radius = i * LYING_SEARCH_STEP_METRES;
    for (let k = 0; k < (i === 0 ? 1 : LYING_BEARINGS); k++) {
      const bearing = toCentre + (2 * Math.PI * k) / LYING_BEARINGS;
      const spot = [near[0] + radius * Math.sin(bearing), near[1] + radius * Math.cos(bearing)];
      if (lyingSpotFails(spot, { room, solids, ornaments }) === null) return spot;
    }
  }
  return null;
}
