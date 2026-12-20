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
//                           edge is (its time constant, seconds); `keep`,
//                           if given, names actors (["dog"]) he keeps in
//                           frame too, when they are outside: the left
//                           edge left of them, the right edge right of them,
//                           past the mark if need be
//
// The tilt: as he zooms in, he tilts down to keep the actors' feet (the
// husband's, and the dog's when he is outside) a fifth of the way up from
// the bottom of the frame.
//
// The left edge keeps the husband (and the tree, once it is out of the bed)
// in frame, with padding: a small margin, plus half the distance he has
// come toward the door (east) since he began framing. So as he walks to the
// house he walks toward the middle of the frame, and the truck slides out
// of it.

import { DT } from "../world/clock.mjs";
import { PLAN } from "../world/plan.mjs";
import { POSITION, ASPECT, bearing, below, halfHeight, lens } from "./tripod.mjs";
import { project } from "./projection.mjs";
import { HEIGHT } from "../actors/husband.mjs";
import { isOutdoors } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";

export const name = "operator";
const RAD = Math.PI / 180;
// Room left at each edge, as a share of the frame; how quickly the right
// edge closes on its mark (seconds, a time constant); his body's half width.
const MARGIN = 0.06, EASE = 1.5, HUSBAND_HALF_WIDTH = 0.5;
// His viewfinder, pixels (the frame's shape, ASPECT).
const VIEW = { W: 1600, H: 900 };
// The feet, as a share of the half height below the middle: a fifth of the
// way up from the bottom is 0.6 of the way down from the middle. When he
// needs the room, as low as 0.85 (under a tenth of the way up).
const FEET = 0.6, LOWEST_FEET = 0.85;
// The marks for the right edge: just past what he keeps in frame (with a
// margin), or just short of what he leaves out (the door, trim and all).
const MARKS = {
  "the cat": { at: [PLAN.spots.sill[0] + 0.4, PLAN.spots.sill[1]], keep: true },
  "the door": { at: [PLAN.door.b + 0.3, PLAN.F], keep: true },
  "short of the door": { at: [PLAN.door.a - 0.15, PLAN.F], keep: false, leaves: [PLAN.door.a - 0.1, PLAN.F] },
};
// (A mark that leaves something out names it, `leaves`: its outermost trim.)

export function start() {
  return { x: POSITION[0], z: POSITION[2], step: 0, mem: {}, cuedAt: null };
}

// What he keeps in frame, as points [x, z]: the husband's left side (and
// the tree's ends, once it is out of the bed), and the actors `keep` names,
// when outside (`others`: theirs alone).
function kept(world, keep = []) {
  const h = world.actors.husband, tr = world.tree, others = [];
  for (const n of keep) { const a = world.actors[n]; if (a && isOutdoors([a.x, a.z])) others.push([a.x - KEPT_HALF_WIDTH, a.z], [a.x + KEPT_HALF_WIDTH, a.z]); }
  const pts = [[h.x - HUSBAND_HALF_WIDTH, h.z], ...others];
  if (!tr.inBed) { const { base, tip } = ends(tr); pts.push([base[0], base[2]], [tip[0], tip[2]]); }
  return { pts, others };
}
// The one of them furthest left in the frame, and furthest right.
const leftmost = (pts) => pts.reduce((a, p) => (bearing(p) < bearing(a) ? p : a));
const rightmost = (pts) => pts.reduce((a, p) => (bearing(p) > bearing(a) ? p : a));
// Half the width he leaves for any other actor he keeps, metres.
const KEPT_HALF_WIDTH = 0.5;
// How much of his progress toward the door becomes padding.
const PADDING_PER_METRE = 0.5;

export const tasks = {
  frames(me, view, s) {
    const cam = view.world.camera, fov = cam.fov * RAD, margin = MARGIN * fov;
    const h = view.world.actors.husband, { pts, others } = kept(view.world, s.keep), p = leftmost(pts);
    me.fromX = me.fromX ?? h.x;
    const progress = Math.max(0, h.x - me.fromX);
    me.left = bearing([p[0] - PADDING_PER_METRE * progress, p[1]]) - margin;
    const m = MARKS[s.right], mark = bearing(m.at) + (m.keep ? margin : 0);
    me.right = me.right ?? cam.yaw + fov / 2;
    me.right += (mark - me.right) * (DT / (s.ease ?? EASE));
    // (The others he keeps stay in, past the mark if need be.)
    if (others.length) me.right = Math.max(me.right, bearing(rightmost(others)) + margin);
    // On its mark, as he sees it through the viewfinder (the head lags what
    // he asks of it): what he leaves out, out past the right edge; what he
    // keeps, in.
    const judged = m.keep ? m.at : m.leaves, seen = project(lens(cam), VIEW.W, VIEW.H).project([judged[0], 1, judged[1]]), past = seen === null || seen.x > VIEW.W;
    me.onMark = m.keep ? !past : past;
    const a = view.world.actors, feet = [[a.husband.x, a.husband.z]];
    if (isOutdoors([a.dog.x, a.dog.z])) feet.push([a.dog.x, a.dog.z]);
    const lowest = Math.max(...feet.map((p) => below(p)));
    // Tall enough, too, for the husband head to foot, his head no nearer the top
    // than a twentieth of the frame: first the feet go lower (down to
    // LOWEST_FEET); only if that isn't room enough does the frame widen,
    // to the left, so the right edge stays on its mark.
    const head = below([h.x, h.z], HEIGHT), span = lowest - head;
    let left = me.left, hh = halfHeight((me.right - left) / RAD);
    const feetAt = Math.max(FEET, Math.min(LOWEST_FEET, span / hh - 0.9));
    if (span / hh - 0.9 > LOWEST_FEET) { hh = span / (LOWEST_FEET + 0.9); left = me.right - 2 * Math.atan(Math.tan(hh) / ASPECT); }
    const fovDeg = (me.right - left) / RAD;
    return { frame: { yaw: (left + me.right) / 2, tilt: -(lowest - feetAt * halfHeight(fovDeg)), fov: fovDeg }, done: s.until ? s.until(view) : false };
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
