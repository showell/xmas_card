// Draws one stored frame through one camera. It reads plain numbers from
// the frame (where each body is, its heading, its pose) and nothing else:
// no story, no timing. The background draws itself into a list of
// primitives { d, draw(ctx) }, d its distance from the camera in metres: the
// exterior (outside/exterior.mjs) and the house (house/house.mjs, which also
// draws the cat on his sill and whoever stands just inside the doorway).
// What is outdoors comes in groups, in the cover order (groups.mjs: the
// husband, his truck and the tree; the dog; the wife). This module paints
// the ground patches first (d = Infinity, in the order pushed), then the
// rest far to near, the groups taking their places in that order among
// themselves by the cover order, then the falling snow on top (snow.mjs).
//
//   drawFrame(f, camera, ctx, W, H)   f a stored frame; camera a lens
//                                     { position, aim, fovDegrees }
//                                     (crew/tripod.mjs lens, projected by
//                                     crew/projection.mjs); ctx a 2-D canvas
//                                     context W by H pixels
//   paintOrder(f, camera, W, H) -> [{ d, draw(ctx), name? }]  what drawFrame
//                                     paints between the sky and the snow, in order

import { project } from "../crew/projection.mjs";
import { PLAN } from "../world/plan.mjs";
import { isOutdoors } from "../world/places.mjs";
import * as exterior from "../outside/exterior.mjs";
import * as house from "../house/house.mjs";
import { figure } from "./figures.mjs";
import { outdoorGroups } from "./groups.mjs";
import { snow } from "./snow.mjs";

// The figures of whoever stands just inside the front doorway (indoors,
// within the hall's width, less than 4 m behind the door), for the house to
// draw through the open door. The cat is drawn by the house on his own.
function insideDoorway(cam, f) {
  const hall = PLAN.hall, z = PLAN.door.z;
  return Object.entries(f.actors).filter(([n, o]) => n !== "cat" && !o.riding && !isOutdoors([o.x, o.z]) && o.x > hall.x0 && o.x < hall.x1 && o.z < z + 4)
    .map(([n, o]) => figure(cam, n, o, f.t));
}

export function drawFrame(f, camera, ctx, W, H) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const p of paintOrder(f, camera, W, H)) p.draw(ctx);
  snow(ctx, W, H, f.t);
}

export function paintOrder(f, camera, W, H) {
  const cam = project(camera, W, H), t = f.t;
  const prims = [];
  exterior.draw(prims, cam, PLAN.exterior);
  house.draw(prims, cam, PLAN, { doorAngle: f.door.angle, inside: insideDoorway(cam, f), throughWindow: (c) => { if (f.actors.cat) figure(cam, "cat", f.actors.cat, t).draw(c); } });
  const groups = outdoorGroups(cam, f);
  const grounds = prims.filter((p) => p.d === Infinity), rest = [...prims.filter((p) => p.d !== Infinity), ...groups].sort((p, q) => q.d - p.d);
  // The groups' places in the far-to-near order, filled in their cover order.
  const slots = rest.map((p, i) => (groups.includes(p) ? i : -1)).filter((i) => i >= 0);
  slots.forEach((i, k) => { rest[i] = groups[k]; });
  return [...grounds, ...rest];
}
