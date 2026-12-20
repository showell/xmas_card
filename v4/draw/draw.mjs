// Draws one stored frame through one camera. It reads plain numbers from
// the frame (where each body is, its heading, its pose) and nothing else:
// no story, no timing. Each thing draws itself into a list of primitives
// { d, draw(ctx) }, d its distance from the camera in metres: the exterior
// (outside/exterior.mjs), the house (house/house.mjs, which also draws the
// cat on his sill and whoever stands just inside the doorway), the truck and
// the tree (props/), and the actors outdoors (figures.mjs). This module
// paints the ground patches first (d = Infinity, in the order pushed), then
// everything else far to near, then the falling snow on top.
//
//   drawFrame(f, camera, ctx, W, H, opts?)   f a stored frame; camera a lens
//                                     { position, aim, fovDegrees }
//                                     (crew/tripod.mjs lens, projected by
//                                     crew/projection.mjs); ctx a 2-D canvas
//                                     context W by H pixels
//   opts.group: the husband, truck and tree drawn as one group in the cover
//   order (draw/group.mjs; a frame with only those outdoors)
//   paintOrder(f, camera, W, H, opts?) -> [{ d, draw(ctx), name? }]  what drawFrame
//                                     paints between the sky and the snow, in order

import { project } from "../crew/projection.mjs";
import { PLAN } from "../world/plan.mjs";
import { isOutdoors } from "../world/places.mjs";
import * as exterior from "../outside/exterior.mjs";
import * as house from "../house/house.mjs";
import * as truck from "../props/truck.mjs";
import * as tree from "../props/tree.mjs";
import { figure } from "./figures.mjs";
import { groupFigure } from "./group.mjs";
import { clearance } from "../world/ways.mjs";

// Snowflakes over the whole pane, drifting down with the frame's time `t`
// (seconds); drawn on the screen, not placed in the world.
function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

// The figures of whoever stands just inside the front doorway (indoors,
// within the hall's width, less than 4 m behind the door), for the house to
// draw through the open door. The cat is drawn by the house on his own.
function insideDoorway(cam, f) {
  const hall = PLAN.hall, z = PLAN.door.z;
  return Object.entries(f.actors).filter(([n, o]) => n !== "cat" && !o.riding && !isOutdoors([o.x, o.z]) && o.x > hall.x0 && o.x < hall.x1 && o.z < z + 4)
    .map(([n, o]) => figure(cam, n, o, f.t));
}

export function drawFrame(f, camera, ctx, W, H, opts = {}) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const p of paintOrder(f, camera, W, H, opts)) p.draw(ctx);
  snow(ctx, W, H, f.t);
}

// Everything in the frame but the sky and the snow, in the order it is
// painted: the ground patches, then far to near. The truck and the actors
// outdoors carry their `name`.
// Is all of the tree within the truck's footprint (both its ends)?
function withinTruck(tr, t) {
  const box = truck.footprint(t), { base, tip } = tree.ends(tr);
  return [base, tip].every((p) => clearance([p[0], p[2]], { box, clear: 0 }) < 0);
}

export function paintOrder(f, camera, W, H, opts = {}) {
  const cam = project(camera, W, H), t = f.t;
  const prims = [];
  exterior.draw(prims, cam, PLAN.exterior);
  house.draw(prims, cam, PLAN, { doorAngle: f.door.angle, inside: insideDoorway(cam, f), throughWindow: (c) => { if (f.actors.cat) figure(cam, "cat", f.actors.cat, t).draw(c); } });
  // `group`: the husband, his truck and the tree as one group in the cover order (draw/group.mjs;
  // nothing draws with it yet: depth order step 3, docs/depth-order.md).
  if (opts.group) {
    prims.push(groupFigure(cam, f));
    const grounds = prims.filter((p) => p.d === Infinity), rest = prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d);
    return [...grounds, ...rest];
  }
  // The truck as one figure, with the tree inside it while it lies in the
  // bed. An actor the truck hides from the camera (tk.hides) is pushed
  // further than the truck, so it is painted first and the truck covers it;
  // one it doesn't hide but overlaps on the pane is in front of it, so is
  // painted just after it, whatever their middles' distances.
  // Out of the bed, held, it is painted among its carrier's parts. (Its butt
  // on the bed and the rest out over the tailgate, it is painted on its own:
  // what sticks out may be nearer than whoever stands behind the truck.)
  const inBed = !!f.tree?.inBed && withinTruck(f.tree, f.truck), holder = f.tree?.inBed ? null : f.tree?.held;
  const tk = truck.figure(cam, f.truck, (parts) => { if (inBed) tree.draw(parts, cam, f.tree, truck.middle(f.truck)); });
  if (f.tree && !inBed && !holder) { const from = prims.length; tree.draw(prims, cam, f.tree); for (const p of prims.slice(from)) p.name = "tree"; }
  prims.push(tk.fig);
  for (const [n, o] of Object.entries(f.actors)) {
    if (n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
    const fig = figure(cam, n, o, t, n === holder ? (parts) => tree.draw(parts, cam, f.tree) : undefined);
    if (tk.hides(o)) fig.d = Math.max(fig.d, tk.fig.d + 0.5);
    else if (tk.overlaps(o)) fig.d = Math.min(fig.d, tk.fig.d - 0.01);
    prims.push(fig);
  }
  const grounds = prims.filter((p) => p.d === Infinity), rest = prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d);
  return [...grounds, ...rest];
}
