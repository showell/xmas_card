// Draws one stored frame through a camera standing indoors. First what is
// outdoors (outdoors_through.mjs: it shows only where no slab covers it),
// then the rooms' floors, what lies flat on them and their ceilings
// (room_surfaces.mjs: from inside, none covers anything), and the fridge's light on the kitchen's
// floor (draw/kitchen.mjs). Then every object in the cover order
// (docs/depth-order.md), by geometry: the house's slabs and the front
// door's panel (house/slabs.mjs), the furniture and what hangs on the walls (house/furnishings.mjs,
// furniture/; the ornament box without the balls taken out of it), each part of the husband
// (his_parts.mjs), the tree (with the ornaments hung on it, among its tiers by
// depth), the ornament in his hand, the bag, the bow off the tree, the kitchen's work (draw/kitchen.mjs:
// the oven's door, the bowls, the tin, the steam, and over it all the buzz and what is said), and the actors' bodies (world/bodies_indoors.mjs). A frame that can't be ordered stops, naming
// the pieces.
//
//   drawIndoors(f, camera, ctx, W, H)   as draw.mjs drawFrame
//   paintOrderIndoors(f, camera, W, H) -> [{ d?, name?, draw(ctx) }]   what it paints, in order

import { project } from "../crew/projection.mjs";
import { PLAN } from "../world/plan.mjs";
import { draw as drawTree } from "../props/tree.mjs";
import { slabs, doorPanel } from "../house/slabs.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { shadeBottom } from "../house/windows.mjs";
import { block, paintBlock } from "./block.mjs";
import { blocks as bagBlocks, paint as paintBag } from "../props/bag.mjs";
import { paint as paintBow, hull as bowHull, knotOf } from "../props/bow.mjs";
import { coverOrder } from "./cover_order.mjs";
import { figure } from "./figures.mjs";
import { hisParts } from "./his_parts.mjs";
import { treeHull } from "../world/hulls.mjs";
import { bodiesIndoors } from "../world/bodies_indoors.mjs";
import { outdoorsThrough } from "./outdoors_through.mjs";
import { paint as paintBall, hull as ballHull } from "../props/ornament.mjs";
import { apart } from "../world/boxes.mjs";
import { ORNAMENTS } from "../furniture/ornament_box.mjs";
import { roomSurfaces } from "./room_surfaces.mjs";
import { sky } from "./sky.mjs";
import { kitchenObjects, kitchenOverlays, kitchenFloor } from "./kitchen.mjs";
import { hull as mittHull } from "../props/mitts.mjs";

const INSIDE_WALL = "#efe0c0", DOOR = "#6e3524", SHADE = "#f3dca0";

// The house's slabs and the furniture never move: made once (and so the cover order, which remembers
// what it has worked out for boxes it is given again, works each pair of them out once).
const SLABS = slabs(PLAN);
const PIECES = [...PLAN.furniture, ...PLAN.hangings, ...PLAN.fixtures];
const FURNITURE = new Map(PIECES.map((p) => [p, KINDS[p.kind].blocks?.(p) ?? null]));
// A tree that stands still keeps its hull from frame to frame (the last one made, by where it is).
let treeKept = { key: null, pieces: null };
const treeHullOf = (tr) => { const key = JSON.stringify(tr); if (treeKept.key !== key) treeKept = { key, pieces: treeHull(tr) }; return treeKept.pieces; };
// The living room's shade, hanging just inside its window.
const shadeBlock = (w) => block("shade", { c: [(w.x0 + w.x1) / 2, (w.y1 + shadeBottom(w)) / 2, PLAN.F + 0.08], u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [(w.x1 - w.x0) / 2, (w.y1 - shadeBottom(w)) / 2, 0.005] });

// Is a worn mitt of his in one of these blocks?
const mittedIn = (f, blocks) => (f.mitts ?? []).some((m) => [m.owner].flat().includes("husband") && blocks.some((b) => !apart(b.solid, mittHull(m))));

export function drawIndoors(f, camera, ctx, W, H) {
  sky(ctx, W, H);
  for (const p of paintOrderIndoors(f, camera, W, H)) p.draw(ctx);
}

export function paintOrderIndoors(f, camera, W, H) {
  const cam = project(camera, W, H), t = f.t, out = [];
  // Outdoors, beyond the walls (outdoors_through.mjs); the floors, what lies flat on them, and the ceilings (room_surfaces.mjs).
  out.push(...outdoorsThrough(f, cam), ...roomSurfaces(cam), ...kitchenFloor(f, cam));
  // Every object, in the cover order.
  const objects = SLABS.map((b) => ({ name: b.name, pieces: [b.solid], draw: (ctx) => paintBlock(ctx, cam, b, INSIDE_WALL, "rgba(0,0,0,0.12)") }));
  const panel = doorPanel(PLAN, f.door.angle);
  objects.push({ name: panel.name, pieces: [panel.solid], draw: (ctx) => paintBlock(ctx, cam, panel, DOOR) });
  const shade = shadeBlock(PLAN.windows[1]);
  objects.push({ name: "shade", pieces: [shade.solid], draw: (ctx) => paintBlock(ctx, cam, shade, SHADE, null) });
  // A piece built of plain blocks (it says each one's colour) is ordered block by block, its blocks
  // owned by it (a cat in the armchair is between its seat and its arm); else as one.
  // A ball is painted with what it is in: in the box (as he takes it out), with the box; in the
  // tree's tips (hung, or as he hangs it), among its tiers by depth; else, held, with his hand.
  const balls = f.ornaments ?? [], taken = new Set(balls.map((o) => o.i));
  const treePieces = f.tree ? treeHullOf(f.tree) : [], inTree = (o) => !o.held || treePieces.some((p) => !apart(p, ballHull(o.at)));
  const boxes = PLAN.furniture.filter((p) => p.kind === "ornament box"), inBox = (o) => o.held && !inTree(o) && boxes.some((p) => KINDS[p.kind].blocks(p).some((b) => !apart(b.solid, ballHull(o.at))));
  for (const p of PIECES) {
    const K = KINDS[p.kind];
    if (!K.blocks) continue;
    if (K.colourOf) for (const b of FURNITURE.get(p)) objects.push({ name: `${p.name}'s ${b.name}`, owner: mittedIn(f, [b]) ? [p.name, "husband"] : p.name, pieces: [b.solid], draw: (ctx) => paintBlock(ctx, cam, b, K.colourOf(b.name)) });
    // (A mitted hand of his in it, the oven, it is his while they touch, as what two hold has two owners.)
    else objects.push({ name: p.name, ...(mittedIn(f, FURNITURE.get(p)) ? { owner: "husband" } : {}), pieces: FURNITURE.get(p).map((b) => b.solid), draw: (ctx) => { K.paint(ctx, cam, p, taken, f); if (p.kind === "ornament box") for (const o of balls.filter(inBox)) paintBall(ctx, cam, o.at, ORNAMENTS[o.i]); } });
  }
  if (f.tree) {
    const tree = [];
    drawTree(tree, cam, f.tree);
    for (const o of balls) if (inTree(o)) tree.push({ d: cam.depth(o.at), draw: (ctx) => paintBall(ctx, cam, o.at, ORNAMENTS[o.i]) });
    tree.sort((p, q) => q.d - p.d);
    // (The bag, while it is still sliding off the tip, comes off with the tree: painted over it.)
    const sliding = f.bag && f.bag.off < 1;
    // (The bow's rope, drawn out from its knot to his hand, with the tree too.)
    const rope = f.bow?.tied;
    objects.push({ name: "tree", pieces: treePieces, draw: (ctx) => { for (const p of tree) p.draw(ctx); if (sliding) paintBag(ctx, cam, f.bag); if (rope) paintBow(ctx, cam, f.bow, knotOf(f.tree)); } });
  }
  // (A ball in his hand, hanging from it by its hook, is his: it takes no order against his parts, as
  // two of his limbs meeting at a joint take none: his_parts.mjs.)
  for (const o of balls) if (!inTree(o) && !inBox(o)) objects.push({ name: "ornament", owner: "husband", pieces: [ballHull(o.at)], draw: (ctx) => paintBall(ctx, cam, o.at, ORNAMENTS[o.i]) });
  if (f.bag && f.bag.off >= 1) objects.push({ name: "bag", pieces: bagBlocks(f.bag).map((b) => b.solid), draw: (ctx) => paintBag(ctx, cam, f.bag) });
  // The actors' bodies, as the sim's solids have them (world/bodies_indoors.mjs): the husband
  // painted part by part for the cover order (his_parts.mjs), the rest whole.
  // (The wife owns what she holds: draw/kitchen.mjs.)
  for (const b of bodiesIndoors(f)) objects.push(...(b.name === "husband" ? hisParts(cam, f.actors.husband, t) : [{ ...figure(cam, b.name, f.actors[b.name], t), name: b.name, pieces: b.pieces, ...(b.name === "wife" ? { owner: "wife" } : {}) }]));
  objects.push(...kitchenObjects(f, cam));
  // The bow off the tree: in his hand, flying, or on the floor. While it touches him (in his hand,
  // or just let go) it is his, as the ball he holds is.
  if (f.bow && !f.bow.tied) {
    const piece = bowHull(f.bow), his = objects.some((o) => o.owner === "husband" && o.pieces.some((p) => !apart(p, piece)));
    objects.push({ name: "bow", ...(his ? { owner: "husband" } : {}), pieces: [piece], draw: (ctx) => paintBow(ctx, cam, f.bow) });
  }
  out.push(...coverOrder(cam, objects), ...kitchenOverlays(f, cam));
  return out;
}
