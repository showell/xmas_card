// What the operator keeps in frame as he frames (frames.mjs), as points [x, z]: the
// husband's left side (and the tree's ends, once it is out of the bed),
// and the actors a direction's `keep` names, when outside (`others`:
// theirs alone); and which of them is furthest left in the frame, and right.
//
//   kept(world, keep?) -> { pts, others }
//   leftmost(cam, pts), rightmost(cam, pts) -> [x, z]   by bearing from the camera

import { bearing } from "../tripod.mjs";
import { isOutdoors } from "../../world/places.mjs";
import { ends } from "../../props/tree.mjs";

// His body's half width; half the width he leaves for any other actor he keeps, metres.
const HUSBAND_HALF_WIDTH = 0.5, KEPT_HALF_WIDTH = 0.5;

export function kept(world, keep = []) {
  const h = world.actors.husband, tr = world.tree, others = [];
  for (const n of keep) { const a = world.actors[n]; if (a && isOutdoors([a.x, a.z])) others.push([a.x - KEPT_HALF_WIDTH, a.z], [a.x + KEPT_HALF_WIDTH, a.z]); }
  const pts = [[h.x - HUSBAND_HALF_WIDTH, h.z], ...others];
  if (!tr.inBed) { const { base, tip } = ends(tr); pts.push([base[0], base[2]], [tip[0], tip[2]]); }
  return { pts, others };
}
export const leftmost = (cam, pts) => pts.reduce((a, p) => (bearing(cam, p) < bearing(cam, a) ? p : a));
export const rightmost = (cam, pts) => pts.reduce((a, p) => (bearing(cam, p) > bearing(cam, a) ? p : a));
