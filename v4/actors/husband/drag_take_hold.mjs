// The drag's first phase (drag_plan.mjs): he steps in and takes the tree by
// its butt. Pose 5: his feet as in the pull's reach, a hand's breadth
// further from the tree, facing the truck; his right hand on the netting's
// top GRIP from the butt, leaned as little as that needs. He steps in from
// where he let go (slide_off_plan.mjs pose 4), right foot (behind) then
// left, each lifted, his right hand up and over the tree to the grip, and
// takes hold (GRAB). In the truck's frame, metres.
//
//   takesHold(pull, off, emit) -> { feet5, hips5, hip5, lean5, gripAt, lying }
//     emit(frame): each frame, as drag_plan.mjs lists them (step 6)

import { radiusOf, pointAt } from "../../props/tree.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { add, mul } from "../../world/vectors.mjs";
import { ON_TOP, bodyAt } from "./lifting_body.mjs";
import { LIFT } from "./footwork.mjs";
import { GRIP } from "./trailing_tree.mjs";
import { hipFor, leanTo, hang, elbowBack, outward } from "./drag_stance.mjs";

// Stepping in takes 2 STEP_IN, seconds; taking hold, GRAB.
const STEP_IN = 0.6, GRAB = 0.25;

export function takesHold(pull, off, emit) {
  const rel = off.poses[1], lying = off.tree.at(off.drop[off.drop.length - 1]);
  const [L1, R1] = pull.poses[0].feet, wide = 0.1, feet5 = [[L1[0] - wide, L1[1]], [R1[0] - wide, R1[1]]];
  const hips5 = lerp(feet5[0], feet5[1], 0.5), hip5 = hipFor(hips5, feet5);
  const n = [-Math.sin(lying.heading) * Math.sin(lying.pitch), Math.cos(lying.pitch), -Math.cos(lying.heading) * Math.sin(lying.pitch)];
  const gripAt = add(pointAt(lying, GRIP), mul(n, radiusOf(GRIP) + ON_TOP)), lean5 = leanTo(gripAt, hips5, 0, hip5);

  // He steps in: right foot (behind) then left, each lifted, his heading to the truck's, his right hand
  // from where it let go up and over the tree to the grip.
  const fromFeet = rel.feet, fromHips = [rel.hips[0], rel.hips[2]], fromHand = rel.hands[1];
  for (let s = 0; s < 2 * STEP_IN; s += DT) {
    const k = s / (2 * STEP_IN), u = EASE(k), k0 = EASE(Math.min(1, k * 2)), k1 = EASE(Math.max(0, k * 2 - 1));
    const feet = [lerp(fromFeet[0], feet5[0], k1), lerp(fromFeet[1], feet5[1], k0)], lift = [LIFT * Math.sin(Math.PI * k1), LIFT * Math.sin(Math.PI * k0)];
    const hips = lerp(fromHips, hips5, u), heading = lerp(rel.heading, 0, u), lean = lerp(rel.lean, lean5, u), hip = Math.min(lerp(rel.hips[1], hip5, u), hipFor(hips, feet));
    const b = bodyAt(hips, heading, lean, hip), hand = add(lerp(fromHand, gripAt, u), [0, 0.15 * Math.sin(Math.PI * u), 0]);
    emit({ step: 6, hips, hip, heading, lean, feet, lift, walked: 0, shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), outward(b)], hangs: [true, false], tree: lying });
  }
  const b5 = bodyAt(hips5, 0, lean5, hip5);
  for (let s = 0; s < GRAB; s += DT) emit({ step: 6, hips: hips5, hip: hip5, heading: 0, lean: lean5, feet: feet5, lift: [0, 0], walked: 0, shoulders: b5.shoulders, hands: [hang(b5), gripAt], bends: [elbowBack(b5), outward(b5)], hangs: [true, false], holds: true, tree: lying });
  return { feet5, hips5, hip5, lean5, gripAt, lying };
}
