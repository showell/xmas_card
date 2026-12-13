// What his body may not do, one home for the tests (tests/tree_hoist.test.mjs)
// and his rehearsals (world/rehearse.mjs): ask a hand past his arm's reach;
// hold the tree with an arm folded into his armpit; press an arm into the
// bundle deeper than it gives (SQUASH, or HOOK under a hooked arm). Metres.
//
//   ARM                                   his arm's reach, shoulder to hand
//   reachFault(h, tree) -> string | null  the first such fault this frame
//   armInBundleFault(h, tree) -> string | null

import { rig, FOREARM_REACH } from "../../draw/robot/rig.mjs";
import { robotPose } from "../../draw/figures.mjs";
import { SIZE as ROBOT } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { SQUASH, HOOK } from "./hands.mjs";
import { LENGTH, radiusOf, pointAt } from "../../props/tree.mjs";
import { stationNearest } from "../../props/tree_carry.mjs";

const M = SCALE / 100;
// His arm's reach, his forearm extended as far as it goes (draw/robot/rig.mjs FOREARM_REACH).
export const ARM = (ROBOT.upper + ROBOT.fore * FOREARM_REACH - 0.5) * M;
const drawn = (h) => rig(h, robotPose("husband", h, SCALE), SCALE);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const len = (v) => Math.hypot(...v);
// How far a point is outside the bundle (negative inside).
const outside = (tree, p) => { const st = Math.max(0, Math.min(LENGTH, stationNearest(tree, p))); return len(sub(p, pointAt(tree, st))) - radiusOf(st); };

export function reachFault(h, tree) {
  if (h.pose.hands !== 1) return null;
  const R = drawn(h);
  for (const [i, arm] of R.arms.entries()) {
    if (h.pose[`h${i}free`] >= 1) continue;
    const d = len(sub(R.upper(h.pose[`h${i}x`], -h.pose[`h${i}y`], h.pose[`h${i}s`]), arm.shoulder));
    if (d > ARM + 1e-6) return `a hand is asked for ${d.toFixed(3)} m from its shoulder`;
    if (tree.held === "husband" && d < 0.35 * ARM) return `an arm is folded to ${d.toFixed(3)} m`;
  }
  return null;
}

export function armInBundleFault(h, tree) {
  if (tree.held !== "husband") return null;
  for (const [i, arm] of drawn(h).arms.entries()) {
    if (h.pose[`h${i}free`] > 0) continue;
    for (const [a, b] of [[arm.shoulder, arm.elbow], [arm.elbow, arm.hand]]) for (let k = 0.1; k < 0.85; k += 0.1) {
      const p = a.map((v, j) => v + (b[j] - v) * k), o = outside(tree, p);
      const give = (h.pose[`h${i}w`] ?? 0) > 0 ? HOOK : SQUASH;
      if (o < -give - 1e-9) return `an arm is ${(-o).toFixed(3)} m inside the bundle`;
    }
  }
  return null;
}
