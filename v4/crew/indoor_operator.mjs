// The camera operator indoors (scenes 2a and 2b), an actor of the crew
// like the arrival's (operator.mjs): he perceives the set, follows his own
// call sheet's cues, and says where his frame should be; the tripod's head
// moves smoothly toward it (tripod.mjs). Unhurried: he pans to keep what
// he is told to keep in frame, with room at each edge, and widens his lens
// only when it won't all fit. A cut puts up another set-up (`cuts to`).
//
//   name                       "operator"
//   start() -> me
//   tasks:
//     "keeps" { keep: [names], fov, tilt?, until? }   pans (and tilts) to hold the kept things,
//         each a name: an actor ("husband", "dog", "cat": his body, head to feet),
//         "tree" (its two ends), or a named spot (world/places.mjs SPOTS: "the stand");
//         at `fov` degrees, or wider if they won't fit (no wider than WIDEST); done when
//         `until(view)` holds, if given.
//     "cuts to" { to: () -> camera }  a new set-up (scenes/bring_in_marks.mjs CAMERAS); done at once
//   standing() -> { frame: null }    holds still

import { SPOTS } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";
import { HEIGHT } from "../actors/husband/size.mjs";

export const name = "operator";
const RAD = Math.PI / 180;
// Room at each edge, a share of the frame; the widest he goes, degrees; the frame's height over its width.
const MARGIN = 0.1, WIDEST = 88, ASPECT = 9 / 16;

export const start = () => ({ step: 0, mem: {}, cuedAt: null });

// The points to keep in frame for a name, [x, y, z].
function pointsOf(world, n) {
  const a = world.actors[n];
  if (a) { const top = n === "husband" ? HEIGHT : n === "dog" ? 0.6 : 0.35, y = a.y ?? 0; return [[a.x, y, a.z], [a.x, y + top, a.z]]; }
  if (n === "tree") { const e = ends(world.tree); return [e.base, e.tip]; }
  const s = SPOTS[n];
  if (s) return [[s[0], 0, s[1]], [s[0], 0.4, s[1]]];
  throw new Error(`[operator] keeps nothing called "${n}"`);
}
const wrapNear = (a, ref) => a + 2 * Math.PI * Math.round((ref - a) / (2 * Math.PI));

export const tasks = {
  keeps(me, view, s) {
    const cam = view.world.camera, C = cam.position;
    const pts = s.keep.flatMap((n) => pointsOf(view.world, n));
    const yaws = pts.map((p) => wrapNear(Math.atan2(p[0] - C[0], p[2] - C[2]), cam.yaw));
    const pitches = pts.map((p) => Math.atan2(p[1] - C[1], Math.hypot(p[0] - C[0], p[2] - C[2])));
    const lo = Math.min(...yaws), hi = Math.max(...yaws), across = (hi - lo) / (1 - 2 * MARGIN);
    const fov = Math.min(WIDEST, Math.max(s.fov, across / RAD));
    const half = Math.atan(Math.tan((fov * RAD) / 2) * ASPECT), plo = Math.min(...pitches), phi = Math.max(...pitches);
    // Tilted to hold them all top to bottom; at the set-up's tilt, if it already does.
    let tilt = s.tilt ?? cam.tilt;
    if (phi > tilt + half * (1 - 2 * MARGIN)) tilt = phi - half * (1 - 2 * MARGIN);
    if (plo < tilt - half * (1 - 2 * MARGIN)) tilt = plo + half * (1 - 2 * MARGIN);
    return { frame: { yaw: (lo + hi) / 2, tilt, fov }, done: s.until ? s.until(view) : false };
  },
  "cuts to"(me, view, s) {
    return { cut: s.to(), frame: null, done: true, keep: true };
  },
};

export const standing = () => ({ frame: null });
