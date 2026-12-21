// The drag's third phase (drag_plan.mjs): he turns and goes forward
// (Steve: "humans don't side-step well"), east behind the truck, close
// behind it (his feet CLEAR of it, and BY more), till he is ROUND past its
// right side, then for the spot `toward`, where the tree's middle,
// trailing, would come to lie (his hand a tree's half and his reach behind
// it short of his hips); the tree trailing behind him with its tip on the
// ground. In the scene the dog lies further back (scenes/arrival.mjs), and
// this keeps the way clear of him. He sets off for that line on the slant,
// reaching it SLANT east of where he turned. Given `enough(tree)`, he stops
// at the first whole step where it holds. In the truck's frame, metres.
//
//   dragsAlong(back, lastHips, toward, enough, END) -> frames (step 8), as drag_plan.mjs lists them
//     back: backsUp's; lastHips: his hips at its last frame

import { TREE_HALF } from "../../props/tree.mjs";
import { CLEAR } from "../../props/truck.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { add, sub, mul, len } from "../../world/vectors.mjs";
import { FOOT, HIP, bodyAt } from "./lifting_body.mjs";
import { LIFT } from "./footwork.mjs";
import { GRIP, trailing } from "./trailing_tree.mjs";
import { BEHIND, DRAG_LEAN, carryHand, hipFor, hang, elbowBack } from "./drag_stance.mjs";
import { clearOfTruck } from "./drag_clear.mjs";
import { walkAlong, cut } from "./walk_along.mjs";

// Dragging, a step takes this long, seconds (the tree is heavy).
const DRAG_STEP = 0.42;
// Metres: see above.
const ROUND = 1.6, BY = 0.15, SLANT = 1.0;

export function dragsAlong({ tree, feet6, hips6 }, lastHips, toward, enough, END) {
  const line = END - CLEAR - FOOT - BY, onto = [hips6[0] + SLANT, line], east = [HALF_WIDTH + ROUND, line], dir = sub(toward, east), d = len(dir), unitDir = mul(dir, 1 / d);
  const way = [hips6, onto, east, add(toward, mul(unitDir, TREE_HALF - GRIP + BEHIND))];
  const from = tree;
  // The drag along `path` (points [x, z], his hips'), as frames.
  const dragAlong = (path) => {
    const walk = walkAlong(path, { hips: hips6, heading: 0, feet: feet6 }, 1, DRAG_STEP), { states } = walk, out = [];
    let walked = 0, tr = from, was = lastHips;
    for (let s = DT; s <= walk.seconds + 1e-9; s += DT) {
      const i = Math.min(states.length - 2, Math.floor(s / DRAG_STEP - 1e-9)), u = Math.min(1, s / DRAG_STEP - i);
      const a = states[i], b = states[i + 1], e = EASE(u), swing = b.foot;
      const feet = [...a.feet], lift = [0, 0];
      feet[swing] = lerp(a.feet[swing], b.feet[swing], e); lift[swing] = LIFT * Math.sin(Math.PI * e);
      const hips = lerp(a.hips, b.hips, u), heading = lerp(a.heading, b.heading, e), hip = Math.min(HIP, hipFor(hips, feet));
      walked += len(sub(hips, was)); was = hips;
      const body = bodyAt(hips, heading, DRAG_LEAN, hip), hand = carryHand(hips, heading, DRAG_LEAN, hip);
      tr = trailing(tr, hand);
      clearOfTruck(tr, hips, feet, END);
      out.push({ step: 8, hips, hip, heading, lean: DRAG_LEAN, feet, lift, walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, false], holds: true, tree: tr });
    }
    return out;
  };
  let dragged = dragAlong(way);
  if (enough) {
    const k = dragged.findIndex((f) => enough(f.tree));
    if (k < 0) throw new Error("[drag plan] dragged all the way, it is never enough");
    // Cut short where it first holds, and on a little further till it holds where his last step lands.
    for (let s = dragged[k].walked; ; s += 0.05) { dragged = dragAlong(cut(way, s)); if (enough(dragged[dragged.length - 1].tree)) break; }
  }
  return dragged;
}
