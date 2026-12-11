// The camera's projection, for the checks in Node: a copy of world.js's
// `camera()` (which world.js keeps private). tools/camera.test.mjs renders
// through `World.render`, which returns world.js's own camera, and holds
// this copy to it point for point, so the two can't drift apart.
//
// A camera is { pos, at, fov }: metres (x east, y up, z north) and the
// horizontal field of view in degrees. `make` gives its projection onto a
// frame W by H pixels.
"use strict";

const Camera = (() => {
  // Points nearer than this (metres along the view) don't project.
  const NEAR = 0.3;

  function make(shot, W, H) {
    const C = shot.pos, A = shot.at;
    let f = [A[0] - C[0], A[1] - C[1], A[2] - C[2]];
    const n = Math.hypot(...f); f = f.map((v) => v / n);
    let r = [f[2], 0, -f[0]]; const rn = Math.hypot(...r); r = r.map((v) => v / rn);
    const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    const F = W / 2 / Math.tan((shot.fov * Math.PI) / 360);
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

  // A world box { x0, x1, y0, y1, z0, z1 } on screen: the bounding
  // rectangle of its eight corners, and how much of it lies inside the
  // frame (0 to 1, by area). A box with any corner behind the near plane is
  // `behind` and counts as 0 inside.
  function boxOnScreen(cam, b) {
    const pts = [];
    for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
      const p = cam.project([x, y, z]);
      if (!p) return { behind: true, inside: 0 };
      pts.push(p);
    }
    const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
    const y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
    const area = Math.max(1e-9, (x1 - x0) * (y1 - y0));
    const ix = Math.max(0, Math.min(x1, cam.W) - Math.max(x0, 0)), iy = Math.max(0, Math.min(y1, cam.H) - Math.max(y0, 0));
    return { behind: false, x0, x1, y0, y1, inside: (ix * iy) / area, cx: (x0 + x1) / 2 };
  }

  return { make, boxOnScreen, NEAR };
})();
