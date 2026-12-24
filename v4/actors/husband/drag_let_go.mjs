// The drag's last phase (drag_plan.mjs): he lets go. His hand opens up off
// the netting (LET_GO), and the butt drops, the tree turning on its tip till
// it lies on the lawn (props/tree_drops.mjs: "the tree thumps down" as it
// lands). As it drops he turns on his feet to face it (Steve: "his body
// should twist so that he is square to the tree and facing the sidewalk"):
// the foot on the side he turns swings round, then the other closes beside
// it, his heading square to the tree's length, the tree before him. Then he
// takes his break: he straightens up, his arms hanging, looks at the dog and
// sighs a bit (his shoulders slump forward, SIGH, his antenna drooping). In the truck's
// frame, metres.
//
//   letsGo(last, tree, walked, emit)   last: the drag's last frame; tree: as it is there;
//                                      walked: metres so far; emit(frame) (steps 9 and 10)
//   SLUMP                              how far forward his shoulders slump as he sighs, radians

import { dropsOnTip } from "../../props/tree_drops.mjs";
import { ends } from "../../props/tree.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { swinging } from "../../world/footing.mjs";
import { turnTo, wrap } from "../../world/ground.mjs";
import { add } from "../../world/vectors.mjs";
import { bodyAt, feetBeside } from "./lifting_body.mjs";
import { DRAG_LEAN, hang, hangRight, elbowBack } from "./drag_stance.mjs";
import { TURN_STEP, LIFT } from "./footwork.mjs";

// Letting go takes a moment, seconds; his hands come down and he straightens up in STRAIGHTEN.
const LET_GO = 0.2, STRAIGHTEN = 0.6;
// At his break his eyes go to the dog (his direction's `looking`), a beat for them to find him (LOOK,
// seconds; his head turns at most poseRates' 3 radians a second: limits.mjs); then his sigh: his
// shoulders slump this far forward, radians, and his antenna droops this far (0 up .. 1 down), over
// SIGH seconds, and his break is done (the director's beat before the cut is the scene's `hold`).
const LOOK = 0.4, DROOP = 0.6, SIGH = 1.0;
export const SLUMP = 0.1;

// Square to the tree, facing it: the heading across its length toward it, from hips [x, z].
function squareTo(tree, hips) {
  const { base, tip } = ends(tree), a = Math.atan2(base[0] - tip[0], base[2] - tip[2]);
  const across = [hips[0] - tip[0], hips[1] - tip[2]], side = Math.sin(a) * across[1] - Math.cos(a) * across[0];
  // (Across the line from him: the tree to his left of its way from tip to base faces him to its right.)
  return wrap(side > 0 ? a + Math.PI / 2 : a - Math.PI / 2);
}

export function letsGo(last, tree, walked, emit) {
  const stand = { hips: last.hips, hip: last.hip, heading: last.heading, feet: last.feet };
  const drop = dropsOnTip(tree);
  // He turns from the moment he lets go: the foot on the side he turns first, then the other.
  const facing = turnTo(stand.heading, squareTo(tree, stand.hips)), goal = feetBeside(stand.hips, facing), first = facing > stand.heading ? 1 : 0;
  const halfway = [...stand.feet];
  halfway[first] = goal[first];
  const turned = LET_GO + 2 * TURN_STEP;
  let landed = false, sighFrom = null;
  const openHand = add(last.hands[1], [0, 0.1, 0]);
  for (let s = DT; !landed || sighFrom === null || s <= sighFrom + LOOK + SIGH; s += DT) {
    if (!landed && s > LET_GO) drop.step();
    const sounds = [];
    if (!landed && drop.landed()) { landed = true; sounds.push({ name: "the tree thumps down", at: drop.pivot, loud: false }); }
    if (sighFrom === null && landed && s >= turned && s >= LET_GO + STRAIGHTEN) sighFrom = s;
    tree = s > LET_GO ? drop.tree() : tree;
    // His feet: one step round, then the other, each TURN_STEP; his heading eased with them.
    const k = Math.max(0, Math.min(1, (s - LET_GO) / (2 * TURN_STEP))), heading = lerp(stand.heading, facing, EASE(k));
    const { feet, lift } = k < 0.5 ? swinging(stand.feet, halfway, first, EASE(k * 2), LIFT) : swinging(halfway, goal, 1 - first, EASE(k * 2 - 1), LIFT);
    const sigh = sighFrom === null ? 0 : EASE(Math.max(0, Math.min(1, (s - sighFrom - LOOK) / SIGH)));
    const u = EASE(Math.min(1, s / (LET_GO + STRAIGHTEN))), lean = lerp(DRAG_LEAN, 0, u) + SLUMP * sigh, body = bodyAt(stand.hips, heading, lean, stand.hip);
    // (His right hand comes down to hang at his right side, from his shoulder as it is now.)
    const hand = s <= LET_GO ? lerp(last.hands[1], openHand, EASE(s / LET_GO)) : lerp(openHand, hangRight(body), EASE(Math.min(1, (s - LET_GO) / STRAIGHTEN)));
    emit({ step: sighFrom === null ? 9 : 10, hips: stand.hips, hip: stand.hip, heading, feet, lean, lift, droop: DROOP * sigh, walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, s > LET_GO + STRAIGHTEN], tree, sounds });
  }
}
