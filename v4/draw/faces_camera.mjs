// Is a part at `p`, its outward way `out`, turned toward the camera at `C`
// (by more than `least`, the cosine of the angle)? A nose shows in
// profile, so it may be turned a little away.
export function facesCamera(p, out, C, least = 0.05) {
  return towardCamera(p, out, C) > least;
}
// How squarely a part faces the camera: 1 straight at it, -1 straight away.
export function towardCamera(p, out, C) {
  const v = [C[0] - p[0], C[1] - p[1], C[2] - p[2]], n = Math.hypot(...v) || 1;
  return (out[0] * v[0] + out[1] * v[1] + out[2] * v[2]) / n;
}
