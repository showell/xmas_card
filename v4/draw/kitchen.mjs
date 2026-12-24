// What the kitchen's work puts in the indoor painter's cover order
// (draw/indoors.mjs), as it stands in the frame: the fridge's door, shut or
// ajar (the light inside in its gap); the oven's door, open as
// far as it is (its dark mouth behind it, the turkey in it; out of it, the turkey on its own, his in
// his hands); the pets' bowls and what is in
// them; the cat's food tin, its lid, the food falling; the oven mitts and
// the dishcloth; and the steam. The tin, its lid, the falling food, the
// mitts and the cloth are hers (`owner` "wife": in her hand
// they take no order against her, as the husband's ball takes none against
// him), the mitts his once he has them (their `owner`); food landing in a bowl is painted with the bowl. And over the
// picture, what is heard, as a cartoon shows it: the timer's buzz. (What is
// said is painted over the whole split screen: draw/split.mjs.)
//
//   kitchenObjects(f, cam) -> [{ name, owner?, pieces, draw(ctx) }]
//   kitchenOverlays(f, cam) -> [{ draw(ctx) }]
//   kitchenFloor(f, cam) -> [{ draw(ctx) }]   what lies on its floor: the fridge's light, ajar

import { door as ovenDoor, paintDoor, displayAt } from "../furniture/oven.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { paint as paintBowl, hull as bowlHull } from "../props/bowl.mjs";
import { paint as paintTin, paintLid, hull as tinHull, lidHull } from "../props/tin.mjs";
import { paint as paintFood, hull as foodHull } from "../props/food.mjs";
import { paint as paintSteam, hull as puffHull } from "../props/steam.mjs";
import { apart } from "../world/boxes.mjs";
import { paint as paintMitt, hull as mittHull } from "../props/mitts.mjs";
import { paint as paintCloth, hull as clothHull } from "../props/cloth.mjs";
import { paint as paintTurkey, hull as turkeyHull, inOven, inside } from "../props/turkey.mjs";
import { door as fridgeDoor, paintDoor as paintFridgeDoor, paintLight } from "../furniture/fridge.mjs";
import { FRIDGE, doorOf } from "../house/fridge_door.mjs";

// The door this far open (radians) or more lies flat enough to carry the turkey slid out onto it.
const ON_IT = 1.2;

export function kitchenObjects(f, cam) {
  const out = [];
  // The fridge's door, as it stands (shut, in a world that says nothing of it).
  const fridge = doorOf(f);
  out.push({ name: "fridge door", pieces: fridgeDoor(FRIDGE, fridge).map((b) => b.solid), draw: (ctx) => paintFridgeDoor(ctx, cam, FRIDGE, fridge) });
  // (A mitted hand on the door, his: the door is his too while a mitt of his touches it, as what two
  // hold has two owners, draw/cover_order.mjs.)
  // The turkey: in the oven, any of it behind its front, painted with the door, through its mouth
  // (and over the door, wide open, as it slides out onto it); out of it, on its own (his, in his hands).
  const turkey = f.turkey ?? (f.oven ? inOven(OVEN) : null), within = turkey && inside(turkey, OVEN);
  if (f.oven) {
    const solid = ovenDoor(OVEN, f.oven.door).solid, his = (m) => [m.owner].flat().includes("husband") && !apart(mittHull(m), solid);
    const inIt = within ? (ctx) => paintTurkey(ctx, cam, turkey) : null, onIt = within && f.oven.door > ON_IT ? inIt : null;
    out.push({ name: "oven door", ...((f.mitts ?? []).some(his) ? { owner: "husband" } : {}), pieces: [solid], draw: (ctx) => paintDoor(ctx, cam, OVEN, f.oven.door, inIt, onIt) });
  }
  const food = f.food ?? null;
  for (const [name, b] of Object.entries(f.bowls ?? {})) {
    const hull = bowlHull(b), landing = food && food.into === name && !apart(foodHull(food), hull);
    out.push({ name: `${name}'s bowl`, pieces: [hull], draw: (ctx) => { paintBowl(ctx, cam, b); if (landing) paintFood(ctx, cam, food); } });
  }
  if (f.tin) out.push({ name: "tin", owner: "wife", pieces: [tinHull(f.tin)], draw: (ctx) => paintTin(ctx, cam, f.tin) });
  if (f.lid) out.push({ name: "lid", owner: "wife", pieces: [lidHull(f.lid)], draw: (ctx) => paintLid(ctx, cam, f.lid) });
  if (food && !out.some((o) => o.name === `${food.into}'s bowl` && !apart(foodHull(food), o.pieces[0]))) out.push({ name: "the cat's food", owner: "wife", pieces: [foodHull(food)], draw: (ctx) => paintFood(ctx, cam, food) });
  // (The mitts and the cloth are hers too: in her hand, or under it; the mitts his, once he has them.)
  (f.mitts ?? []).forEach((m, i) => out.push({ name: `${i ? "right" : "left"} mitt`, owner: m.owner ?? "wife", pieces: [mittHull(m)], draw: (ctx) => paintMitt(ctx, cam, m) }));
  // (A worn mitt of his on it, setting the turkey down over it, it is his too while they touch.)
  const mitted = (hull) => (f.mitts ?? []).some((m) => [m.owner].flat().includes("husband") && !apart(mittHull(m), hull));
  // (The turkey, out of the oven, is his in his hands, and while a mitt of his still touches it, set down.)
  if (turkey && !within) out.push({ name: "turkey", ...(turkey.held || mitted(turkeyHull(turkey)) ? { owner: "husband" } : {}), pieces: [turkeyHull(turkey)], draw: (ctx) => paintTurkey(ctx, cam, turkey) });
  if (f.cloth) out.push({ name: "cloth", owner: mitted(clothHull(f.cloth)) ? ["wife", "husband"] : "wife", pieces: [clothHull(f.cloth)], draw: (ctx) => paintCloth(ctx, cam, f.cloth) });
  if (f.steam?.length) out.push({ name: "steam", soft: true, pieces: f.steam.map(puffHull), draw: (ctx) => paintSteam(ctx, cam, f.steam) });
  return out;
}

export const kitchenFloor = (f, cam) => (doorOf(f) > 0 ? [{ draw: (ctx) => paintLight(ctx, cam, FRIDGE, doorOf(f)) }] : []);

export function kitchenOverlays(f, cam) {
  const out = [];
  if (f.oven?.buzzing) out.push({ draw: (ctx) => paintBuzz(ctx, cam, f.oven.buzzedFor) });
  return out;
}

// The timer's buzz: "BZZZ" by its display, shaking.
function paintBuzz(ctx, cam, t) {
  const d = displayAt(OVEN), q = cam.project([d[0], d[1] + 0.12, d[2]]);
  if (!q) return;
  const size = Math.max(10, (cam.F * 0.07) / cam.view(d)[2]), jx = Math.sin(t * 70) * size * 0.08, jy = Math.cos(t * 53) * size * 0.08;
  ctx.save();
  ctx.font = `bold ${size.toFixed(1)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
  ctx.lineWidth = Math.max(2, size * 0.15); ctx.strokeStyle = "#fff"; ctx.fillStyle = "#e0301e";
  ctx.strokeText("BZZZ", q.x + jx, q.y + jy); ctx.fillText("BZZZ", q.x + jx, q.y + jy);
  ctx.restore();
}
