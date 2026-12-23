// A pet's bowl on the counter: a low round bowl, wider at its rim, and what
// is in it: the dog's kibble, or the cat's food, a soft lump plopped from its
// tin. Metres.
//
//   bowl: { at [x, y, z] (its base's middle, on what it stands on), radius (its rim's), food (null,
//           "kibble" or "cat food"), whose ("dog" or "cat": its colour) }
//   HEIGHT                    a bowl's height
//   inside(bowl) -> [x, y, z]   where food comes to rest in it: its middle, a little above its base
//   paint(ctx, cam, bowl)
//   hull(bowl) -> box

import { box } from "../world/boxes.mjs";
import { screenPoly, fillPoly, convexHull } from "../draw/polygons.mjs";

export const HEIGHT = 0.05;
const BOWL = { "cat": "#4f8fc0", "dog": "#c0563f" }, INSIDE = "#2c2a28", KIBBLE = "#8a5a2b", CAT_FOOD = "#a8684a";

const ring = (c, y, r, n = 16) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r]; });
export const inside = (b) => [b.at[0], b.at[1] + 0.015, b.at[2]];

export function paint(ctx, cam, b) {
  const base = ring(b.at, b.at[1], b.radius * 0.75), rim = ring(b.at, b.at[1] + HEIGHT, b.radius);
  const pts = [...base, ...rim].map((p) => cam.project(p));
  if (pts.some((p) => !p)) return;
  fillPoly(ctx, convexHull(pts), BOWL[b.whose] ?? "#888", "rgba(0,0,0,0.35)");
  const top = screenPoly(cam, ring(b.at, b.at[1] + HEIGHT, b.radius * 0.88));
  if (top) fillPoly(ctx, top, b.food ? (b.food === "kibble" ? KIBBLE : CAT_FOOD) : INSIDE);
  if (b.food === "kibble") {
    // Kibble: a few darker bits on top.
    ctx.fillStyle = "#5e3b1a";
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, r = b.radius * 0.7 * Math.sqrt((i + 0.5) / 9), q = cam.project([b.at[0] + Math.cos(a) * r, b.at[1] + HEIGHT, b.at[2] + Math.sin(a) * r]); if (q) { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1, (cam.F * 0.008) / cam.view(b.at)[2]), 0, 7); ctx.fill(); } }
  } else if (b.food === "cat food") {
    // The cat's food: a lump, mounded in the middle.
    const lump = screenPoly(cam, ring(b.at, b.at[1] + HEIGHT + 0.012, b.radius * 0.45, 12));
    if (lump) fillPoly(ctx, lump, "#94563a");
  }
}

export const hull = (b) => box([b.at[0], b.at[1] + HEIGHT / 2, b.at[2]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [b.radius, HEIGHT / 2, b.radius]);
