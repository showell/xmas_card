// The lot: the house (house/house.mjs, composed of its rooms) and what lies
// outside it (outside/exterior.mjs, composed of the front fixtures), placed
// together, with where the truck parks and where the actors stand. Each
// part owns its own sizes; this places the parts. To try a size, change it
// in the module of the thing that has it.
//
// Metres; x east, z north, y up. The street runs east-west along z = 0;
// the lot is north of it.

import * as house from "../house/house.mjs";
import * as exterior from "../outside/exterior.mjs";
import * as truck from "../props/truck.mjs";
import { tailgate } from "../props/tree.mjs";

// Where the house stands on the lot, and where the truck parks: nose
// north on the driveway, a metre short of the garage door.
export const LOT = { garageX: 2.6, front: 16, parkShortOfGarage: 1.0 };

export function plan() {
  const h = house.place(LOT.garageX, LOT.front);
  const x = exterior.place(h);
  const F = h.F, g = h.garage.box;
  const park = [(g.x0 + g.x1) / 2, F - LOT.parkShortOfGarage - truck.SIZE.wheelToBumper];

  // He sets the tree down halfway from the tailgate to the doorstep, and a
  // metre east, on the lawn.
  const from = tailgate(park), to = h.spots.doorstep, k = 0.5;
  const halfway = [from[0] + (to[0] - from[0]) * k + 1.0, from[1] + (to[1] - from[1]) * k];
  // While the husband gets the tree out and carries it, the dog sits off to
  // his right, two metres in front of the house, watching him: the middle
  // of the frame (tests/arrival.test.mjs), beyond where the tree is carried.
  const watching = [from[0] + 3.3, F - 2.0];
  const spots = { ...truck.spots(park), tailgate: from, halfway, "watching the tailgate": watching, ...h.spots };

  // Rooms, for "where is this": outside first, then inside.
  const [hw, he] = x.hedges;
  const rooms = {
    street: { x0: -40, x1: 60, z0: -4, z1: x.kerb },
    driveway: { x0: hw.x1, x1: g.x1, z0: x.kerb, z1: F },
    lawn: { x0: g.x1, x1: he.x0, z0: x.kerb, z1: F },
    ...h.rooms,
  };
  return { ...h, house: h.box, exterior: x, park, spots, edges: [...truck.EDGES, ...h.edges], rooms };
}

export const PLAN = plan();
