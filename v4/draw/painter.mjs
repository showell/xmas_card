// The painter's helpers, shared by everything drawn in the world: world
// polygons ([x, y, z] in metres) projected through a camera and clipped at
// its near plane, faces culled when they face away, and each pushed as a
// primitive { d, draw(ctx) }, d its depth in metres from the camera, so the
// frame (draw.mjs) can paint far to near. `cam` is a projected camera
// (crew/projection.mjs); `prims` is the frame's list of primitives.
//
//   screenPoly(cam, pts) -> [{ x, y }] pixels, or null if under three
//                           corners lie in front of the near plane
//   fillPoly(ctx, sp, fill, stroke?)    fills (and outlines) a screen polygon
//   poly(cam, pts, fill, stroke?) -> draw(ctx)   a world polygon's painter
//   centre(pts) -> [x, y, z]            the average of the points
//   faces(cam, n, p) -> boolean         a face at p with normal n is turned
//                                       toward the camera
//   face(prims, cam, pts, normal, fill, stroke, bias = 0)   pushes a polygon,
//                           culled if its normal faces away (normal null:
//                           never culled), sorted at its centre's depth
//                           less `bias` metres
//   groundPatch(prims, cam, corners, color)   a patch on the ground (below)
//   shade(hex, k = 0.85) -> "rgb(...)"  a "#rrggbb" colour darkened by k
//   clipTo(ctx, cam, pts) -> boolean    clips the context to a world
//                                       polygon; false if it is behind
//   wallTiles(prims, cam, wall)         a wall in tiles (below)

// A world polygon on the screen, clipped at the camera's near plane.
export function screenPoly(cam, pts) {
  const v = pts.map(cam.view), out = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length], ain = a[2] > cam.near, bin = b[2] > cam.near;
    if (ain) out.push(a);
    if (ain !== bin) { const k = (cam.near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, cam.near]); }
  }
  return out.length >= 3 ? out.map(cam.screen) : null;
}
export function fillPoly(ctx, sp, fill, stroke) {
  ctx.beginPath(); sp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
export const poly = (cam, pts, fill, stroke) => (ctx) => { const sp = screenPoly(cam, pts); if (sp) fillPoly(ctx, sp, fill, stroke); };
export const centre = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
export const faces = (cam, n, p) => (cam.C[0] - p[0]) * n[0] + (cam.C[1] - p[1]) * n[1] + (cam.C[2] - p[2]) * n[2] > 0;
export function face(prims, cam, pts, normal, fill, stroke, bias = 0) {
  const c = centre(pts);
  if (normal && !faces(cam, normal, c)) return;
  prims.push({ d: cam.depth(c) - bias, draw: poly(cam, pts, fill, stroke) });
}
// A flat patch of ground, its corners [x, z]: painted first, in the order
// pushed, under everything that stands on it.
export function groundPatch(prims, cam, corners, color) {
  prims.push({ d: Infinity, draw: poly(cam, corners.map(([x, z]) => [x, 0, z]), color) });
}
export function shade(hex, k = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
}
export function clipTo(ctx, cam, pts) {
  const sp = screenPoly(cam, pts); if (!sp) return false;
  ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.clip();
  return true;
}
// A wall in the plane z = `z`, from x0 to x1 and y0 to y1, in one-metre
// tiles (so the painter sorts each tile against what stands near it), with
// rectangular holes { x0, x1, y0, y1 } left out.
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
