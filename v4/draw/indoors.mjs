// Draws one stored frame through a camera standing indoors. The camera is
// in a room, so everything outdoors lies beyond the front wall: it is
// painted first, as draw.mjs paints it (the ground, then far to near, the
// parked truck among it), and shows only through the doorway and the
// windows, where no slab covers it. Then the rooms' floors, with what lies
// flat on them (the rug, the dog's bed), and their ceilings: from inside,
// neither ever covers anything. Then every object in the cover order
// (docs/depth-order.md), by geometry: the house's slabs and the front
// door's panel (house/slabs.mjs), the furniture (house/furnishings.mjs,
// furniture/), each part of the husband (his_parts.mjs), the tree, the
// bag, the wife, the dog and the cat. A frame that can't be ordered stops, naming
// the pieces.
//
//   drawIndoors(f, camera, ctx, W, H)   as draw.mjs drawFrame
//   paintOrderIndoors(f, camera, W, H) -> [{ d?, name?, draw(ctx) }]   what it paints, in order

import { project } from "../crew/projection.mjs";
import { PLAN } from "../world/plan.mjs";
import * as exterior from "../outside/exterior.mjs";
import { truckArt } from "../props/truck_art.mjs";
import { sizeOf } from "../props/truck_size.mjs";
import { draw as drawTree } from "../props/tree.mjs";
import { slabs, doorPanel } from "../house/slabs.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { SIZE as HOUSE } from "../house/house.mjs";
import { shadeBottom } from "../house/windows.mjs";
import { block, paintBlock } from "./block.mjs";
import { blocks as bagBlocks, paint as paintBag } from "../props/bag.mjs";
import { screenPoly, fillPoly } from "./polygons.mjs";
import { coverOrder } from "./cover_order.mjs";
import { figure } from "./figures.mjs";
import { hisParts } from "./his_parts.mjs";
import { treeHull, dogHull, catHull, robotHull } from "./hulls.mjs";
import { robotPose } from "./figures.mjs";
import { snowThrough } from "./snow.mjs";

const INSIDE_WALL = "#efe0c0", DOOR = "#6e3524", SHADE = "#f3dca0";
const FLOORS = { hall: "#b0855a", "living room": "#a87a4e", kitchen: "#c9c2b4", bedroom: "#a87a4e", bathroom: "#d8dde2" };
const CEILING = "#f6efe0";

// The house's slabs never move: made once.
const SLABS = slabs(PLAN);
// The living room's shade, hanging just inside its window.
const shadeBlock = (w) => block("shade", { c: [(w.x0 + w.x1) / 2, (w.y1 + shadeBottom(w)) / 2, PLAN.F + 0.08], u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [(w.x1 - w.x0) / 2, (w.y1 - shadeBottom(w)) / 2, 0.005] });

export function drawIndoors(f, camera, ctx, W, H) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const p of paintOrderIndoors(f, camera, W, H)) p.draw(ctx);
}

export function paintOrderIndoors(f, camera, W, H) {
  const cam = project(camera, W, H), t = f.t, out = [];
  // Outdoors, beyond the front wall.
  const prims = [];
  exterior.draw(prims, cam, PLAN.exterior);
  if (f.truck) truckArt(prims, cam, [f.truck.x, f.truck.z], f.truck.heading, sizeOf(f.truck));
  out.push(...prims.filter((p) => p.d === Infinity), ...prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d));
  out.push({ name: "snow", draw: (ctx) => snowThrough(ctx, cam, PLAN, t) });
  // The floors, what lies flat on them, and the ceilings.
  for (const [name, r] of Object.entries(PLAN.rooms)) {
    if (!FLOORS[name]) continue;
    out.push({ name: `${name} floor`, draw: (ctx) => { const sp = screenPoly(cam, [[r.x0, 0, r.z0], [r.x1, 0, r.z0], [r.x1, 0, r.z1], [r.x0, 0, r.z1]]); if (sp) fillPoly(ctx, sp, FLOORS[name]); } });
    out.push({ name: `${name} ceiling`, draw: (ctx) => { const y = HOUSE.ceiling, sp = screenPoly(cam, [[r.x0, y, r.z0], [r.x1, y, r.z0], [r.x1, y, r.z1], [r.x0, y, r.z1]]); if (sp) fillPoly(ctx, sp, CEILING); } });
  }
  for (const p of PLAN.furniture) if (KINDS[p.kind].floor) out.push({ name: p.name, draw: (ctx) => KINDS[p.kind].floor(ctx, cam, p) });
  // Every object, in the cover order.
  const objects = SLABS.map((b) => ({ name: b.name, pieces: [b.solid], draw: (ctx) => paintBlock(ctx, cam, b, INSIDE_WALL, "rgba(0,0,0,0.12)") }));
  const panel = doorPanel(PLAN, f.door.angle);
  objects.push({ name: panel.name, pieces: [panel.solid], draw: (ctx) => paintBlock(ctx, cam, panel, DOOR) });
  const shade = shadeBlock(PLAN.windows[1]);
  objects.push({ name: "shade", pieces: [shade.solid], draw: (ctx) => paintBlock(ctx, cam, shade, SHADE, null) });
  // A piece built of plain blocks (it says each one's colour) is ordered block by block, its blocks
  // owned by it (a cat in the armchair is between its seat and its arm); else as one.
  for (const p of PLAN.furniture) {
    const K = KINDS[p.kind];
    if (!K.blocks) continue;
    if (K.colourOf) for (const b of K.blocks(p)) objects.push({ name: `${p.name}'s ${b.name}`, owner: p.name, pieces: [b.solid], draw: (ctx) => paintBlock(ctx, cam, b, K.colourOf(b.name)) });
    else objects.push({ name: p.name, pieces: K.blocks(p).map((b) => b.solid), draw: (ctx) => K.paint(ctx, cam, p) });
  }
  if (f.tree) {
    const tree = [];
    drawTree(tree, cam, f.tree);
    tree.sort((p, q) => q.d - p.d);
    // (The bag, while it is still sliding off the tip, comes off with the tree: painted over it.)
    const sliding = f.bag && f.bag.off < 1;
    objects.push({ name: "tree", pieces: treeHull(f.tree), draw: (ctx) => { for (const p of tree) p.draw(ctx); if (sliding) paintBag(ctx, cam, f.bag); } });
  }
  if (f.bag && f.bag.off >= 1) objects.push({ name: "bag", pieces: bagBlocks(f.bag).map((b) => b.solid), draw: (ctx) => paintBag(ctx, cam, f.bag) });
  const a = f.actors;
  if (a.husband) objects.push(...hisParts(cam, a.husband, t));
  // (Her hull stops short of her hand, as the sim's: a hand on the knob is no overlap.)
  if (a.wife) objects.push({ ...figure(cam, "wife", a.wife, t), name: "wife", pieces: robotHull(a.wife, robotPose("wife", a.wife, 1), 1, false) });
  if (a.dog) objects.push({ ...figure(cam, "dog", a.dog, t), name: "dog", pieces: [dogHull(a.dog, t)] });
  // (The cat ordered by his solid hull, the sim's: he lies on what he lies on, touching it.)
  if (a.cat) objects.push({ ...figure(cam, "cat", a.cat, t), name: "cat", pieces: [catHull(a.cat, t, false)] });
  out.push(...coverOrder(cam, objects));
  return out;
}
