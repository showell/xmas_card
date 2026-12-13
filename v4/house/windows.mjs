// A front window: its size, where it sits in the wall, its shade, and how it
// looks from outside (lit glass, the shade, its glazing bars, its sill; and,
// below the shade, the room behind it and whoever is in it, clipped to the
// glass).
//
// The shade hangs just inside the glass, from the top of the window down a
// share of its height: 0 is up (open), 1 is all the way down (shut).
// Metres; x east, y up.
//
//   SIZE                               the sill's height and the window's
//   place(x0, w, shade = 0) -> { x0, x1, y0, y1, shade }
//   shadeBottom(window) -> y           the height of the shade's bottom edge
//   draw(prims, cam, window, z, { room, inside }?)   the window in the wall z

import { poly, centre, face, clipTo } from "../draw/polygons.mjs";
import { TRIM } from "./palette.mjs";

export const SIZE = { sill: 0.9, height: 1.4 };
// A shade glows, lit from the room behind it.
const GLOW = "#f6d98a", SHADE = "#ffe7a3", RAIL = "#a8874f", ROOM_WALL = "#efd9a6", ROOM_FLOOR = "#c9a878", SKIRTING = "#fbf3dc";

// A window w wide whose west edge is at x0, its shade `shade` of the way down.
export function place(x0, w, shade = 0) {
  return { x0, x1: x0 + w, y0: SIZE.sill, y1: SIZE.sill + SIZE.height, shade };
}

// The height of the shade's bottom edge, in metres above the ground.
export const shadeBottom = (w) => w.y1 - w.shade * (w.y1 - w.y0);

// The window in the wall at `z`. `room` ({ x0, x1, z1, ceiling }), if given,
// is drawn through the glass, bare: its floor and its back wall.
// `inside(ctx)`, if given, draws whoever is seen through it. The shade is
// drawn over both, so only the part below it shows. The glass, then all of
// that and the glazing bars as one item sorted a metre nearer than the glass.
export function draw(prims, cam, w, z, { room, inside } = {}) {
  const pts = [[w.x0, w.y0, z], [w.x1, w.y0, z], [w.x1, w.y1, z], [w.x0, w.y1, z]];
  face(prims, cam, pts, [0, 0, -1], GLOW, TRIM, 1.0);
  const sb = shadeBottom(w), zs = z + 0.05;
  const shade = [[w.x0, sb, zs], [w.x1, sb, zs], [w.x1, w.y1, zs], [w.x0, w.y1, zs]];
  const rail = [[w.x0, sb, zs], [w.x1, sb, zs], [w.x1, sb + 0.06, zs], [w.x0, sb + 0.06, zs]];
  const mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, t = 0.04;
  const bars = [[[mx - t, w.y0, z - 0.01], [mx + t, w.y0, z - 0.01], [mx + t, w.y1, z - 0.01], [mx - t, w.y1, z - 0.01]],
    [[w.x0, my - t, z - 0.01], [w.x1, my - t, z - 0.01], [w.x1, my + t, z - 0.01], [w.x0, my + t, z - 0.01]],
    [[w.x0 - 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0 - 0.08, z - 0.02], [w.x1 + 0.08, w.y0, z - 0.02], [w.x0 - 0.08, w.y0, z - 0.02]]];
  prims.push({ d: cam.depth(centre(pts)) - 1.0, draw: (ctx) => {
    ctx.save();
    if (clipTo(ctx, cam, pts)) {
      if (room && w.shade < 1) {
        poly(cam, [[room.x0, 0, z], [room.x1, 0, z], [room.x1, 0, room.z1], [room.x0, 0, room.z1]], ROOM_FLOOR, ROOM_FLOOR)(ctx);
        poly(cam, [[room.x0, 0, room.z1], [room.x1, 0, room.z1], [room.x1, room.ceiling, room.z1], [room.x0, room.ceiling, room.z1]], ROOM_WALL, ROOM_WALL)(ctx);
        poly(cam, [[room.x0, 0, room.z1], [room.x1, 0, room.z1], [room.x1, 0.12, room.z1], [room.x0, 0.12, room.z1]], SKIRTING, SKIRTING)(ctx);
      }
      if (inside) inside(ctx);
      if (w.shade > 0) { poly(cam, shade, SHADE, SHADE)(ctx); if (w.shade < 1) poly(cam, rail, RAIL, RAIL)(ctx); }
    }
    ctx.restore();
    for (const b of bars) poly(cam, b, TRIM, "#d8ccb0")(ctx);
  } });
}
