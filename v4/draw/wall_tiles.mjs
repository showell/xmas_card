// A flat wall for the painter, in one-metre tiles, so the frame (draw.mjs)
// sorts each tile against what stands near it rather than the whole wall at
// one depth. `cam` is a projected camera (crew/projection.mjs); `prims` is
// the frame's list of primitives.
//
//   wallTiles(prims, cam, { z, x0, x1, y0 = 0, y1, normal, fill, holes })
//     the wall in the plane z = `z`, from x0 to x1 and y0 to y1 (metres),
//     with rectangular holes { x0, x1, y0, y1 } (a door, windows) left out

import { face } from "./polygons.mjs";

export function wallTiles(prims, cam, { z, x0, x1, y0 = 0, y1, normal, fill, holes = [] }) {
  const xs = new Set([x0, x1]), ys = new Set([y0, y1]);
  for (let x = Math.ceil(x0); x < x1; x++) xs.add(x);
  for (let y = Math.ceil(y0); y < y1; y++) ys.add(y);
  for (const h of holes) { xs.add(h.x0); xs.add(h.x1); ys.add(h.y0); ys.add(h.y1); }
  const X = [...xs].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b), Y = [...ys].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
    const xa = X[i], xb = X[i + 1], ya = Y[j], yb = Y[j + 1], mx = (xa + xb) / 2, my = (ya + yb) / 2;
    if (holes.some((h) => mx > h.x0 && mx < h.x1 && my > h.y0 && my < h.y1)) continue;
    face(prims, cam, [[xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z]], normal, fill, fill);
  }
}
