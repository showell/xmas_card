// Where the operator wants his frame, judged through the lens (crew/projection.mjs's
// pinhole, so it holds at any tilt and zoom: scene-template.md, "judged through the
// lens"): the yaw, tilt and field of view that hold every point he keeps inside the
// frame's margins, and every point he leaves out just past its edge.
//
//   fit(cam, keep, leave, upTo, want, says) -> { yaw, tilt (radians), fov (degrees) }
//     cam     the camera as it is (its position, and its tilt: held unless `feet` says)
//     keep    points [x, y, z] to hold in frame (at least one)
//     leave   groups of points (a subject's each) to hold out of frame
//     upTo    groups to hold out, the frame reaching to just short of them
//     want    { fov (the tightest lens he'll take, degrees), side (each side's margin, a share
//             of the frame's width), top, bottom (margins, shares of its height), feet (if
//             given, where he'd put the lowest kept point: that share of the frame's height up
//             from its bottom; else he holds his tilt while it holds them all) }
//     says    () -> words naming the direction's subjects, for an error
//
// Across: as tight as the kept points and `fov` allow, centred on them; a subject to reach
// up to on one side brings that edge to just short of it (EDGE), the lens widening to reach
// it and the slack going to the other side; a subject to leave out only bounds that edge.
// Each left-out subject is on the side its middle is. Up and down: the lowest point at
// `feet`, or the tilt held, moved only as far as the margins need; too tall for the frame,
// the lens widens. It fails, naming the direction, when what he keeps won't fit in WIDEST,
// or can't be kept without showing what he leaves out: a direction that can't be shot.

import { aspectOf } from "../tripod.mjs";

const RAD = Math.PI / 180, WIDEST = 88, EDGE = 0.01, PASSES = 5, AHEAD = 0.05;

// The camera's frame at yaw y and tilt t: forward, right (level) and up, as projection.mjs makes them.
function axes(y, t) {
  const f = [Math.sin(y) * Math.cos(t), Math.sin(t), Math.cos(y) * Math.cos(t)];
  let r = [f[2], 0, -f[0]]; const n = Math.hypot(...r) || 1; r = r.map((v) => v / n);
  const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  return { f, r, u };
}
// A point on the picture plane a unit ahead: [across, up], tangents; null if not ahead of the lens.
function onPlane(C, A, p) {
  const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], z = d[0] * A.f[0] + d[1] * A.f[1] + d[2] * A.f[2];
  if (z <= AHEAD * Math.hypot(...d)) return null;
  return [(d[0] * A.r[0] + d[1] * A.r[1] + d[2] * A.r[2]) / z, (d[0] * A.u[0] + d[1] * A.u[1] + d[2] * A.u[2]) / z];
}
// The kept points' middle bearing from the camera (radians): where the fit starts.
function middleBearing(C, pts) {
  let sx = 0, sz = 0;
  for (const p of pts) { const dx = p[0] - C[0], dz = p[2] - C[2], n = Math.hypot(dx, dz) || 1; sx += dx / n; sz += dz / n; }
  return Math.atan2(sx, sz);
}

export function fit(cam, keep, leave, upTo, want, says) {
  const C = cam.position, m = want.side, top = want.top, bottom = want.bottom, inside = 1 - 2 * m, most = Math.tan((WIDEST * RAD) / 2);
  const held = cam.tilt, ASPECT = aspectOf(cam);
  let yaw = middleBearing(C, keep), tilt = held, T = 0;
  for (let pass = 0; pass < PASSES; pass++) {
    const A = axes(yaw, tilt), K = keep.map((p) => onPlane(C, A, p));
    if (K.some((k) => k === null)) throw new Error(`[operator] ${says()}: what he keeps won't go in one frame (some of it is behind him)`);
    const xs = K.map((k) => k[0]), ys = K.map((k) => k[1]), a = Math.min(...xs), b = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys), mid = (a + b) / 2;
    // The left-out subjects, each on the side its middle is; its nearest point bounds that edge.
    const sides = (groups) => { const r = [], l = []; for (const g of groups) { const q = g.map((p) => onPlane(C, A, p)).filter(Boolean); if (!q.length) continue; const xs2 = q.map((k) => k[0]), c = xs2.reduce((s, x) => s + x, 0) / xs2.length; if (c > mid) r.push(Math.min(...xs2)); else l.push(Math.max(...xs2)); } return { r: r.length ? Math.min(...r) : null, l: l.length ? Math.max(...l) : null }; };
    const out = sides(leave), reach = sides(upTo);
    // Wide enough: across, tall enough, and no tighter than he'd take; wider to reach what he frames up to.
    T = Math.max(Math.tan((want.fov * RAD) / 2), (b - a) / (2 * inside), (hi - lo) / (2 * ASPECT * (1 - top - bottom)));
    let cx = mid;
    if (reach.r !== null && reach.l !== null) { T = Math.max(T, (reach.r - reach.l) / (2 * (1 + EDGE))); cx = (reach.r + reach.l) / 2; }
    else if (reach.r !== null) { T = Math.max(T, (reach.r - a) / (1 + inside + EDGE)); cx = reach.r - T * (1 + EDGE); }
    else if (reach.l !== null) { T = Math.max(T, (b - reach.l) / (1 + inside + EDGE)); cx = reach.l + T * (1 + EDGE); }
    if (T > most * (1 + 1e-9)) throw new Error(`[operator] ${says()}: what he keeps won't fit in his widest lens (${WIDEST} degrees)`);
    // What he leaves out stays out; what he keeps stays in.
    const R = Math.min(out.r ?? Infinity, reach.r ?? Infinity), L = Math.max(out.l ?? -Infinity, reach.l ?? -Infinity);
    cx = Math.max(Math.min(cx, R - T * (1 + EDGE)), L + T * (1 + EDGE));
    const keepLo = b - inside * T, keepHi = a + inside * T;
    if (pass === PASSES - 1 && (cx < keepLo - 1e-9 || cx > keepHi + 1e-9)) throw new Error(`[operator] ${says()}: he can't keep it all in and leave the rest out`);
    cx = Math.min(Math.max(cx, keepLo), keepHi);
    // Up and down: the lowest point at `feet`, or the tilt held; within the margins.
    const V = T * ASPECT, lowest = lo + V * (1 - 2 * bottom), highest = hi - V * (1 - 2 * top);
    // (The tilt held: where the aim across, at the tilt he holds, meets the picture plane.)
    const across = [0, 1, 2].map((i) => A.f[i] + cx * A.r[i]), yw = Math.atan2(across[0], across[2]), g = [Math.sin(yw) * Math.cos(held), Math.sin(held), Math.cos(yw) * Math.cos(held)];
    let cy = want.feet === undefined ? (g[0] * A.u[0] + g[1] * A.u[1] + g[2] * A.u[2]) / (g[0] * A.f[0] + g[1] * A.f[1] + g[2] * A.f[2]) : lo + V * (1 - 2 * want.feet);
    cy = Math.min(Math.max(cy, highest), lowest);
    // Aim there: the direction through (cx, cy) on the picture plane.
    const d = [0, 1, 2].map((i) => A.f[i] + cx * A.r[i] + cy * A.u[i]);
    yaw = Math.atan2(d[0], d[2]); tilt = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  }
  return { yaw: cam.yaw + Math.atan2(Math.sin(yaw - cam.yaw), Math.cos(yaw - cam.yaw)), tilt, fov: (2 * Math.atan(T)) / RAD };
}
