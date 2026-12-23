// His bends at decorating (scene decorating), planned one after another: each
// from the pose the last left him in to a new lean, hip height and right
// hand, taking as long as his limits make it (../reach.mjs bendTime), and
// where a bend under way has him at a given second.
//
//   bender(start) -> { bend(t0, to, hand, stance) -> t1, bends, bentAt() }
//     start, to: { hip, lean } (start with its `hand`); hand: a point, or a body's point
//     (b) -> [x, y, z] (lifting_body.mjs bodyAt); stance: { hips, heading }
//   bentAt(bends, s) -> { B, u }   the bend under way at second s, and how far through, eased
//   handOf(h, b) -> [x, y, z]      a hand, a point or a body's point, on body b

import { EASE } from "../../../world/milestones.mjs";
import { sub, len } from "../../../world/vectors.mjs";
import { bodyAt } from "../lifting_body.mjs";
import { bendTime } from "../reach.mjs";

export const handOf = (h, b) => (typeof h === "function" ? h(b) : h);

export function bender(start) {
  const bends = [];
  let pose = start, done = 0;
  const bend = (t0, to, hand, stance) => {
    const b0 = bodyAt(stance.hips, stance.heading, pose.lean, pose.hip), b1 = bodyAt(stance.hips, stance.heading, to.lean, to.hip);
    const t1 = t0 + bendTime(pose, to, len(sub(handOf(hand, b1), handOf(pose.hand, b0))));
    bends.push({ t0, t1, from: pose, to: { ...to, hand } });
    pose = { ...to, hand }; done = t1;
    return t1;
  };
  return { bend, bends, bentAt: () => done };
}

export function bentAt(bends, s) {
  let B = bends[0];
  for (const b of bends) if (s >= b.t0) B = b;
  return { B, u: s >= B.t1 ? 1 : s <= B.t0 ? 0 : EASE((s - B.t0) / (B.t1 - B.t0)) };
}
