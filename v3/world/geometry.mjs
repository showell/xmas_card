// Plane geometry on the floor plan: points are [x, z] in metres (x east,
// z north), facings are radians (0 north, positive toward east).

// A path: its points and its length, with each point's distance along it.
export function path(points) {
  if (!Array.isArray(points) || points.length < 2) throw new Error(`a path needs two points, got ${JSON.stringify(points)}`);
  for (const p of points) if (!isPoint(p)) throw new Error(`a path's point is [x, z] in metres, got ${JSON.stringify(p)}`);
  const distances = [0];
  for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distance(points[i - 1], points[i]));
  return { points, distances, lengthMetres: distances[distances.length - 1] };
}

export function isPoint(p) {
  return Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && Number.isFinite(v));
}

export function distance(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

// The point `metres` along a path, and the facing there; clamped to its ends.
export function pointAlong(p, metres) {
  const d = Math.max(0, Math.min(p.lengthMetres, metres));
  let i = 1;
  while (i < p.points.length - 1 && d > p.distances[i]) i++;
  const A = p.points[i - 1], B = p.points[i], piece = p.distances[i] - p.distances[i - 1];
  const ux = piece > 0 ? (B[0] - A[0]) / piece : 0, uz = piece > 0 ? (B[1] - A[1]) / piece : 0, s = d - p.distances[i - 1];
  return { point: [A[0] + ux * s, A[1] + uz * s], facingRadians: Math.atan2(ux, uz) };
}

// A box { x0, x1, z0, z1 } holds a point, edges included.
export function boxHolds(box, [x, z]) {
  return x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1;
}

// Where a path meets a straight line segment along x = c or z = c (a wall
// or an opening: `{ x | z, a, b }`, spanning a to b on the other axis):
// the distances along the path, each counted once.
export function lineCrossings(p, line) {
  const axis = line.x !== undefined ? 0 : 1, at = line.x !== undefined ? line.x : line.z;
  const out = [];
  for (let i = 1; i < p.points.length; i++) {
    const A = p.points[i - 1], B = p.points[i], fa = A[axis] - at, fb = B[axis] - at;
    if (fa * fb > 0 || (fa === 0 && fb === 0)) continue;
    const t = fa / (fa - fb), along = A[1 - axis] + (B[1 - axis] - A[1 - axis]) * t;
    if (along < line.a || along > line.b) continue;
    const d = p.distances[i - 1] + (p.distances[i] - p.distances[i - 1]) * t;
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
