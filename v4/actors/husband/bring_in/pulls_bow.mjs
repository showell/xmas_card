// He pulls the bow, standing clear (he has learned): beside the tree's
// middle, facing it, his right hand goes to the bow on top of the bundle
// (REACH), takes the rope's end, and yanks it back toward him as he steps
// back (PULL): at the end of the yank, his hand well clear, the bow comes undone, the rope goes slack and the tree
// springs open (props/tree_springs.mjs), and he steps back once more as
// it does, his hand dropping the rope's end. Metres, in the world.
//
//   bowOf(tree) -> [x, y, z]            the bow, on top of the bundle's middle
//   pullsBow(from, back, step) -> frames, as drag_plan.mjs lists them (`step` each)
//     from: the last frame, standing beside the tree's middle facing it; back: [x, z] the
//     way he steps back (a unit vector). The frame the bow comes undone carries the
//     event "the bow comes undone" and `springs`: the tree, let go, springs open.

import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { add, mul } from "../../../world/vectors.mjs";
import { radiusOf, pointAt, TREE_HALF } from "../../../props/tree.mjs";
import { bodyAt, ON_TOP, FOOT } from "../lifting_body.mjs";
import { LIFT } from "../footwork.mjs";
import { swinging } from "../../../world/footing.mjs";
import { hang, hangRight, elbowBack, outward } from "../drag_stance.mjs";

// His hand to the bow, seconds; the pull; the step back after it, and how far each step goes, metres.
const REACH = 0.4, PULL = 0.35, AFTER = 0.4, STEP = 0.32;
// His yank on the rope's end draws his hand this far back before the bow gives, metres.
const YANK = 0.5;
const LEAN = 0.35;

export const bowOf = (tree) => add(pointAt(tree, TREE_HALF), [0, radiusOf(TREE_HALF, tree) + ON_TOP, 0]);

export function pullsBow(from, back, step) {
  const out = [], bow = bowOf(from.tree), start = from.hands[1];
  const frame = (hips, feet, lift, lean, hand, hangs, extra = {}) => {
    const b = bodyAt(hips, from.heading, lean, from.hip);
    out.push({ ...from, step, hips, feet, lift, lean, shoulders: b.shoulders, hands: [hang(b), hand(b)], bends: [elbowBack(b), outward(b)], hangs: [true, hangs], holds: false, ...extra });
  };
  for (let s = DT; s <= REACH + 1e-9; s += DT) { const u = EASE(s / REACH); frame(from.hips, from.feet, [0, 0], lerp(0, LEAN, u), () => lerp(start, bow, u), false); }
  // The pull: his hand back toward him, his front foot (the right) stepping back first.
  const step1 = (k, feet0) => { const f = [...feet0]; f[k] = add(f[k], mul(back, STEP)); return f; };
  const hips1 = add(from.hips, mul(back, STEP / 2)), feet1 = step1(1, from.feet), pulled = add(bow, [back[0] * YANK, 0.15, back[1] * YANK]);
  const n = Math.round(PULL / DT);
  for (let k = 1; k <= n; k++) {
    const s = k * DT, u = EASE(s / PULL), extra = {};
    if (k === n) { extra.springs = true; extra.events = [{ name: "the bow comes undone" }]; }
    const f = swinging(from.feet, feet1, 1, u, LIFT);
    frame(lerp(from.hips, hips1, u), f.feet, f.lift, lerp(LEAN, 0.15, u), () => lerp(bow, pulled, u), false, extra);
  }
  // The other foot follows, and he is a step further back; his hand drops the rope's end.
  const hips2 = add(hips1, mul(back, STEP / 2)), feet2 = [add(from.feet[0], mul(back, STEP)), feet1[1]];
  for (let s = DT; s <= AFTER + 1e-9; s += DT) {
    const u = EASE(s / AFTER);
    const f = swinging([from.feet[0], feet1[1]], feet2, 0, u, LIFT);
    frame(lerp(hips1, hips2, u), f.feet, f.lift, lerp(0.15, 0, u), (b) => lerp(pulled, hangRight(b), u), s >= AFTER - 1e-9);
  }
  return out;
}
