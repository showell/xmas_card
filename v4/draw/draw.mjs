// Drawing one stored frame through one camera. It reads plain numbers
// (where each body is, its heading, its pose) and nothing else: no story,
// no timing. Each thing draws itself (outside/exterior.mjs, house/house.mjs,
// props/truck.mjs, props/tree.mjs); the figures are v1's art
// (figures.mjs). This sorts it all far to near and paints it.

import { project } from "../../v3/crew/projection.mjs";
import { PLAN } from "../world/plan.mjs";
import { isOutdoors } from "../world/places.mjs";
import * as exterior from "../outside/exterior.mjs";
import * as house from "../house/house.mjs";
import * as truck from "../props/truck.mjs";
import * as tree from "../props/tree.mjs";
import { figure } from "./figures.mjs";
import { catFigure } from "./cat/figure.mjs";

function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

// Whoever stands just inside the front doorway, seen through it.
function insideDoorway(cam, f) {
  const hall = PLAN.hall, z = PLAN.door.z;
  return Object.entries(f.actors).filter(([n, o]) => n !== "cat" && !o.riding && !isOutdoors([o.x, o.z]) && o.x > hall.x0 && o.x < hall.x1 && o.z < z + 4)
    .map(([n, o]) => figure(cam, n, o, f.t));
}

// One frame through one camera, W by H.
export function drawFrame(f, camera, ctx, W, H) {
  const cam = project(camera, W, H), t = f.t;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const prims = [];
  exterior.draw(prims, cam, PLAN.exterior);
  house.draw(prims, cam, PLAN, { doorAngle: f.door.angle, inside: insideDoorway(cam, f), cat: (c) => catFigure(cam, f.actors.cat, t).draw(c) });
  // The truck as one figure, with the tree while it lies in the bed; a
  // figure the truck stands between the camera and is drawn before it.
  const inBed = f.tree.inBed;
  const tk = truck.figure(cam, f.truck, (parts) => { if (inBed) tree.draw(parts, cam, f.tree, truck.middle(f.truck)); });
  if (!inBed) tree.draw(prims, cam, f.tree);
  prims.push(tk.fig);
  for (const [n, o] of Object.entries(f.actors)) {
    if (n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
    const fig = figure(cam, n, o, t);
    if (tk.hides(o)) fig.d = Math.max(fig.d, tk.fig.d + 0.5);
    prims.push(fig);
  }
  const grounds = prims.filter((p) => p.d === Infinity), rest = prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d);
  for (const p of grounds) p.draw(ctx);
  for (const p of rest) p.draw(ctx);
  snow(ctx, W, H, t);
}
