// The camera's lens: a pinhole camera onto a pane W by H pixels, its axes
// taken from where it is aimed (level: its right stays horizontal), with an
// optional roll. The crew's checks and the drawing share it, so what the
// checks frame is what is drawn.
//
// World points are [x, y, z] in metres: x east, y up, z north (the floor
// plan's [x, z] with the height as y). A camera is { position, aim (a world
// point it looks at), fovDegrees (across the pane's width), rollRadians? }.
//
//   NEAR   the near plane, 0.2 m in front of the lens
//   project(camera, W, H) -> { C, f, r, u, F, W, H, near, view(p), screen(v), project(p), depth(p) }
//   C the camera's place; f, r, u its forward, right and up unit vectors;
//   F the focal length in pixels; view(p) -> [right, up, forward], a world
//   point in the camera's frame (metres); screen(v) -> { x, y } that on the
//   pane (pixels, y down); project(p) both, or null if p is not beyond the
//   near plane; depth(p) the straight-line distance from the camera
//   (metres), which the painter sorts by.

export const NEAR = 0.2;

export function project(camera, W, H) {
  const C = camera.position, A = camera.aim;
  let f = [A[0] - C[0], A[1] - C[1], A[2] - C[2]];
  const n = Math.hypot(...f); f = f.map((v) => v / n);
  let r = [f[2], 0, -f[0]]; const rn = Math.hypot(...r) || 1; r = r.map((v) => v / rn);
  let u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const roll = camera.rollRadians ?? 0;
  if (roll) {
    const c = Math.cos(roll), s = Math.sin(roll);
    const r2 = r.map((v, i) => v * c + u[i] * s), u2 = u.map((v, i) => u[i] * c - r[i] * s);
    r = r2; u = u2;
  }
  const F = W / 2 / Math.tan((camera.fovDegrees * Math.PI) / 360);
  const cam = { C, f, r, u, F, W, H, near: NEAR };
  cam.view = (p) => {
    const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]];
    return [d[0] * r[0] + d[1] * r[1] + d[2] * r[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2], d[0] * f[0] + d[1] * f[1] + d[2] * f[2]];
  };
  cam.screen = (v) => ({ x: W / 2 + (F * v[0]) / v[2], y: H / 2 - (F * v[1]) / v[2] });
  cam.project = (p) => { const v = cam.view(p); return v[2] > cam.near ? cam.screen(v) : null; };
  cam.depth = (p) => Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]);
  return cam;
}
