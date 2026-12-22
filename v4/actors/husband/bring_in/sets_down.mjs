// He sets the tree down: dragging, he opens his hand off the netting
// (LET_GO), and the butt drops, the tree turning on its tip till it lies on
// the floor (props/tree_drops.mjs: "the tree thumps down" as it lands), its
// butt sliding a little toward him as it flattens; so as he lets go he
// steps on, half a step (ON), his right foot then his left, clear of it,
// straightening up, his arms coming to hang. Metres, in the world.
//
//   setsDown(last, step) -> frames, as drag_plan.mjs lists them (`step` each)
//     last: the drag's last frame

import { dropsOnTip } from "../../../props/tree_drops.mjs";
import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { add, mul } from "../../../world/vectors.mjs";
import { bodyAt } from "../lifting_body.mjs";
import { LIFT } from "../footwork.mjs";
import { DRAG_LEAN, hang, hangRight, elbowBack } from "../drag_stance.mjs";

// Letting go, seconds; the step on and straightening up after it; how far he steps on, metres.
const LET_GO = 0.2, UP = 0.5, ON = 0.3;

export function setsDown(last, step) {
  const out = [], drop = dropsOnTip(last.tree), open = add(last.hands[1], [0, 0.1, 0]);
  const fwd = [Math.sin(last.heading), Math.cos(last.heading)], on = mul(fwd, ON);
  const hips1 = add(last.hips, on), feet1 = last.feet.map((f) => add(f, on));
  let tree = last.tree, landed = false;
  for (let s = DT; !landed || s <= LET_GO + UP + 1e-9; s += DT) {
    if (s > LET_GO && !landed) drop.step();
    const sounds = [];
    if (s > LET_GO && !landed && drop.landed()) { landed = true; sounds.push({ name: "the tree thumps down", at: drop.pivot, loud: false }); }
    if (s > LET_GO) tree = { ...drop.tree(), resting: landed };
    // The step on: his right foot (by the butt) first, then his left, each lifted.
    const k = Math.min(1, s / (LET_GO + UP)), kr = EASE(Math.min(1, k * 2)), kl = EASE(Math.max(0, k * 2 - 1));
    const hips = lerp(last.hips, hips1, EASE(k)), feet = [lerp(last.feet[0], feet1[0], kl), lerp(last.feet[1], feet1[1], kr)], lift = [LIFT * Math.sin(Math.PI * kl), LIFT * Math.sin(Math.PI * kr)];
    const u = EASE(Math.min(1, Math.max(0, s - LET_GO) / UP)), lean = lerp(DRAG_LEAN, 0, u), body = bodyAt(hips, last.heading, lean, last.hip);
    const hand = s <= LET_GO ? lerp(last.hands[1], open, EASE(s / LET_GO)) : lerp(add(open, [on[0] * k, 0, on[1] * k]), hangRight(body), u);
    out.push({ ...last, step, hips, feet, lift, lean, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, s > LET_GO + UP], holds: false, moves: true, tree, sounds });
  }
  return out;
}
