// Indoors, the rooms' floors and ceilings, and what lies flat on a floor
// (the rug, the dog's bed): seen from inside, none of them ever covers
// anything, so they are painted before every object (draw/indoors.mjs).
//
//   roomSurfaces(cam) -> [{ name, draw(ctx) }]   cam projected

import { PLAN } from "../world/plan.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { SIZE as HOUSE } from "../house/house.mjs";
import { screenPoly, fillPoly } from "./polygons.mjs";

const FLOORS = { hall: "#b0855a", "living room": "#a87a4e", kitchen: "#c9c2b4", bedroom: "#a87a4e", bathroom: "#d8dde2" };
const CEILING = "#f6efe0";

export function roomSurfaces(cam) {
  const out = [];
  for (const [name, r] of Object.entries(PLAN.rooms)) {
    if (!FLOORS[name]) continue;
    out.push({ name: `${name} floor`, draw: (ctx) => { const sp = screenPoly(cam, [[r.x0, 0, r.z0], [r.x1, 0, r.z0], [r.x1, 0, r.z1], [r.x0, 0, r.z1]]); if (sp) fillPoly(ctx, sp, FLOORS[name]); } });
    out.push({ name: `${name} ceiling`, draw: (ctx) => { const y = HOUSE.ceiling, sp = screenPoly(cam, [[r.x0, y, r.z0], [r.x1, y, r.z0], [r.x1, y, r.z1], [r.x0, y, r.z1]]); if (sp) fillPoly(ctx, sp, CEILING); } });
  }
  for (const p of PLAN.furniture) if (KINDS[p.kind].floor) out.push({ name: p.name, draw: (ctx) => KINDS[p.kind].floor(ctx, cam, p) });
  return out;
}
