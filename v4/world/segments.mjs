// Segments on the ground, [x, z] to [x, z]: whether two cross, how far a
// point is from one, how far apart two are, and whether one crosses a
// rectangle. The door's panel, the dog's way out, a fallen tree, the line
// from the camera past the truck: one home for their geometry. Metres.
//
//   segmentsCross(a, b, c, d) -> boolean
//   fromSegment(p, a, b) -> metres
//   segmentsApart([a, b], [c, d]) -> metres
//   segmentHitsBox(p, q, c, ax, hw, hl) -> boolean

const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);

// Do segments a..b and c..d cross?
export function segmentsCross(a, b, c, d) {
  return Math.sign(cross(a, b, c)) !== Math.sign(cross(a, b, d)) && Math.sign(cross(c, d, a)) !== Math.sign(cross(c, d, b));
}

// How far point p is from segment a..b.
export function fromSegment(p, a, b) {
  const vx = b[0] - a[0], vz = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(p[0] - (a[0] + k * vx), p[1] - (a[1] + k * vz));
}

// How far apart segments a..b and c..d are (0 if they cross).
export function segmentsApart([a, b], [c, d]) {
  if (segmentsCross(a, b, c, d)) return 0;
  return Math.min(fromSegment(a, c, d), fromSegment(b, c, d), fromSegment(c, a, b), fromSegment(d, a, b));
}

// Does segment p..q cross a rectangle centred at c, with its long axis
// along `ax` (a unit [x, z]; half length hl) and half width hw?
export function segmentHitsBox(p, q, c, ax, hw, hl) {
  const local = (v) => { const dx = v[0] - c[0], dz = v[1] - c[1]; return [dx * ax[1] - dz * ax[0], dx * ax[0] + dz * ax[1]]; };
  const a = local(p), b = local(q);
  let t0 = 0, t1 = 1;
  for (const [i, h] of [[0, hw], [1, hl]]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > h) return false; continue; }
    let u = (-h - a[i]) / d, v = (h - a[i]) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}
