// Whether a part of a figure is turned toward the camera, and how squarely.
// A part is at `p` ([x, y, z], metres), its outward way `out` a unit vector
// in the world; the camera is at `C`.
//
//   facesCamera(p, out, C, least = 0.05) -> boolean
//   towardCamera(p, out, C) -> cosine, 1 straight at the camera, -1 away

// Is the part turned toward the camera by more than `least` (the cosine of
// the angle between its outward way and the way to the camera)? A negative
// `least` lets a part turned a little away still show: a nose shows in
// profile.
export function facesCamera(p, out, C, least = 0.05) {
  return towardCamera(p, out, C) > least;
}
// How squarely a part faces the camera: 1 straight at it, -1 straight away.
export function towardCamera(p, out, C) {
  const v = [C[0] - p[0], C[1] - p[1], C[2] - p[2]], n = Math.hypot(...v) || 1;
  return (out[0] * v[0] + out[1] * v[1] + out[2] * v[2]) / n;
}
