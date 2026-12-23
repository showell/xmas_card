// The operator's edges (operator.mjs): the left edge on the husband, the
// right edge easing toward a mark the scene gives him (`right`, its
// marks: scenes/truck_arrival_marks.mjs RIGHT_EDGE), from any tripod.
//
//   frames(me, view, s) -> { frame: { yaw, tilt (radians), fov (degrees) }, done }
//     s, the direction: { right: { at, keep, leaves? }, ease?, keep?, until?(view) }
//     right   just past what he keeps in frame (`keep`, with a margin), or just short of what
//             he leaves out (`leaves`: its outermost trim); places [x, z], metres
//     ease    if given, how unhurried the right edge is (its time constant, seconds; 0: on the
//             mark at once, the head's own easing the whole move, tripod.mjs LIMITS)
//     keep    if given, names actors (["dog"]) he keeps in frame too, when they are outside:
//             the left edge left of them, the right edge right of them, past the mark if need be
//   me.onMark   the right edge has come to its mark, as he sees it through the viewfinder
//
// The tilt and the zoom: tall enough for the actors' feet and the husband's
// head (fits_height.mjs). What he keeps in frame is kept.mjs's.
//
// The left edge keeps the husband (and the tree, once it is out of the bed)
// in frame, with padding: a small margin, plus half the distance he has
// come toward the door (east) since he began framing. So as he walks to the
// house he walks toward the middle of the frame, and the truck slides out
// of it.

import { DT } from "../../world/clock.mjs";
import { bearing, below, lens } from "../tripod.mjs";
import { project } from "../projection.mjs";
import { kept, leftmost, rightmost } from "./kept.mjs";
import { fitsHeight } from "./fits_height.mjs";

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
  const e = -below(cam, p, 1), t = cam.tilt, h = (cam.fov * RAD) / 2, A = Math.cos(e), B = Math.tan(h) * Math.cos(e) * Math.cos(t), C = Math.tan(h) * Math.sin(e) * Math.sin(t);
  const d = Math.asin(C / Math.hypot(A, B)) + Math.atan2(B, A);
  return h - d;
}

export function frames(me, view, s) {
  const cam = view.world.camera, fov = cam.fov * RAD, margin = MARGIN * fov;
  const h = view.world.actors.husband, { pts, others } = kept(view.world, s.keep), p = leftmost(cam, pts);
  me.fromX = me.fromX ?? h.x;
  const progress = Math.max(0, h.x - me.fromX);
  me.left = bearing(cam, [p[0] - PADDING_PER_METRE * progress, p[1]]) - margin;
  const m = s.right, mark = bearing(cam, m.at) + edgeShift(cam, m.at) + (m.keep ? margin : 0);
  me.right = me.right ?? cam.yaw + fov / 2;
  me.right = s.ease === 0 ? mark : me.right + (mark - me.right) * (DT / (s.ease ?? EASE));
  // (The others he keeps stay in, past the mark if need be.)
  if (others.length) me.right = Math.max(me.right, bearing(cam, rightmost(cam, others)) + margin);
  // On its mark, as he sees it through the viewfinder (the head lags what
  // he asks of it): what he leaves out, out past the right edge; what he
  // keeps, in.
  const judged = m.keep ? m.at : m.leaves, seen = project(lens(cam), VIEW.W, VIEW.H).project([judged[0], 1, judged[1]]), past = seen === null || seen.x > VIEW.W;
  me.onMark = m.keep ? !past : past;
  return { frame: fitsHeight(view.world, me.left, me.right), done: s.until ? s.until(view) : false };
}
