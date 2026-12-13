// The garage, attached at the house's west end under its own lower roof:
// its size, its walls, and its front seen from outside (the wall, the roof,
// the white panelled garage door, shut). Metres; x east, z north, y up.
//
//   SIZE                               its box, wall height, roof rise and garage door
//   place(x0, F) -> { box, door, walls }   door: { a, b, height }, its span along x
//   draw(prims, cam, garage)           its front from outside

import { poly, centre } from "../draw/polygons.mjs";
import { wallTiles } from "../draw/wall_tiles.mjs";
import { WALL, TRIM } from "./palette.mjs";
import * as roof from "./roof.mjs";

export const SIZE = { width: 3.6, depth: 6.5, wallHeight: 2.7, roofRise: 1.4, doorWidth: 2.8, doorHeight: 2.2 };

// The garage with its west wall at x0 and its front at F.
export function place(x0, F) {
  const box = { x0, x1: x0 + SIZE.width, z0: F, z1: F + SIZE.depth };
  const door = { a: box.x0 + (SIZE.width - SIZE.doorWidth) / 2, height: SIZE.doorHeight };
  door.b = door.a + SIZE.doorWidth;
  const walls = [
    { x: box.x0, a: F, b: box.z1, gaps: [] },
    { z: F, a: box.x0, b: box.x1, gaps: [] },                 // the garage door, shut
    { z: box.z1, a: box.x0, b: box.x1, gaps: [] },
    { x: box.x1, a: F, b: box.z1, gaps: [] },
  ];
  return { box, door, walls };
}

// The garage's front wall with a hole for its door, its roof (no overhang
// on the east, where it meets the house's taller wall), and the door.
export function draw(prims, cam, g) {
  const b = g.box, gd = g.door, F = b.z0;
  wallTiles(prims, cam, { z: F, x0: b.x0, x1: b.x1, y1: SIZE.wallHeight, normal: [0, 0, -1], fill: WALL, holes: [{ x0: gd.a, x1: gd.b, y0: 0, y1: gd.height }] });
  roof.draw(prims, cam, { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, eaves: SIZE.wallHeight, rise: SIZE.roofRise, overE: 0, wall: WALL });
  // The garage door: white panels, four grooves across, a trim round it.
  const z = F - 0.02, door = [[gd.a, 0, z], [gd.b, 0, z], [gd.b, gd.height, z], [gd.a, gd.height, z]];
  prims.push({ d: cam.depth(centre(door)), draw: (ctx) => {
    poly(cam, door, "#f4f1ea", "#c8bfae")(ctx);
    for (let k = 1; k < 4; k++) { const y = (gd.height * k) / 4; poly(cam, [[gd.a, y - 0.015, z - 0.01], [gd.b, y - 0.015, z - 0.01], [gd.b, y + 0.015, z - 0.01], [gd.a, y + 0.015, z - 0.01]], "#cfc7b8")(ctx); }
    for (const q of [[[gd.a - 0.1, 0, z - 0.02], [gd.a, 0, z - 0.02], [gd.a, gd.height + 0.1, z - 0.02], [gd.a - 0.1, gd.height + 0.1, z - 0.02]],
      [[gd.b, 0, z - 0.02], [gd.b + 0.1, 0, z - 0.02], [gd.b + 0.1, gd.height + 0.1, z - 0.02], [gd.b, gd.height + 0.1, z - 0.02]],
      [[gd.a - 0.1, gd.height, z - 0.02], [gd.b + 0.1, gd.height, z - 0.02], [gd.b + 0.1, gd.height + 0.1, z - 0.02], [gd.a - 0.1, gd.height + 0.1, z - 0.02]]]) poly(cam, q, TRIM, "#c8bfae")(ctx);
  } });
}
