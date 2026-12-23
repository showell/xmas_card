// He pulls the bow off the tree, standing clear (he has learned): from
// beside the tree's middle, facing it, he steps in with his right foot and
// bends down (DOWN), the least that brings his right hand to the bow on top
// of the bundle, low on the floor (../reach.mjs bendFor); takes its
// rope's end (GRIP: his hand on it, `grips`, so in his reach: routine_arms.mjs), and yanks it, straightening and stepping back (PULL): at the
// end of the yank, his hand well clear, the bow comes undone and off in his
// hand, the rope goes slack and the tree springs open
// (props/tree_springs.mjs). As his other foot follows him back, he tosses
// the bow aside (TOSS): his hand swings out to his right and lets it go, to
// land on the floor TOSS_TO out to his right (world/flight.mjs leap); his
// hand drops (DROP). Metres, in the world.
//
//   bowOf(tree) -> [x, y, z]            where his hand takes the bow: on its knot (props/bow.mjs)
//   pullsBow(from, back, step) -> frames, as drag_plan.mjs lists them (`step` each)
//     from: the last frame, standing beside the tree's middle facing it; back: [x, z] the
//     way he steps back (a unit vector). Each frame from the yank on carries `bow`, the
//     bow where it is (props/bow.mjs: its rope's end in his hand, off the tree in it, let
//     go). The frame the bow comes undone carries the event "the bow comes undone" and
//     `springs`: the tree, let go, springs open; the frame he lets it go, its flight.

import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { add, mul } from "../../../world/vectors.mjs";
import { leap } from "../../../world/flight.mjs";
import { knotOf } from "../../../props/bow.mjs";
import { bodyAt, ON_TOP, HIP } from "../lifting_body.mjs";
import { bendFor } from "../reach.mjs";
import { LIFT } from "../footwork.mjs";
import { swinging } from "../../../world/footing.mjs";
import { hang, hangRight, elbowBack, outward } from "../drag_stance.mjs";

// Seconds: down to the bow; taking hold of it; the yank; the toss, his other foot following; his hand dropping.
const DOWN = 0.6, GRIP = 0.15, PULL = 0.45, TOSS = 0.35, DROP = 0.3;
// Down to it: his right foot's step in, metres.
const IN = 0.25;
// Each step back, metres; his yank draws his hand this far back before the bow gives.
const STEP = 0.32, YANK = 0.5;
// The toss: he lets it go out to his right (RELEASE: metres right of his right shoulder, and
// below it), going up at TOSS_UP m/s, to land TOSS_TO right of his hips.
const RELEASE = [0.35, -0.35], TOSS_UP = 1.2, TOSS_TO = 1.1;

export const bowOf = (tree) => add(knotOf(tree), [0, ON_TOP, 0]);

export function pullsBow(from, back, step) {
  const out = [], bow = bowOf(from.tree), knot = knotOf(from.tree), start = from.hands[1];
  const frame = (hips, hip, feet, lift, lean, hand, hangs, extra = {}) => {
    const b = bodyAt(hips, from.heading, lean, hip), h = hand(b);
    out.push({ ...from, step, hips, hip, feet, lift, lean, shoulders: b.shoulders, hands: [hang(b), h], bends: [elbowBack(b), outward(b)], hangs: [true, hangs], holds: false, ...extra(h) });
    return b;
  };
  const none = () => ({});
  // Down to it: his right foot a step in, his hips lowered, leaning, his hand to the bow.
  const fwd = [Math.sin(from.heading), Math.cos(from.heading)];
  const hipsIn = add(from.hips, mul(fwd, IN)), feetIn = [from.feet[0], add(from.feet[1], mul(fwd, IN))];
  const { hip: LOW, lean } = bendFor(hipsIn, from.heading, feetIn, bow, 1);
  const n0 = Math.round(DOWN / DT);
  for (let k = 1; k <= n0; k++) {
    const u = EASE(k / n0), f = swinging(from.feet, feetIn, 1, u, LIFT);
    frame(lerp(from.hips, hipsIn, u), lerp(from.hip, LOW, u), f.feet, f.lift, lerp(from.lean, lean, u), () => lerp(start, bow, u), false, k === n0 ? () => ({ grips: true }) : none);
  }
  for (let s = DT; s <= GRIP + 1e-9; s += DT) frame(hipsIn, LOW, feetIn, [0, 0], lean, () => bow, false, () => ({ grips: true }));
  // The yank: up and back, his right foot stepping back past where it stood; the bow's rope
  // drawn out to his hand till the bow gives.
  const hips1 = add(from.hips, mul(back, STEP / 2)), feet1 = [from.feet[0], add(from.feet[1], mul(back, STEP))], pulled = add(bow, [back[0] * YANK, 0.15, back[1] * YANK]);
  const n1 = Math.round(PULL / DT);
  for (let k = 1; k <= n1; k++) {
    const u = EASE(k / n1), f = swinging(feetIn, feet1, 1, u, LIFT), last = k === n1;
    frame(lerp(hipsIn, hips1, u), lerp(LOW, HIP, u), f.feet, f.lift, lerp(lean, 0.15, u), () => lerp(bow, pulled, u), false, (h) => (last
      ? { springs: true, events: [{ name: "the bow comes undone" }], bow: { x: h[0], y: h[1], z: h[2] } }
      : { bow: { x: h[0], y: h[1], z: h[2], tied: true } }));
  }
  // The toss: his other foot follows him back as his hand swings out to his right, quicker
  // and quicker, and lets the bow go, to land TOSS_TO right of where his hips end.
  const hips2 = add(hips1, mul(back, STEP / 2)), feet2 = [add(from.feet[0], mul(back, STEP)), feet1[1]];
  const end = bodyAt(hips2, from.heading, 0, HIP), letGo = add(end.shoulders[1], add(mul(end.right, RELEASE[0]), [0, RELEASE[1], 0]));
  const lands = add(end.hips, mul(end.right, TOSS_TO)), fly = leap([letGo[0], letGo[2]], letGo[1], [lands[0], lands[2]], TOSS_UP);
  const n2 = Math.round(TOSS / DT);
  for (let k = 1; k <= n2; k++) {
    const u = EASE(k / n2), s = (k / n2) ** 2, f = swinging([from.feet[0], feet1[1]], feet2, 0, u, LIFT), last = k === n2;
    frame(lerp(hips1, hips2, u), HIP, f.feet, f.lift, lerp(0.15, 0, u), () => lerp(pulled, letGo, s), false, (h) => (last
      ? { bow: { x: h[0], y: h[1], z: h[2], flight: fly, heading: Math.atan2(fly.vx, fly.vz) } }
      : { bow: { x: h[0], y: h[1], z: h[2] } }));
  }
  // His hand drops to his side.
  const n3 = Math.round(DROP / DT);
  for (let k = 1; k <= n3; k++) {
    const u = EASE(k / n3);
    frame(hips2, HIP, feet2, [0, 0], 0, (b) => lerp(letGo, hangRight(b), u), k === n3, none);
  }
  return out;
}
