// Segments on the ground, [x, z] to [x, z]: whether two cross, how far a
// point is from one, and how far apart two are. The door's panel, the
// dog's way out, a fallen tree, the line from the camera past the truck:
// one home for their geometry. Metres.
//
//   segmentsCross(a, b, c, d) -> boolean
//   fromSegment(p, a, b) -> metres
//   segmentsApart([a, b], [c, d]) -> metres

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
