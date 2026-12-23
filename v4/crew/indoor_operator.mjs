// The camera operator indoors (scene entering-house), an actor of the crew like the
// arrival's (operator.mjs): he perceives the set, follows his own call
// sheet's cues, and says where his frame should be; the tripod's head
// moves smoothly toward it (tripod.mjs). Unhurried: he pans to keep what
// he is told to keep in frame, with room at each edge, and widens his lens
// only when it won't all fit, side to side or top to bottom. What he is told to keep once it is in the
// scene (`also`: the pets) he keeps from the moment it is in his frame,
// in the room with him.
//
//   name                       "operator"
//   start() -> me
//   tasks:
//     "keeps" { keep: [names], also?: [names], fov, tilt?, until? }   pans (and tilts) to hold the kept things,
//         each a name: an actor ("husband", "dog", "cat": his body, head to feet),
//         "tree" (its two ends), or a named spot (world/places.mjs SPOTS: "the stand");
//         at `fov` degrees, or wider if they won't fit (no wider than WIDEST); done when
//         `until(view)` holds, if given. Each of `also` joins them while it is in the
//         camera's room and in its frame (seen: once kept, it stays in frame).
//   standing() -> { frame: null }    holds still

import { SPOTS } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";
import { HEIGHT } from "../actors/husband/size.mjs";
import { roomAt } from "../world/places.mjs";
import { lens } from "./tripod.mjs";
import { project } from "./projection.mjs";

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
// Seen: in the camera's room, and some of it in the frame.
function seen(world, n) {
  const cam = world.camera, C = cam.position, pts = pointsOf(world, n), p = project(lens(cam), 1600, 900);
  if (roomAt([pts[0][0], pts[0][2]]) !== roomAt([C[0], C[2]])) return false;
  return pts.some((q) => { const s = p.project(q); return s && s.x >= 0 && s.x <= 1600 && s.y >= 0 && s.y <= 900; });
}
const wrapNear = (a, ref) => a + 2 * Math.PI * Math.round((ref - a) / (2 * Math.PI));

export const tasks = {
  keeps(me, view, s) {
    const cam = view.world.camera, C = cam.position;
    const names = [...s.keep, ...(s.also ?? []).filter((n) => seen(view.world, n))];
    const pts = names.flatMap((n) => pointsOf(view.world, n));
    const yaws = pts.map((p) => wrapNear(Math.atan2(p[0] - C[0], p[2] - C[2]), cam.yaw));
    const pitches = pts.map((p) => Math.atan2(p[1] - C[1], Math.hypot(p[0] - C[0], p[2] - C[2])));
    const lo = Math.min(...yaws), hi = Math.max(...yaws), across = (hi - lo) / (1 - 2 * MARGIN);
    const plo = Math.min(...pitches), phi = Math.max(...pitches);
    // Wide enough across for them side to side, and tall enough top to bottom (the frame's
    // height is ASPECT of its width, in tangents).
    const tall = (2 * Math.atan(Math.tan((phi - plo) / (1 - 2 * MARGIN) / 2) / ASPECT)) / RAD;
    const fov = Math.min(WIDEST, Math.max(s.fov, across / RAD, tall));
    const half = Math.atan(Math.tan((fov * RAD) / 2) * ASPECT);
    // Tilted to hold them all top to bottom; at the set-up's tilt, if it already does.
    let tilt = s.tilt ?? cam.tilt;
    if (phi > tilt + half * (1 - 2 * MARGIN)) tilt = phi - half * (1 - 2 * MARGIN);
    if (plo < tilt - half * (1 - 2 * MARGIN)) tilt = plo + half * (1 - 2 * MARGIN);
    return { frame: { yaw: (lo + hi) / 2, tilt, fov }, done: s.until ? s.until(view) : false };
  },
};

export const standing = () => ({ frame: null });
