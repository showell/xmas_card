// Dragging the tree by its butt along a way, anywhere (scene truck-arrival's drag
// round the truck is drag_along.mjs, in the truck's frame): he goes forward
// (Steve: "humans don't side-step well") on whole steps along `way` (his
// hips' points [x, z]), each a heavy DRAG_STEP, his right hand behind his
// right shoulder (drag_stance.mjs), the tree trailing from it with its tip
// on the ground (trailing_tree.mjs). Given `enough(tree)`, he stops at the
// first whole step where it holds. Metres, in the world.
//
//   dragWay(from, way, enough?, step, check?, edges?) -> frames, as drag_plan.mjs lists them (`step` each)
//     from: { hips [x, z], heading, feet, tree, walked?, was? } where he starts, the tree trailing
//     (`was`, his hips the frame before, if not where he stands); check(tree, hips, feet), if given,
//     throws where a frame breaks a scene's rule (scene truck-arrival's: clear of the truck, drag_clear.mjs);
//     edges, if given, the wall edges he steers the tree past (trailing_tree.mjs steered)

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { sub, len } from "../../world/vectors.mjs";
import { HIP, bodyAt } from "./lifting_body.mjs";
import { LIFT } from "./footwork.mjs";
import { trailing, steered } from "./trailing_tree.mjs";
import { DRAG_LEAN, carryHand, hipFor, hang, elbowBack } from "./drag_stance.mjs";
import { walkAlong, cut } from "./walk_along.mjs";

// Dragging, a step takes this long, seconds (the tree is heavy; as on the lawn).
export const DRAG_STEP = 0.42;

function along(from, way, step, check, edges) {
  const walk = walkAlong(way, { hips: from.hips, heading: from.heading, feet: from.feet }, 1, DRAG_STEP), { states } = walk, out = [];
  let walked = from.walked ?? 0, tr = from.tree, was = from.was ?? from.hips;
  for (let s = DT; s <= walk.seconds + 1e-9; s += DT) {
    const i = Math.min(states.length - 2, Math.floor(s / DRAG_STEP - 1e-9)), u = Math.min(1, s / DRAG_STEP - i);
    const a = states[i], b = states[i + 1], e = EASE(u), swing = b.foot;
    const feet = [...a.feet], lift = [0, 0];
    feet[swing] = lerp(a.feet[swing], b.feet[swing], e); lift[swing] = LIFT * Math.sin(Math.PI * e);
    const hips = lerp(a.hips, b.hips, u), heading = lerp(a.heading, b.heading, e), hip = Math.min(HIP, hipFor(hips, feet));
    walked += len(sub(hips, was)); was = hips;
    const body = bodyAt(hips, heading, DRAG_LEAN, hip), hand = carryHand(hips, heading, DRAG_LEAN, hip);
    tr = edges ? steered(tr, hand, edges) : trailing(tr, hand);
    check?.(tr, hips, feet);
    out.push({ step, hips, hip, heading, lean: DRAG_LEAN, feet, lift, walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, false], holds: true, tree: tr });
  }
  return out;
}

export function dragWay(from, way, enough, step, check, edges) {
  let dragged = along(from, way, step, check, edges);
  if (!enough) return dragged;
  const k = dragged.findIndex((f) => enough(f.tree, f));
  if (k < 0) throw new Error("[drag] dragged all the way, it is never enough");
  // Cut short where it first holds, and on a little further till it holds where his last step lands.
  for (let s = dragged[k].walked - (from.walked ?? 0); ; s += 0.05) {
    dragged = along(from, cut(way, s), step, check, edges);
    const last = dragged[dragged.length - 1];
    if (enough(last.tree, last)) return dragged;
    if (s > 50) throw new Error("[drag] it never holds where a step lands");
  }
}
