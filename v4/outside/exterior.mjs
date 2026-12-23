// Outside the house: the front fixtures (the yard's snow, the road, the
// sidewalks, the driveway, the walk up to the door), the hedges on his
// property lines, the neighbours' houses and the firs behind. Each is its
// own module; this composite places them around the house and draws them
// in order, the ground first. Metres; x east, z north; the street's centre
// line is z = 0.
//
//   SIZE                         the gaps from the house to the hedges
//   place(house) -> { kerb, lotMid, hedges, driveway, walkway, neighbours, firs }
//   draw(prims, cam, exterior, { firs = true })   everything outside the house (indoors
//                                without the firs: through the back window the yard is
//                                in shadow, its snow falling, draw/snow.mjs backyardThrough)

import * as yard from "./yard.mjs";
import * as road from "./road.mjs";
import * as sidewalk from "./sidewalk.mjs";
import * as driveway from "./driveway.mjs";
import * as walkway from "./walkway.mjs";
import * as hedges from "./hedges.mjs";
import * as neighbours from "./neighbours.mjs";
import * as firs from "./firs.mjs";

// How the lot lies around the house: the gaps from the house to the hedges.
export const SIZE = { westOfGarage: 1.6, eastOfHouse: 2.6 };

// `house` is the placed house (house/house.mjs).
export function place(house) {
  const kerb = sidewalk.KERB, F = house.F;
  const hs = hedges.place(house.garage.box.x0 - SIZE.westOfGarage, house.box.x1 + SIZE.eastOfHouse, kerb, F);
  // The middle of the lot, hedge to hedge; the house across the street that
  // the camera stands in front of is centred 1.5 m west of it.
  const lotMid = (hs[0].x0 + hs[1].x1) / 2;
  return {
    kerb, lotMid, hedges: hs,
    driveway: driveway.place(house.garage.box, kerb),
    walkway: walkway.place(house.door, kerb),
    neighbours: neighbours.place(hs[0], hs[1], lotMid - 1.5),
    firs: firs.place(house.box),
  };
}

export function draw(prims, cam, x, { firs: withFirs = true } = {}) {
  yard.draw(prims, cam);
  road.draw(prims, cam);
  sidewalk.draw(prims, cam);
  driveway.draw(prims, cam, x.driveway);
  walkway.draw(prims, cam, x.walkway);
  neighbours.draw(prims, cam, x.neighbours);
  hedges.draw(prims, cam, x.hedges);
  if (withFirs) firs.draw(prims, cam, x.firs);
}
