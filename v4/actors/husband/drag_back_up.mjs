// The drag's second phase (drag_plan.mjs): pose 6. Holding the butt, he
// lifts it RAISE, so it comes up off the bed's end, then backs straight up
// BACK, two steps, front (left) foot first, his hand coming back to his
// right hip (drag_stance.mjs carryHand). The tree comes from his hand, its
// tip sliding on the ground (trailing_tree.mjs). In the truck's frame, metres.
//
//   backsUp(hold, END, emit) -> { tree, feet6, hips6 }
//     hold: takesHold's; END the bed's rear end; emit(frame) (step 7)

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { add } from "../../world/vectors.mjs";
import { bodyAt } from "./lifting_body.mjs";
import { LIFT } from "./footwork.mjs";
import { trailing } from "./trailing_tree.mjs";
import { DRAG_LEAN, carryHand, hipFor, hang, elbowBack } from "./drag_stance.mjs";
import { clearOfBed } from "./drag_clear.mjs";

// He lifts the butt this far before he draws it back, metres; he backs up this far with it, metres,
// in BACK_UP seconds (his two steps back no faster than he walks).
const RAISE = 0.25, BACK = 0.8, BACK_UP = 1.2;

export function backsUp({ feet5, hips5, hip5, lean5, gripAt, lying }, END, emit) {
  const feet6 = feet5.map(([x, z]) => [x, z - BACK]), hips6 = lerp(feet6[0], feet6[1], 0.5), hip6 = hipFor(hips6, feet6);
  const raised = add(gripAt, [0, RAISE, 0]);
  let tree = lying;
  const PULL = BACK_UP;
  for (let s = DT; s <= PULL + 1e-9; s += DT) {
    const k = s / PULL, k0 = EASE(Math.min(1, k * 2)), k1 = EASE(Math.max(0, k * 2 - 1)), u = EASE(k);
    const feet = [lerp(feet5[0], feet6[0], k0), lerp(feet5[1], feet6[1], k1)], lift = [LIFT * Math.sin(Math.PI * k0), LIFT * Math.sin(Math.PI * k1)];
    const hips = lerp(hips5, hips6, u), lean = lerp(lean5, DRAG_LEAN, u), hip = Math.min(lerp(hip5, hip6, u), hipFor(hips, feet));
    const b = bodyAt(hips, 0, lean, hip);
    // Up first, then back and down: the first third lifts, the rest draws it.
    const hand = k < 1 / 3 ? lerp(gripAt, raised, EASE(k * 3)) : lerp(raised, carryHand(hips, 0, lean, hip), EASE((k - 1 / 3) * 1.5));
    tree = trailing(tree, hand);
    clearOfBed(tree, END);
    emit({ step: 7, hips, hip, heading: 0, lean, feet, lift, walked: 0, shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), elbowBack(b)], hangs: [true, false], holds: true, tree });
  }
  return { tree, feet6, hips6 };
}
