// The drag's last phase (drag_plan.mjs): he lets go. His hand opens up off
// the netting (LET_GO), and the butt drops, the tree turning on its tip till
// it lies on the lawn (props/tree_drops.mjs: "the tree thumps down" as it
// lands); then he straightens up and takes his break (BREAK), his arms
// hanging. In the truck's frame, metres.
//
//   letsGo(last, tree, walked, emit)   last: the drag's last frame; tree: as it is there;
//                                      walked: metres so far; emit(frame) (steps 9 and 10)

import { dropsOnTip } from "../../props/tree_drops.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { add } from "../../world/vectors.mjs";
import { bodyAt } from "./lifting_body.mjs";
import { DRAG_LEAN, hang, hangRight, elbowBack } from "./drag_stance.mjs";

// Letting go takes a moment; he takes his break this long, seconds.
const LET_GO = 0.2, BREAK = 1.5;

export function letsGo(last, tree, walked, emit) {
  const stand = { hips: last.hips, hip: last.hip, heading: last.heading, feet: last.feet };
  const drop = dropsOnTip(tree);
  let landed = false;
  const openHand = add(last.hands[1], [0, 0.1, 0]);
  for (let s = DT; !landed || s <= LET_GO + 0.6 + BREAK; s += DT) {
    if (!landed && s > LET_GO) drop.step();
    const sounds = [];
    if (!landed && drop.landed()) { landed = true; sounds.push({ name: "the tree thumps down", at: drop.pivot, loud: false }); }
    tree = s > LET_GO ? drop.tree() : tree;
    const u = EASE(Math.min(1, s / (LET_GO + 0.6))), lean = lerp(DRAG_LEAN, 0, u), body = bodyAt(stand.hips, stand.heading, lean, stand.hip);
    // (His right hand comes down to hang at his right side, from his shoulder as it is now.)
    const hand = s <= LET_GO ? lerp(last.hands[1], openHand, EASE(s / LET_GO)) : lerp(openHand, hangRight(body), EASE(Math.min(1, (s - LET_GO) / 0.6)));
    emit({ step: s <= LET_GO ? 9 : 10, ...stand, lean, lift: [0, 0], walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, s > LET_GO + 0.6], tree, sounds });
  }
}
