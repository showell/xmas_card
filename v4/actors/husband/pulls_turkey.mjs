// He takes the turkey out (scene the-oven, Steve 12-24: "We can make him struggle a bit with the
// turkey"; "The counter beside the oven is perfect"): the oven wide open, he crouches to it, hooks both
// mitts over the pan's front lip just inside its mouth, and tugs: it barely moves, it's heavy; he leans
// back, straining, and it slides out onto the open door; he takes it by its handles at its ends, and
// heaves it up before him; a step and a half to his left, to the counter beside the oven, and he sets
// it down there; then, ready to carve, he squares it up, small slow nudges of the pan in his mitts
// (Steve 12-24: "adjust the turkey as if he's ready to cut it ... move very minimally"), and lets go.
// Planned whole (plan_frames.mjs), as his opening is; the turkey moves where his hands
// have it: from one place to the next by the same eased share as his hands, so his mitts stay on it.
// Metres and seconds, in the world.
//
//   pullsTurkey(f, marks, mitts, onHands, counter) -> { seconds, frames, at(t) }
//     f his frame as he stands looking in (opens_oven.mjs opensWide); marks the opening's; mitts the
//     world's, onHands which each hand wears; counter [x, z], where on the counter the pan's middle goes
//     frames' `turkey`: where his hands have it ({ ...turkey, held });
//     events: "he takes hold of the turkey", "the turkey slides out", "he lifts the turkey",
//     "the turkey is on the counter"

import { add, sub, mul, len } from "../../world/vectors.mjs";
import { lerp } from "../../world/milestones.mjs";
import { HIP, feetBeside } from "./lifting_body.mjs";
import { hangRight, hang } from "./drag_stance.mjs";
import { walkingAt } from "./walk_to.mjs";
import { bendFor, bendTime, standFor, clearOf } from "./reach.mjs";
import { planFrames } from "./plan_frames.mjs";
import { bentAt } from "./decorate/bends.mjs";
import { wornOn } from "./mitts_on.mjs";
import { WIDE, wideElbow } from "./opens_oven.mjs";
import { inOven, lipOf, endOf, pointOf, SIZE } from "../../props/turkey.mjs";
import { onDoor, inside as ovenInside, SIZE as OVEN, door as ovenDoor, blocks as ovenBlocks } from "../../furniture/oven.mjs";
import { SIZE as COUNTER } from "../../furniture/counter.mjs";

// Each move's time, seconds, where his limits don't set it: his mitts closing; the tug that barely
// moves it, and how far (metres); the strain, leaning back; the slide out; the beat after it's down.
const T = { grip: 0.15, tug: 0.35, strain: 0.6, slide: 1.4, regrip: 0.45, lift: 1.2, lower: 0.8, nudge: 1.6, release: 0.4, beat: 0.8 };
// Squaring it up: each nudge of the pan from where it was set, [east, north] metres and a turn,
// radians; the last back square.
const NUDGES = [[0.012, -0.008, 0.04], [-0.006, 0.004, -0.03], [0.004, 0, 0.015], [0, 0, 0]];
const TUG = 0.015, STRAIN_BACK = 0.12;
// Out on the door, how far in front of the oven's front its middle is, metres; carried, how far before
// his hips and how high; his steps to the counter, seconds; how far back from the pan's middle he
// stands at the counter, metres.
const OUT = SIZE.d + 0.03, CARRY = 0.5, CARRY_UP = 0.95, STEP = 0.45, AT_COUNTER = 0.7;
// His hands on its lip, this far either side of its middle.
const LIP = 0.12;
// Room for his knees, which go forward of his feet as he crouches, metres (as decorating's).
const KNEES = 0.3;

export function pullsTurkey(f, marks, mitts, onHands, counter) {
  const { oven } = marks, h = f.heading;
  // First he steps in, as close as the open door lets his legs stand (reach.mjs standFor).
  const P00 = inOven(oven), near = standFor(pointOf(P00, 0, SIZE.h, SIZE.d), f.hips, clearOf([ovenDoor(oven, WIDE).solid, ...ovenBlocks(oven).map((b) => b.solid)], KNEES));
  const st = { hips: near.hips, heading: h, feet: feetBeside(near.hips, h) };
  // Where it is at each stage: in the oven; tugged; out on the door; carried (on his body b); on the counter.
  const P0 = { ...inOven(oven) }, P1 = { ...P0, at: pointOf(P0, 0, 0, TUG) };
  const share = OUT / OVEN.door.tall, out = ovenInside(oven, 0, 0, -OUT);
  const P2 = { ...P0, at: [out[0], onDoor(oven, WIDE, share, 0)[1] + 0.005, out[2]] };
  const carried = (b) => ({ ...P0, at: [b.hips[0] + b.forward[0] * CARRY, CARRY_UP - SIZE.h, b.hips[2] + b.forward[2] * CARRY] });
  const P4 = { ...P0, at: [counter[0], COUNTER.tall + 0.003, counter[1]] };
  const fixed = (P) => () => P;
  // His poses: low at the lip, his mitts on it; at its ends; carrying it; setting it down.
  const atLip = (P, s0 = st) => ({ ...bendFor(s0.hips, s0.heading, s0.feet, pointOf(P, 0, SIZE.h, SIZE.d), 1), hand: lipOf(P, LIP), left: lipOf(P, -LIP) });
  // (Holding it by its ends, his elbows out to his sides, over its handles: clear of what it is set on.)
  const elbowsOut = (b) => [add(mul(b.right, -0.6), [0, -0.5, 0]), add(mul(b.right, 0.6), [0, -0.5, 0])];
  const atEnds = (P, s0 = st) => ({ ...bendFor(s0.hips, s0.heading, s0.feet, pointOf(P, 0, SIZE.h, 0), 1), hand: endOf(P, 1), left: endOf(P, -1), elbows: elbowsOut });
  const carrying = { hip: HIP, lean: 0.12, hand: (b) => endOf(carried(b), 1), left: (b) => endOf(carried(b), -1), elbows: elbowsOut };
  // The counter: a step and a half to his left, facing it as he faces the oven.
  const cHips = [counter[0] - Math.sin(h) * AT_COUNTER, counter[1] - Math.cos(h) * AT_COUNTER], cst = { hips: cHips, heading: h, feet: feetBeside(cHips, h) };
  const standing = { hip: f.hip, lean: f.lean, hand: f.hands[1], left: f.hands[0] };
  const bends = [], add_ = (dt, from, to, pan) => { const t0 = bends.length ? bends[bends.length - 1].t1 : 0; bends.push({ t0, t1: t0 + dt, from, to, pan }); return t0 + dt; };
  const lip0 = atLip(P0), lip1 = atLip(P1), lip2 = atLip(P2), ends2 = atEnds(P2);
  add_(2 * STEP, standing, standing, [fixed(P0), fixed(P0)]);
  let t = add_(bendTime(standing, lip0, len(sub(lip0.hand, f.hands[1]))), standing, lip0, [fixed(P0), fixed(P0)]);
  const took = add_(T.grip, lip0, lip0, [fixed(P0), fixed(P0)]);
  t = add_(T.tug, lip0, lip1, [fixed(P0), fixed(P1)]);
  t = add_(T.strain, lip1, { ...lip1, lean: Math.max(0.2, lip1.lean - STRAIN_BACK) }, [fixed(P1), fixed(P1)]);
  const slid = add_(T.slide, { ...lip1, lean: Math.max(0.2, lip1.lean - STRAIN_BACK) }, lip2, [fixed(P1), fixed(P2)]);
  t = add_(T.regrip, lip2, ends2, [fixed(P2), fixed(P2)]);
  const lifted = add_(T.lift, ends2, carrying, [fixed(P2), carried]);
  // To the counter, carrying it: two steps.
  const from = { hips: f.hips, heading: h, feet: f.feet };
  const walks = [{ t0: 0, states: [{ ...from, foot: 1 }, { hips: lerp(from.hips, st.hips, 0.5), heading: h, feet: [st.feet[0], from.feet[1]], foot: 0 }, { ...st, foot: 1 }] }, { t0: lifted, states: [{ ...st, foot: 1 }, { hips: lerp(st.hips, cHips, 0.5), heading: h, feet: [cst.feet[0], st.feet[1]], foot: 0 }, { ...cst, foot: 1 }] }];
  const walked = add_(2 * STEP, carrying, carrying, [carried, carried]);
  const down = atEnds(P4, cst);
  const set = add_(T.lower, carrying, down, [carried, fixed(P4)]);
  let was = P4, hold = down;
  for (const [dx, dz, turn] of NUDGES) {
    const P = { ...P4, at: add(P4.at, [dx, 0, dz]), heading: P4.heading + turn }, to = atEnds(P, cst);
    add_(T.nudge, hold, to, [fixed(was), fixed(P)]);
    was = P; hold = to;
  }
  const squared = bends[bends.length - 1].t1;
  // He lets go, his mitts back off it, up before his chest, clear of the worktop; then down.
  const ready = (side) => (b) => add(b.shoulders[side], add(mul(b.forward, 0.38), [0, -0.45, 0]));
  const off = { hip: HIP, lean: 0, hand: ready(1), left: ready(0), elbows: elbowsOut };
  add_(T.release, hold, off, [fixed(P4), fixed(P4)]);
  const done = add_(T.release, off, { hip: HIP, lean: 0, hand: hangRight }, [fixed(P4), fixed(P4)]);
  const end = done + T.beat;
  const turkeyOf = (s, b) => { const { B, u } = bentAt(bends, s), A = B.pan[0](b), Z = B.pan[1](b); return { ...A, at: lerp(A.at, Z.at, u), heading: A.heading + (Z.heading - A.heading) * u, held: s >= took && s < squared }; };
  const base = [...mitts].sort((a, b) => a.i - b.i);
  const mittsOf = (s, b, [lh, rh]) => [wornOn(base[onHands[0]], b, lh, 0), wornOn(base[onHands[1]], b, rh, 1)].map((m, k) => ({ ...m, i: onHands[k] })).sort((a, b) => a.i - b.i);
  const first = from;
  return planFrames({ walkAt: (s) => walkingAt(walks, s, STEP) ?? first, bends, seconds: end, eyesOf: (s, b) => pointOf(turkeyOf(s, b), 0, SIZE.h + 0.1, 0),
    marks: [{ t: took, name: "he takes hold of the turkey" }, { t: slid, name: "the turkey slides out" }, { t: lifted, name: "he lifts the turkey" }, { t: set, name: "the turkey is on the counter" }],
    elbowAt: wideElbow, angle0: WIDE, faceOf: () => f.face ?? {}, mittsOf, turkeyOf });
}
