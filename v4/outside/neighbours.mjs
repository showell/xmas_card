// The neighbours' houses: one each side of his lot, three across the street
// (the middle one is the house the establishing wide is shot from, so the
// camera's own house is left out when the camera is at its front). Each is a
// box with a gable roof and a row of windows on its front. Metres; x east,
// z north, y up.
//
//   place(westHedge, eastHedge, acrossX) -> [{ x0, x1, z0, z1, h, wall, facing }, ...]
//   draw(prims, cam, houses)

import { face } from "../draw/polygons.mjs";
import { shade } from "../draw/colour.mjs";

// Beside his hedges (west, east), and across the street, the middle one
// centred on x = `acrossX`. `h` is a house's wall height, `facing` the side
// its front is on.
export function place(west, east, acrossX) {
  const cx = acrossX;
  return [
    { x0: west.x0 - 15, x1: west.x0 - 2.5, z0: 16, z1: 26, h: 4.2, wall: "#c9d3dc", facing: "south" },
    { x0: east.x1 + 2.5, x1: east.x1 + 15, z0: 16, z1: 26, h: 4.2, wall: "#d9c2b0", facing: "south" },
    { x0: cx - 20, x1: cx - 7, z0: -26, z1: -16, h: 4.2, wall: "#d6c2b0", facing: "north" },
    { x0: cx - 5, x1: cx + 5, z0: -26, z1: -16, h: 6.2, wall: "#c9b9a6", facing: "north" },
    { x0: cx + 7, x1: cx + 20, z0: -26, z1: -16, h: 4.2, wall: "#b8c4cf", facing: "north" },
  ];
}

// Each house's front in one-metre tiles, its ends and gables, its back, its
// roof and its front windows; a house is left out when the camera is inside
// its width and within a metre of its front.
export function draw(prims, cam, houses) {
  for (const h of houses) {
    const front = h.facing === "south" ? h.z0 : h.z1, out = h.facing === "south" ? -1 : 1, back = h.facing === "south" ? h.z1 : h.z0;
    if (cam.C[0] > h.x0 && cam.C[0] < h.x1 && Math.abs(cam.C[2] - front) < 1) continue;
    for (let x = h.x0; x < h.x1 - 1e-6; x += 1) for (let y = 0; y < h.h - 1e-6; y += 1) {
      const xb = Math.min(h.x1, x + 1), yb = Math.min(h.h, y + 1);
      face(prims, cam, [[x, y, front], [xb, y, front], [xb, yb, front], [x, yb, front]], [0, 0, out], h.wall, null);
    }
    for (const [x, nx] of [[h.x0, -1], [h.x1, 1]]) {
      face(prims, cam, [[x, 0, h.z0], [x, 0, h.z1], [x, h.h, h.z1], [x, h.h, h.z0]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
      face(prims, cam, [[x, h.h, h.z0], [x, h.h, h.z1], [x, h.h + 2.6, (h.z0 + h.z1) / 2]], [nx, 0, 0], shade(h.wall), "rgba(0,0,0,0.2)");
    }
    face(prims, cam, [[h.x0, 0, back], [h.x1, 0, back], [h.x1, h.h, back], [h.x0, h.h, back]], [0, 0, -out], shade(h.wall), null);
    const ridge = (h.z0 + h.z1) / 2;
    for (const [z, nz] of [[h.z0, -1], [h.z1, 1]]) face(prims, cam, [[h.x0 - 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h, z + nz * 0.3], [h.x1 + 0.3, h.h + 2.6, ridge], [h.x0 - 0.3, h.h + 2.6, ridge]], [0, 0.8, nz], "#eef2f5", "#7a4a2a", -0.2);
    for (let x = h.x0 + 1.2; x + 1.4 < h.x1; x += 3.4) face(prims, cam, [[x, 1.0, front + out * 0.02], [x + 1.4, 1.0, front + out * 0.02], [x + 1.4, 2.3, front + out * 0.02], [x, 2.3, front + out * 0.02]], [0, 0, out], "#9cc3e6", "#fffaf0", 1.0);
  }
}
