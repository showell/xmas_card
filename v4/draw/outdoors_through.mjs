// Indoors, what is outdoors: the ground, the lot and the street, the
// parked truck among them (far to near), and the falling snow. The
// camera is in a room, so all of it lies beyond the house's walls and
// shows only through the doorway and the windows, where no slab covers it:
// it is painted first (draw/indoors.mjs).
//
//   outdoorsThrough(f, cam) -> [{ d?, name?, draw(ctx) }]   in order, cam projected

import { PLAN } from "../world/plan.mjs";
import * as exterior from "../outside/exterior.mjs";
import { truckArt } from "../props/truck_art.mjs";
import { sizeOf } from "../props/truck_size.mjs";
import { snowThrough } from "./snow.mjs";

export function outdoorsThrough(f, cam) {
  const prims = [];
  exterior.draw(prims, cam, PLAN.exterior);
  if (f.truck) truckArt(prims, cam, [f.truck.x, f.truck.z], f.truck.heading, sizeOf(f.truck));
  return [...prims.filter((p) => p.d === Infinity), ...prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d), { name: "snow", draw: (ctx) => snowThrough(ctx, cam, PLAN, f.t) }];
}
