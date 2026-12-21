// His arms through his routine for the tree (tree_routine.mjs), frame by
// frame: from hanging (as the rig hangs them in this pose) to pose 1 as his
// last foot lands, then pose to pose; dragging, where the drag plan puts
// them. Each frame his hand goes where the motion puts it (a hand that
// hangs in both poses hangs from his shoulder as it is now), and his elbow
// is solved from his shoulder as it is now, with the arm's two lengths,
// bent the way the poses either side bend it (lifting_body.mjs `bent`):
// so the arm is whole in every frame.
//
//   armsInto(pose, body, at)   writes his hands' pose numbers (hands 1; h0x .. h1elbow, his
//                              units in his own frame) into `pose`
//     at: { t, parked(point), his(point), df (the drag's frame, or null), A, B, u (the
//           poses either side and the eased share between), reach (0 hanging .. 1 in the
//           poses), lifting(i) (0 .. 1: arm i lifted up and over, ARC at most) }

import { rig } from "../../draw/robot/rig.mjs";
import { robotPose } from "../../draw/figures.mjs";
import { lerp } from "../../world/milestones.mjs";
import { add, sub, mid } from "../../world/vectors.mjs";
import { PHYSIQUE, bent } from "./lifting_body.mjs";
import { SCALE } from "./size.mjs";

// Reaching in, his hands go up and over what is in their way, this much at the middle, metres.
const ARC = 0.35;
const ARM = ((PHYSIQUE.upper + PHYSIQUE.fore) * SCALE) / 100;
// A hand no further from its shoulder than the arm reaches (a hair short of straight).
function within(S, H) { const d = sub(H, S), n = Math.hypot(...d), most = ARM * 0.999; return n <= most ? H : add(S, d.map((v) => (v * most) / n)); }

export function armsInto(pose, body, { t, parked, his, df, A, B, u, reach, lifting }) {
  const still = { ...body, speed: 0, pose: { ...pose } }, hung = rig(still, robotPose("husband", still, SCALE), SCALE).arms;
  pose.hands = 1;
  for (const i of [0, 1]) {
    if (df) {
      // Dragging: his hand where the plan puts it (a hanging hand from his shoulder as it is now), his
      // elbow the way the plan bends it. The tree was placed from that hand, so it must be in reach.
      const S = hung[i].shoulder, toHand = df.hangs[i] ? add(S, sub(parked(df.hands[i]), parked(df.shoulders[i]))) : parked(df.hands[i]);
      const hand = within(S, toHand);
      if (df.holds && i === 1 && Math.hypot(...sub(hand, toHand)) > 0.01) throw new Error(`[tree routine] at ${t.toFixed(2)} s his hand is ${Math.hypot(...sub(hand, toHand)).toFixed(2)} m short of the tree it holds`);
      const elbow = bent(S, hand, sub(parked(df.bends[i]), parked([0, 0, 0])));
      const [hf, hu, hs] = his(hand), [ef, eu, es] = his(elbow);
      Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
      continue;
    }
    const S = hung[i].shoulder, bendOf = (P) => sub(parked(P.elbows[i]), mid(parked(P.shoulders[i]), parked(P.hands[i])));
    const hangs = A.hangs?.[i] && B.hangs?.[i];
    const toHand = hangs ? add(S, lerp(sub(parked(A.hands[i]), parked(A.shoulders[i])), sub(parked(B.hands[i]), parked(B.shoulders[i])), u)) : parked(lerp(A.hands[i], B.hands[i], u));
    const arc = [0, ARC * lifting(i), 0];
    const hand = add(lerp(hung[i].hand, toHand, reach), arc);
    const way = lerp(sub(hung[i].elbow, mid(S, hung[i].hand)), lerp(bendOf(A), bendOf(B), u), reach);
    const elbow = bent(S, within(S, hand), way);
    const [hf, hu, hs] = his(within(S, hand)), [ef, eu, es] = his(elbow);
    Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
  }
}
