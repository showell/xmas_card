// The cat's food tin: a short can with a pull-tab lid. Held, it is where her
// hand has it; tipped, its mouth turns down over the bowl and the food
// drops out of it (props/food.mjs). Its lid, peeled off by its tab, is a
// thin disk; set down, it lies flat. Metres and radians.
//
//   tin: { at [x, y, z] (its middle), tilt (radians from upright, toward `toward`), toward (a
//          heading), open, flight? (falling: world/flight.mjs, `onto` where it comes to rest) } or
//          null, thrown away (fallen into the bin)
//   lid: { at [x, y, z] (its middle), flat (lying on what it is set on), flight? } or null, the same
//   step(world)                 one frame of the tin's and the lid's fall: into the bin, gone
//   RADIUS, HEIGHT              the tin's
//   inHand(hand) -> [x, y, z]   the tin's middle, held upright by its rim in a hand at `hand`
//                               (her hand just over its top, so it sets down with her forearm clear)
//   GRIP                        how far under her hand its middle hangs
//   mouthOf(tin) -> [x, y, z]   the middle of its open end
//   onTop(tin) -> [x, y, z]     its lid's middle, on it, upright
//   paint(ctx, cam, tin), paintLid(ctx, cam, lid)
//   hull(tin) -> box, lidHull(lid) -> box

import { box } from "../world/boxes.mjs";
import { stepFlight } from "../world/flight.mjs";
import { screenPoly, fillPoly, convexHull } from "../draw/polygons.mjs";

export const RADIUS = 0.042, HEIGHT = 0.04;
const SIDE = "#c7ccd1", LABEL = "#3f7f5f", LID = "#dfe3e6", OPEN = "#94563a";

// Its axis, up its middle toward its open end, tipped `tilt` toward `toward`.
const axis = (t) => [Math.sin(t.tilt) * Math.sin(t.toward), Math.cos(t.tilt), Math.sin(t.tilt) * Math.cos(t.toward)];
const along = (p, a, d) => [p[0] + a[0] * d, p[1] + a[1] * d, p[2] + a[2] * d];
export const GRIP = 0.035;
export const inHand = (hand) => [hand[0], hand[1] - GRIP, hand[2]];
export const mouthOf = (t) => along(t.at, axis(t), HEIGHT / 2);
export const onTop = (t) => along(t.at, axis(t), HEIGHT / 2 + 0.002);

// A ring of the tin's at its middle `c`, square to its axis `a`.
function ringAt(c, a, r, n = 14) {
  const ref = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [a[1] * ref[2] - a[2] * ref[1], a[2] * ref[0] - a[0] * ref[2], a[0] * ref[1] - a[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((v) => v / un);
  const w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return [0, 1, 2].map((k) => c[k] + (u[k] * Math.cos(t) + w[k] * Math.sin(t)) * r); });
}

export function paint(ctx, cam, t) {
  const a = axis(t), top = along(t.at, a, HEIGHT / 2), bottom = along(t.at, a, -HEIGHT / 2);
  const pts = [...ringAt(top, a, RADIUS), ...ringAt(bottom, a, RADIUS)].map((p) => cam.project(p));
  if (pts.some((p) => !p)) return;
  fillPoly(ctx, convexHull(pts), SIDE, "rgba(0,0,0,0.35)");
  const band = [...ringAt(along(t.at, a, 0.006), a, RADIUS * 1.001), ...ringAt(along(t.at, a, -0.01), a, RADIUS * 1.001)].map((p) => cam.project(p));
  if (band.every(Boolean)) fillPoly(ctx, convexHull(band), LABEL);
  // Its open end, if it faces the camera: the food in it (open), or its lid.
  const toCam = [cam.C[0] - top[0], cam.C[1] - top[1], cam.C[2] - top[2]];
  if (toCam[0] * a[0] + toCam[1] * a[1] + toCam[2] * a[2] > 0) { const e = screenPoly(cam, ringAt(top, a, RADIUS * 0.92)); if (e) fillPoly(ctx, e, t.open ? OPEN : LID); }
}

export function paintLid(ctx, cam, l) {
  const e = screenPoly(cam, ringAt(l.at, [0, 1, 0], RADIUS));
  if (e) fillPoly(ctx, e, LID, "rgba(0,0,0,0.35)");
}

const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// (Its own box, tipped as it is: along its axis, and square to it.)
export function hull(t) {
  const a = axis(t), s = [Math.cos(t.toward), 0, -Math.sin(t.toward)], w = [a[1] * s[2] - a[2] * s[1], a[2] * s[0] - a[0] * s[2], a[0] * s[1] - a[1] * s[0]];
  return box(t.at, [s, a, w], [RADIUS, HEIGHT / 2, RADIUS]);
}
export const lidHull = (l) => box(l.at, AXES, [RADIUS, 0.003, RADIUS]);

// Falling, each goes on its own momentum and gravity; once at rest, in the bin, it is gone.
export function step(world) {
  for (const k of ["tin", "lid"]) {
    const t = world[k];
    if (!t?.flight) continue;
    const w = { x: t.at[0], y: t.at[1], z: t.at[2], flight: { ...t.flight } };
    stepFlight(w);
    world[k] = w.flight ? { ...t, at: [w.x, w.y, w.z], flight: w.flight } : null;
  }
}
