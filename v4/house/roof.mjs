// A gable roof over the box x0..x1, z0..z1 from height `eaves`, its ridge
// along x, `rise` above the eaves, overhanging by `over` (west and east
// apart: `overW`, `overE`, so a roof against a taller wall stops at it);
// and the gable triangles on its two ends. Each slope is laid in one-metre
// strips, each sorted at its eave edge, so the eave always paints over the
// top of the wall beneath it. The two end walls below the gables and the
// back wall are drawn here too, in `wall`'s colour, shaded. Metres; y up.
//
//   draw(prims, cam, { x0, x1, z0, z1, eaves, rise, over?, overW?, overE?, wall })

import { poly, face, faces } from "../draw/polygons.mjs";
import { shade } from "../draw/colour.mjs";
import { ROOF, ROOF_EDGE } from "./palette.mjs";

export function draw(prims, cam, { x0, x1, z0, z1, eaves, rise, over = 0.3, overW = over, overE = over, wall }) {
  const ridge = (z0 + z1) / 2, top = eaves + rise, xs = [];
  for (let x = x0 - overW; x < x1 + overE - 1e-6; x += 1) xs.push([x, Math.min(x + 1, x1 + overE)]);
  for (const [z, nz] of [[z0, -1], [z1, 1]]) for (const [xa, xb] of xs) {
    const eave = [[xa, eaves, z + nz * over], [xb, eaves, z + nz * over]], n = [0, 0.8, nz];
    if (!faces(cam, n, [(xa + xb) / 2, eaves, z + nz * over])) continue;
    const pts = [eave[0], eave[1], [xb, top, ridge], [xa, top, ridge]];
    prims.push({ d: cam.depth([(xa + xb) / 2, eaves, z + nz * over]) - 0.05, draw: (ctx) => { poly(cam, pts, ROOF, ROOF)(ctx); poly(cam, [eave[0], eave[1], [xb, eaves + 0.06, z + nz * (over - 0.02)], [xa, eaves + 0.06, z + nz * (over - 0.02)]], ROOF_EDGE)(ctx); } });
  }
  for (const [x, nx] of [[x0, -1], [x1, 1]]) {
    face(prims, cam, [[x, 0, z0], [x, 0, z1], [x, eaves, z1], [x, eaves, z0]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
    face(prims, cam, [[x, eaves, z0], [x, eaves, z1], [x, top, ridge]], [nx, 0, 0], shade(wall), "rgba(0,0,0,0.2)");
  }
  face(prims, cam, [[x0, 0, z1], [x1, 0, z1], [x1, eaves, z1], [x0, eaves, z1]], [0, 0, 1], shade(wall));
}
