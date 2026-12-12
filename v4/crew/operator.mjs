// Cameraman #1, on the tripod (tripod.mjs). He works like an actor: he
// perceives the set every frame (he hears the truck stop; he sees the dog
// come out the door), follows his call sheet's cues, and chooses where the
// frame's edges should go; the tripod's head moves smoothly toward them.
// Left and right are the viewer's.
//
// What he knows how to do:
//   holds the wide          (standing) the establishing wide, unmoving
//   frames, right: <mark>   the left edge on the husband, the right edge
//                           easing toward the mark: "the cat" (just past
//                           him on the sill) or "the door" (just past its
//                           right jamb; the door never leaves the frame)
//
// The tilt: as he zooms in, he tilts down to keep the actors' feet (the
// husband's, and the dog's when he is outside) a fifth of the way up from
// the bottom of the frame.
//
// The left edge: it starts on the husband. When he moves left it keeps him
// in; when he moves right (toward the house) it follows at half his pace,
// reacting to him, so he walks toward the middle of the frame and the
// truck slides out of it.

import { DT } from "../world/body.mjs";
import { PLAN } from "../world/plan.mjs";
import { POSITION, bearing, below, halfHeight } from "./tripod.mjs";
import { isOutdoors } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";

export const name = "operator";
const RAD = Math.PI / 180;
// Room left at each edge, as a share of the frame; how quickly the right
// edge closes on its mark (seconds, a time constant); his body's half width.
const MARGIN = 0.06, EASE = 1.5, HALF_WIDTH = 0.5;
// The feet, as a share of the half height below the middle: a fifth of the
// way up from the bottom is 0.6 of the way down from the middle.
const FEET = 0.6;
// The marks for the right edge, just past each.
const MARKS = {
  "the cat": [PLAN.spots.sill[0] + 0.4, PLAN.spots.sill[1]],
  "the door": [PLAN.door.b + 0.3, PLAN.F],
};

export function start() {
  return { x: POSITION[0], z: POSITION[2], step: 0, mem: {}, cuedAt: null };
}

// How far left the husband reaches: his body, and the tree once it is out of the bed.
function leftmost(world) {
  const h = world.actors.husband, tr = world.tree;
  const pts = [[h.x - HALF_WIDTH, h.z]];
  if (!tr.inBed) { const { base, tip } = ends(tr); pts.push([base[0], base[2]], [tip[0], tip[2]]); }
  return Math.min(...pts.map(bearing));
}

export const tasks = {
  frames(me, view, s) {
    const cam = view.world.camera, fov = cam.fov * RAD, margin = MARGIN * fov;
    const he = leftmost(view.world);
    if (me.left === undefined) me.left = he - margin;
    else if (he - margin < me.left) me.left = he - margin;
    else if (he > me.lastHe) me.left += 0.5 * (he - me.lastHe);
    me.lastHe = he;
    const mark = bearing(MARKS[s.right]) + margin;
    me.right = me.right ?? cam.yaw + fov / 2;
    me.right += (mark - me.right) * (DT / EASE);
    const fovDeg = (me.right - me.left) / RAD;
    const a = view.world.actors, feet = [[a.husband.x, a.husband.z]];
    if (isOutdoors([a.dog.x, a.dog.z])) feet.push([a.dog.x, a.dog.z]);
    const lowest = Math.max(...feet.map(below));
    return { frame: { yaw: (me.left + me.right) / 2, tilt: -(lowest - FEET * halfHeight(fovDeg)), fov: fovDeg }, done: s.until ? s.until(view) : false };
  },
};

export function standing() {
  return { frame: null };
}
// He starts rolling once the truck reaches the middle of his frame, so the
// movie never opens on an empty street. `lens` is the camera projected.
export function rolling(frame, lens) {
  const t = frame.truck, mid = [t.x - Math.sin(t.heading), 1.0, t.z - Math.cos(t.heading)];
  const p = lens.project(mid);
  return p !== null && p.x <= lens.W / 2;
}
