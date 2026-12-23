// Cameraman #1, on the tripod (tripod.mjs). He works like an actor: he
// perceives the set every frame (he hears the truck stop; he sees the dog
// come out the door), follows his call sheet's cues, and chooses where the
// frame's edges should go; the tripod's head moves smoothly toward them.
// Left and right are the viewer's. Edges and bearings are headings from
// the camera (radians, 0 north, +pi/2 east), so left is the smaller.
//
//   name                       "operator"
//   start() -> me              his state at "action"; `me.onMark`: the
//                              frame's right edge has come to its mark
//   tasks.frames(me, view, s) -> { frame: { yaw, tilt (radians),
//                              fov (degrees) }, done }   s the direction
//                              { right (a mark, below), ease?, keep?, until?(view) }
//   standing() -> { frame: null }   no target: the tripod keeps its rates
//   rolling(frame, cam) -> boolean  whether the movie has started rolling
//                              at this stored frame (below)
//
// What he knows how to do:
//   holds the wide          (standing) the establishing wide, unmoving
//   frames, right: <mark>   the left edge on the husband, the right edge
//                           easing toward the mark: "the cat" (just past
//                           him on the sill) or "the door" (just past its
//                           right jamb), or "short of the door" (just
//                           left of it and its trim, to leave it out);
//                           `ease`, if given, is how unhurried the right
//                           edge is (its time constant, seconds; 0: on the
//                           mark at once, the head's own easing the whole
//                           move, tripod.mjs LIMITS); `keep`,
//                           if given, names actors (["dog"]) he keeps in
//                           frame too, when they are outside: the left
//                           edge left of them, the right edge right of them,
//                           past the mark if need be
//
// The tilt and the zoom: tall enough for the actors' feet and the husband's
// head (fits_height.mjs). What he keeps in frame is kept.mjs's; the right
// edge's marks, marks.mjs's.
//
// The left edge keeps the husband (and the tree, once it is out of the bed)
// in frame, with padding: a small margin, plus half the distance he has
// come toward the door (east) since he began framing. So as he walks to the
// house he walks toward the middle of the frame, and the truck slides out
// of it.

import { DT } from "../world/clock.mjs";
import { POSITION, bearing, below, lens } from "./tripod.mjs";
import { project } from "./projection.mjs";
import { kept, leftmost, rightmost } from "./kept.mjs";
import { MARKS } from "./marks.mjs";
import { fitsHeight } from "./fits_height.mjs";

export const name = "operator";
const RAD = Math.PI / 180;
// Room left at each edge, as a share of the frame; how quickly the right
// edge closes on its mark (seconds, a time constant).
const MARGIN = 0.06, EASE = 1.5;
// His viewfinder, pixels (the frame's shape, tripod.mjs ASPECT).
const VIEW = { W: 1600, H: 900 };
// How much of his progress toward the door becomes padding.
const PADDING_PER_METRE = 0.5;

// Where a point a metre up meets the frame's right edge, as a heading: the
// edge isn't a heading (yaw + half the field of view) for a point above or
// below the frame's middle once the camera tilts; it lies `edgeShift` off
// that (radians). Solved through the lens (crew/projection.mjs's pinhole):
// the point's offset from the yaw, d, where its image is at the edge:
// sin d cos e = tan h (cos e cos t cos d + sin e sin t), e its elevation, t the tilt, h half the
// field of view. So a mark is placed as it is judged, through the lens, at any height of camera.
function edgeShift(cam, p) {
  const e = -below(p, 1), t = cam.tilt, h = (cam.fov * RAD) / 2, A = Math.cos(e), B = Math.tan(h) * Math.cos(e) * Math.cos(t), C = Math.tan(h) * Math.sin(e) * Math.sin(t);
  const d = Math.asin(C / Math.hypot(A, B)) + Math.atan2(B, A);
  return h - d;
}

export function start() {
  return { x: POSITION[0], z: POSITION[2], step: 0, mem: {}, cuedAt: null };
}

export const tasks = {
  frames(me, view, s) {
    const cam = view.world.camera, fov = cam.fov * RAD, margin = MARGIN * fov;
    const h = view.world.actors.husband, { pts, others } = kept(view.world, s.keep), p = leftmost(pts);
    me.fromX = me.fromX ?? h.x;
    const progress = Math.max(0, h.x - me.fromX);
    me.left = bearing([p[0] - PADDING_PER_METRE * progress, p[1]]) - margin;
    const m = MARKS[s.right], mark = bearing(m.at) + edgeShift(cam, m.at) + (m.keep ? margin : 0);
    me.right = me.right ?? cam.yaw + fov / 2;
    me.right = s.ease === 0 ? mark : me.right + (mark - me.right) * (DT / (s.ease ?? EASE));
    // (The others he keeps stay in, past the mark if need be.)
    if (others.length) me.right = Math.max(me.right, bearing(rightmost(others)) + margin);
    // On its mark, as he sees it through the viewfinder (the head lags what
    // he asks of it): what he leaves out, out past the right edge; what he
    // keeps, in.
    const judged = m.keep ? m.at : m.leaves, seen = project(lens(cam), VIEW.W, VIEW.H).project([judged[0], 1, judged[1]]), past = seen === null || seen.x > VIEW.W;
    me.onMark = m.keep ? !past : past;
    return { frame: fitsHeight(view.world, me.left, me.right), done: s.until ? s.until(view) : false };
  },
};

export function standing() {
  return { frame: null };
}
// He starts rolling once the truck's middle (a metre behind its place, a
// metre up) is in view at or left of the middle of his frame, so the movie
// never opens on an empty street. `cam` is the camera already projected
// (crew/projection.mjs project), not tripod.mjs's unprojected lens.
export function rolling(frame, cam) {
  const t = frame.truck, mid = [t.x - Math.sin(t.heading), 1.0, t.z - Math.cos(t.heading)];
  const p = cam.project(mid);
  return p !== null && p.x <= cam.W / 2;
}
