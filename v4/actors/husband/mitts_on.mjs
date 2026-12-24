// He takes the mitts and puts them on (scene the-oven, Steve 12-24): from where he stands, his breath
// caught, he turns square to her, stepping in on the line from her through the mitts, and
// takes both at once from her hands; he tucks the one in his right hand under his left arm, holds the
// other out before him by its fingers in his left, and works his right hand into it, missing the cuff
// the first time ("somewhat clumsy, because it's not something that he regularly does"); then, the
// mitt on, he pulls the tucked one out from under his arm, holds it so in his mitted right, and works
// his left hand in. Planned whole (plan_frames.mjs), each move at a pace for fiddly handwork, not his
// hurry; his face as it was (put out, from the steam: opens_oven.mjs). Metres and seconds, in the world.
//
//   takesMitts(f, mitts, her, eyes) -> { seconds, frames, at(t), onHands }
//     onHands: [left, right], the mitt (its `i`) each hand wears at the end
//   wornOn(mitt, b, hand, side) -> mitt   a mitt on hand `side` (0 left, 1 right) at `hand`, his body b
//     f his frame as he stands; mitts the world's, in her hands; her [x, z]; eyes [x, y, z] (hers)
//     frames' `mitts`: the two, as he has them ({ i, ...mitt }, owner "husband"), from his taking them;
//     events: "he takes the mitts", "he puts on a mitt", "his mitts are on"

import { add, sub, mul, len } from "../../world/vectors.mjs";
import { lerp } from "../../world/milestones.mjs";
import { headingTo, wrap } from "../../world/ground.mjs";
import { HIP, feetBeside, right3 } from "./lifting_body.mjs";
import { walkingAt } from "./walk_to.mjs";
import { planFrames } from "./plan_frames.mjs";

// His steps turning to her, seconds; how far from the mitts' middle his hips come, metres.
const STEP = 0.3, NEAR = 0.5;
// How long after he takes them her hands are on them still, letting go, seconds.
const SHARED = 0.4;
// Each move's time, seconds: reaching for them; his fingers closing; to his chest; the tuck; to the
// cuff (missing it), back off it, and in; to the tucked one, out with it, to the cuff, in; his hands
// up before him, ready; the beat after.
const T = { reach: 0.55, grip: 0.12, chest: 0.35, tuck: 0.4, miss: 0.3, off: 0.18, into: 0.4, fetch: 0.35, pull: 0.35, cuff: 0.3, in2: 0.4, ready: 0.4, beat: 0.8 };
// Where things are on his body (b: lifting_body.mjs bodyAt): under his left arm, the tucked mitt; before
// his chest, left and right, where he holds a mitt out to work a hand into it.
const under = (b) => add(b.shoulders[0], add(mul(b.forward, 0.06), add(mul(b.right, 0.1), [0, -0.24, 0])));
const before = (side) => (b) => add(b.shoulders[side], add(mul(b.forward, 0.38), add(mul(b.right, side ? -0.16 : 0.16), [0, -0.38, 0])));
// Ready, the mitts on: both hands up before him, a little apart, his elbows down at his sides.
const ready = (side) => (b) => add(b.shoulders[side], add(mul(b.forward, 0.38), add(mul(b.right, side ? -0.06 : 0.06), [0, -0.45, 0])));
// (And low before his belly, his left out of the way while his right fetches the tucked one.)
const waist = (b) => add(b.shoulders[0], add(mul(b.forward, 0.3), add(mul(b.right, 0.05), [0, -0.5, 0])));
// A mitt held out by its fingers, its cuff toward the other hand: `side` the hand that holds it.
const unit = (v) => mul(v, 1 / (len(v) || 1));
const UP = [0, 1, 0];
const crossUp = (v) => unit([v[2], 0, -v[0]]);

export function takesMitts(f, mitts, her, eyes) {
  // Square to her, near enough the mitts' middle, on the line from her through them; the mitt on his
  // right to his right hand.
  const M = mul(add(mitts[0].at, mitts[1].at), 0.5), back = unit([M[0] - her[0], 0, M[2] - her[1]]);
  const hips = [M[0] + back[0] * NEAR, M[2] + back[2] * NEAR], h1 = f.heading + wrap(headingTo(hips, her) - f.heading);
  const r = right3(h1), onRight = mitts.map((m) => (m.at[0] - hips[0]) * r[0] + (m.at[2] - hips[1]) * r[2]);
  const R = onRight[0] > onRight[1] ? 0 : 1, L = 1 - R, grip = (m) => add(m.at, [0, 0.05, 0]);
  const feet = feetBeside(hips, h1), mid = lerp(f.hips, hips, 0.5);
  const walks = [{ t0: 0, states: [{ hips: f.hips, heading: f.heading, feet: f.feet, foot: 1 }, { hips: mid, heading: lerp(f.heading, h1, 0.6), feet: [feet[0], f.feet[1]], foot: 0 }, { hips, heading: h1, feet, foot: 1 }] }];
  // The times of each move, one after another.
  let t = 0;
  const next = (d) => { const a = t; t += d; return [a, t]; };
  const [r0, r1] = next(T.reach), took = r1 + T.grip; t = took;
  const [c0, c1] = next(T.chest), [k0, k1] = next(T.tuck), [m0, m1] = next(T.miss), [o0, o1] = next(T.off), [i0, i1] = next(T.into);
  const [f0, f1] = next(T.fetch), [p0, p1] = next(T.pull), [u0, u1] = next(T.cuff), [j0, j1] = next(T.in2), [e0, e1] = next(T.ready), end = e1 + T.beat;
  // Each mitt, held, as he holds it at second s (b his body, hands [left, right]).
  const flat = (i, hand) => ({ ...mitts[i], at: add(hand, [0, -0.05, 0]), held: true, owner: "husband", along: undefined, across: undefined });
  // Held out by its fingers in hand `side`, its cuff toward the other hand.
  const heldOut = (i, b, hand, side) => { const along = side ? b.right : mul(b.right, -1); return { ...mitts[i], at: sub(hand, mul(along, 0.08)), held: true, owner: "husband", along: mul(along, 1), across: UP }; };
  const tucked = (i, b) => ({ ...mitts[i], at: under(b), held: true, owner: "husband", along: [0, -1, 0], across: b.forward });
  // On a hand: its fingers out past the hand, along the forearm's way (from the shoulder, near enough).
  // (Just on, it lies as it was held, and comes round to his forearm's way.)
  const worn = (i, b, hand, side, since, s) => {
    const k = Math.min(1, (s - since) / 0.3), held = side ? mul(b.right, -1) : b.right, along = unit(lerp(held, unit(sub(hand, b.shoulders[side])), k));
    return { ...mitts[i], at: add(hand, mul(along, 0.06)), held: true, owner: "husband", along, across: crossUp(along) };
  };
  // Sliding a hand into a mitt held out: the mitt stays, jiggling a little, as the hand goes in.
  const jiggle = (s, a, z) => (s > a && s < z ? 0.015 * Math.sin((s - a) * 40) : 0);
  // (Her hands on them still as he takes them, till they are clear: both of theirs, for the painter's
  // order, as she offered them: draw/cover_order.mjs.)
  const both = (m) => ({ ...m, owner: ["wife", "husband"] });
  const mittsOf = (s, b, [lh, rh]) => {
    if (s < took) return null;
    if (s < took + SHARED) return mittsHeld(s, b, [lh, rh]).map(both);
    return mittsHeld(s, b, [lh, rh]);
  };
  const mittsHeld = (s, b, [lh, rh]) => {
    const out = [];
    // The one he tucks (R, from his right hand): in his hand, tucked, then fetched out in his mitted
    // right and held out, then on his left.
    out[R] = s < c1 ? flat(R, rh) : s < k1 ? (s < k0 + T.tuck * 0.6 ? flat(R, rh) : tucked(R, b)) : s < f1 ? tucked(R, b) : s < j1 ? heldOut(R, b, rh, 1) : worn(R, b, lh, 0, j1, s);
    // The other (L, in his left): held out, his right hand worked in, then on his right.
    out[L] = s < c1 ? flat(L, lh) : s < i1 ? { ...heldOut(L, b, lh, 0), at: add(heldOut(L, b, lh, 0).at, [0, jiggle(s, i0, i1), 0]) } : worn(L, b, rh, 1, i1, s);
    return out.map((m, i) => ({ ...m, i }));
  };
  // His hands' moves: { t0, t1, from, to } with both hands, his bend upright but for a little lean to
  // reach.
  const pose = (left, hand, lean = 0.08, elbows) => ({ hip: HIP, lean, left, hand, elbows });
  const standing = { hip: f.hip, lean: f.lean, hand: f.hands[1], left: f.hands[0] };
  // The cuff of the mitt held out for hand `side`, and how far in that hand goes.
  const cuffOf = (side) => (b) => add(before(1 - side)(b), mul(b.right, side ? 0.2 : -0.2));
  const into = (side) => (b) => add(before(1 - side)(b), mul(b.right, side ? 0.06 : -0.06));
  const missed = (b) => add(cuffOf(1)(b), [0, 0.09, 0.0]);
  // (His left elbow down at his side, pinning the tucked mitt; lifted off it to let it go.)
  const pin = (b) => [add(mul(b.forward, -0.15), [0, -0.8, 0]), null], lift = (b) => [add(mul(b.right, -0.6), [0, 0, 0]), null];
  // (His left hand low out of the way, its elbow out and down.)
  const low = (b) => [add(mul(b.right, -0.5), [0, -0.5, 0]), null];
  const bends = [
    { t0: r0, t1: r1, from: standing, to: pose(grip(mitts[L]), grip(mitts[R]), 0.12) },
    { t0: c0, t1: c1, from: pose(grip(mitts[L]), grip(mitts[R]), 0.12), to: pose(before(0), before(1)) },
    { t0: k0, t1: k1, from: pose(before(0), before(1)), to: pose(before(0), under, 0.08, pin) },
    { t0: m0, t1: m1, from: pose(before(0), under, 0.08, pin), to: pose(before(0), missed, 0.08, pin) },
    { t0: o0, t1: o1, from: pose(before(0), missed, 0.08, pin), to: pose(before(0), (b) => add(cuffOf(1)(b), mul(b.right, 0.05)), 0.08, pin) },
    { t0: i0, t1: i1, from: pose(before(0), (b) => add(cuffOf(1)(b), mul(b.right, 0.05)), 0.08, pin), to: pose(before(0), into(1), 0.08, pin) },
    { t0: f0, t1: f1, from: pose(before(0), into(1), 0.08, pin), to: pose(before(0), under, 0.08, lift) },
    { t0: p0, t1: p1, from: pose(before(0), under, 0.08, lift), to: pose(waist, before(1), 0.08, low) },
    { t0: u0, t1: u1, from: pose(waist, before(1), 0.08, low), to: pose(cuffOf(0), before(1)) },
    { t0: j0, t1: j1, from: pose(cuffOf(0), before(1)), to: pose(into(0), before(1)) },
    { t0: e0, t1: e1, from: pose(into(0), before(1)), to: pose(ready(0), ready(1), 0, (b) => [add(mul(b.forward, -0.3), [0, -1, 0]), add(mul(b.forward, -0.3), [0, -1, 0])]) },
  ];
  return { onHands: [R, L], ...planFrames({ walkAt: (s) => walkingAt(walks, s, STEP), bends, seconds: end, eyesOf: (s, b, hands) => (s < r1 ? M : s < e0 ? mul(add(hands[0], hands[1]), 0.5) : eyes), marks: [{ t: took, name: "he takes the mitts" }, { t: i1, name: "he puts on a mitt" }, { t: j1, name: "his mitts are on" }], mittsOf, faceOf: () => f.face ?? {} }) };
}

export const wornOn = (m, b, hand, side) => { const along = unit(sub(hand, b.shoulders[side])); return { ...m, at: add(hand, mul(along, 0.06)), held: true, owner: "husband", along, across: crossUp(along) }; };
