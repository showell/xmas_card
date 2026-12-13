// The hedges on his property lines, west and east, from the kerb back past
// the house. Each is built in one-metre sections, so the painter sorts each
// section on its own: where the house stands between the camera and a
// hedge's far end, it hides it. Metres; x east, z north, y up.
//
//   SIZE                                  width, height, how far past the front wall they run
//   place(west, east, kerb, F) -> [westHedge, eastHedge]   each { x0, x1, z0, z1, height }
//   draw(prims, cam, hedges)

import { face } from "../draw/polygons.mjs";
import { shade } from "../draw/colour.mjs";

export const SIZE = { width: 0.9, height: 1.3, pastFront: 8 };

// The west hedge's east face at `west`, the east hedge's west face at
// `east`; from the kerb to past the front wall F.
export function place(west, east, kerb, F) {
  const w = { x0: west - SIZE.width, x1: west }, e = { x0: east, x1: east + SIZE.width };
  return [w, e].map((h) => ({ ...h, z0: kerb, z1: F + SIZE.pastFront, height: SIZE.height }));
}

export function draw(prims, cam, hedges) {
  for (const h of hedges) for (let z = h.z0; z < h.z1 - 1e-6; z += 1) {
    const z1 = Math.min(h.z1, z + 1);
    prims.push(boxFigure(cam, { x0: h.x0, x1: h.x1, y0: 0, y1: h.height, z0: z, z1 }, "#4f7a55", "#e9f0ea", { z0: z > h.z0, z1: z1 < h.z1 }));
  }
}

// A box's visible faces as one figure sorted at its middle; a face is left
// off where the box continues (a hedge's inner sections).
function boxFigure(cam, b, color, top, open = {}) {
  const fs = [], { x0, x1, y0, y1, z0, z1 } = b, edge = "rgba(0,0,0,0.25)", inner = open.z0 || open.z1;
  if (!open.z0) face(fs, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], color, edge);
  if (!open.z1) face(fs, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], color, edge);
  face(fs, cam, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], shade(color), inner ? null : edge);
  face(fs, cam, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], shade(color), inner ? null : edge);
  face(fs, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], top ?? color, null);
  fs.sort((p, q) => q.d - p.d);
  return { d: cam.depth([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), draw: (ctx) => { for (const f of fs) f.draw(ctx); } };
}
