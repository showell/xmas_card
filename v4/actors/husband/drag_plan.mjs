// After the slide-off (slide_off_plan.mjs), the drag (Steve's): the tree
// lies with its butt in the bed and its tip on the ground behind the truck.
// He steps in and takes it by the butt, his right hand on the netting's top
// (pose 5); lifts the butt clear of the bed and backs up two steps, front
// foot first, his hand coming back to his right hip (pose 6); then turns and
// goes forward (Steve: "humans don't side-step well"), round the truck's
// rear and out onto the lawn, the tree trailing behind him with its tip on
// the ground; about halfway to the door he lets go (Steve: "it's heavy"),
// and the butt drops to the lawn.
//
// The tree is placed from his hand, frame by frame: its grip on his hand,
// its tip end on the ground, and its heading trailing (a dragged rod's tip
// slides only along it, so the tree points from where its tip was toward
// where his hand is now). Let go, it turns on its tip under gravity till it
// lies on the lawn. Nothing about the tree is lerped.
//
// Worked in the truck's frame (truck at the origin facing north), metres,
// as pull_plan.mjs. `toward` is the spot he drags it toward, [x, z], where its middle would come to lie;
// `enough(tree)`, if given, says where he drops it instead: at the first whole step where it holds.
//
//   planDrag(pull, off, toward, enough?) -> { frames, seconds }
//     frames: [{ t, step (of tree_routine.mjs PHASES, from 6), hips [x, z], hip (its height), heading,
//                lean, feet [[x, z], [x, z]], lift [l, r], walked, shoulders, hands [l, r],
//                bends [l, r] (the way each elbow goes), hangs [l, r], holds (his right hand
//                holds the tree), tree, sounds }]

import { LENGTH, TREE_HALF, CG_FROM_BASE, radiusOf, pointAt, lowest, restOn } from "../../props/tree.mjs";
import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { CLEAR } from "../../props/truck.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { BODY_MATH, bodyAt, TOLERANCE } from "./pull_plan.mjs";
import { STRIDE, LIFT, PIVOT } from "./footwork.mjs";

const { M, U, F, SH, W, HIP, LEG, FOOT, ON_TOP } = BODY_MATH;
// His hand takes the butt this far up the tree from its base, metres.
export const GRIP = 0.15;
// He lifts the butt this far before he draws it back, so it comes up off the bed's end, metres.
const RAISE = 0.25;
// He backs up this far with it, metres, his hand coming back to his hip.
const BACK = 0.8;
// Dragging, his hand is behind his right shoulder (BEHIND), at the height of his hips (CARRY_Y), metres,
// and out to his right far enough that the butt, below it, swings clear of his right leg as it strides:
// the tree's axis past his hip's side (W), a limb's half thickness (robot/figure.mjs draws limbs 10 units
// thick) and the butt end's widest (its first half metre), by TOLERANCE. He leans into it (DRAG_LEAN, radians).
const BEHIND = 0.3, CARRY_Y = 0.85, DRAG_LEAN = 0.15;
const BUTT_END = Math.max(...Array.from({ length: 11 }, (_, i) => radiusOf(i * 0.05)));
const SIDE = W + 5 * M + BUTT_END + TOLERANCE;
// Dragging, a step takes this long, seconds (the tree is heavy); stepping in, STEP_IN; lifting the butt
// and backing up with it, BACK_UP (his two steps back no faster than he walks).
const DRAG_STEP = 0.42, STEP_IN = 0.6, BACK_UP = 1.2;
// He walks east behind the truck, close behind it (his feet CLEAR of it, and BY more), till he is ROUND
// past its right side, before he heads for the spot, metres: in the scene, the dog lies further back
// (scenes/arrival.mjs), and this keeps the way clear of him. He sets off for that line on the slant,
// reaching it SLANT east of where he turned.
const ROUND = 1.6, BY = 0.15, SLANT = 1.0;
// Taking hold and letting go take a moment; he takes his break this long, seconds.
const GRAB = 0.25, LET_GO = 0.2, BREAK = 1.5;
const G = 9.8;

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k);
const len = (a) => Math.hypot(...a), headingOf = (v) => Math.atan2(v[0], v[1]);
const turnTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const right2 = (h) => [Math.cos(h), -Math.sin(h)], fwd2 = (h) => [Math.sin(h), Math.cos(h)];
const ground = () => 0;

// The tree held at `hand` (his palm on the netting's top, GRIP from its base), its base pointing
// `heading`, pitched so its underside just touches the ground.
function held(hand, heading, base) {
  const [dx, dz] = [Math.sin(heading), Math.cos(heading)], k = TREE_HALF - GRIP, r = radiusOf(GRIP) + ON_TOP;
  const at = (p) => {
    const n = [-dx * Math.sin(p), Math.cos(p), -dz * Math.sin(p)], A = sub(hand, mul(n, r));
    return { ...base, x: A[0] - dx * k * Math.cos(p), y: A[1] - k * Math.sin(p), z: A[2] - dz * k * Math.cos(p), heading, pitch: p };
  };
  let lo = -0.3, hi = 1.5;
  if (lowest(at(lo), ground) < 0) throw new Error(`[drag plan] his hand at ${hand.map((v) => v.toFixed(2))} holds the butt too low to drag`);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lowest(at(m), ground) > 0) lo = m; else hi = m; }
  return at(lo);
}
// Its tip end on the ground, [x, z].
const tipOf = (tr) => { const p = pointAt(tr, LENGTH); return [p[0], p[2]]; };
// The tree dragged to `hand` from `was`: its tip slides only along it, so it heads from its tip to his hand.
const trailing = (was, hand) => held(hand, headingOf(sub([hand[0], hand[2]], tipOf(was))), was);

// His right hand dragging, for a body at hips [x, z] (height hip), heading h, leaned lean.
function carryHand(hips, h, lean, hip) {
  const b = bodyAt(hips, h, lean, hip), S = b.shoulders[1];
  const H = [S[0] - b.forward[0] * BEHIND + b.right[0] * (SIDE - SH), CARRY_Y, S[2] - b.forward[2] * BEHIND + b.right[2] * (SIDE - SH)];
  if (len(sub(H, S)) > 0.95 * (U + F)) throw new Error("[drag plan] dragging, his hand is past his arm's reach");
  return H;
}
// His hips' height, his feet where they are (each leg reaching its foot, a hair short).
function hipFor(hips, feet) {
  const spread = Math.max(...feet.map((f) => Math.hypot(f[0] - hips[0], f[1] - hips[1])));
  return Math.min(HIP, 0.99 * Math.sqrt(Math.max(0, LEG * LEG - spread * spread)));
}
// The least lean that brings `hand` within his reach from his right shoulder.
function leanTo(hand, hips, h, hip) {
  for (let lean = 0; lean < 1.2; lean += 0.01) if (len(sub(hand, bodyAt(hips, h, lean, hip).shoulders[1])) <= 0.93 * (U + F)) return lean;
  throw new Error("[drag plan] the butt is past his reach, however he leans");
}

// A way (points [x, z]) cut short at `s` metres along it.
function cut(way, s) {
  const out = [way[0]];
  for (let i = 1; i < way.length; i++) {
    const l = len(sub(way[i], way[i - 1]));
    if (s <= l) { out.push(lerp(way[i - 1], way[i], s / l)); return out; }
    s -= l; out.push(way[i]);
  }
  return out;
}
// Whole steps along the way (points [x, z], his hips'), as many as STRIDE makes it, rounded up, each the
// same length; each foot lands beside the hips' point, his heading the way's there, at most PIVOT a step.
function walkAlong(way, stand, first, stepTime) {
  const legs = way.slice(1).map((p, i) => len(sub(p, way[i]))), total = legs.reduce((a, b) => a + b, 0);
  const along = (s) => { for (let i = 0; i < legs.length; i++) { if (s <= legs[i] + 1e-9 || i === legs.length - 1) return lerp(way[i], way[i + 1], Math.min(1, s / legs[i])); s -= legs[i]; } };
  const n = Math.ceil(total / STRIDE - 1e-9), states = [stand];
  let h = stand.heading;
  for (let i = 1; i <= n; i++) {
    const foot = (first + i - 1) % 2, p = along((total * i) / n), ahead = along(Math.min(total, (total * (i + 0.5)) / n)), back = along((total * (i - 0.5)) / n);
    const want = turnTo(h, headingOf(sub(ahead, back)));
    h = h + Math.max(-PIVOT, Math.min(PIVOT, want - h));
    const feet = [...states[i - 1].feet];
    feet[foot] = add(p, mul(right2(h), foot === 1 ? FOOT : -FOOT));
    states.push({ hips: p, heading: h, feet, foot });
  }
  return { states, seconds: n * stepTime, steps: n };
}

export function planDrag(pull, off, toward, enough) {
  const END = -TRUCK.wheelToTailgate, rel = off.poses[1];
  const lying = off.tree.at(off.drop[off.drop.length - 1]);
  const frames = [];
  let t = 0;
  const emit = (f) => { frames.push({ t, sounds: [], ...f }); t += DT; };
  const hang = (b) => add(b.shoulders[0], add([0, -0.93 * (U + F), 0], mul(b.forward, 0.1)));
  const elbowBack = (b) => mul(b.forward, -1);

  // Pose 5: his feet as in the pull's reach, a hand's breadth further from the tree, facing the truck; his
  // right hand on the netting's top GRIP from the butt; leaned as little as that needs.
  const [L1, R1] = pull.poses[0].feet, wide = 0.1, feet5 = [[L1[0] - wide, L1[1]], [R1[0] - wide, R1[1]]];
  const hips5 = lerp(feet5[0], feet5[1], 0.5), hip5 = hipFor(hips5, feet5);
  const n = [-Math.sin(lying.heading) * Math.sin(lying.pitch), Math.cos(lying.pitch), -Math.cos(lying.heading) * Math.sin(lying.pitch)];
  const gripAt = add(pointAt(lying, GRIP), mul(n, radiusOf(GRIP) + ON_TOP)), lean5 = leanTo(gripAt, hips5, 0, hip5);
  const outward = (b) => add(mul(b.right, 0.6), add(mul(b.forward, -0.6), [0, 0.3, 0]));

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

  // Pose 6: he lifts the butt RAISE, then backs straight up BACK, two steps, front (left) foot first, his
  // hand coming back to his right hip. The tree comes from his hand, its tip sliding on the ground.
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

  // He turns and goes forward: east behind the truck till ROUND past its right side, then for the spot
  // `toward`, where the tree's middle, trailing, would come to lie (his hand a tree's half and his reach
  // behind it short of his hips); and given `enough`, he stops at the first whole step where it holds.
  const line = END - CLEAR - FOOT - BY, onto = [hips6[0] + SLANT, line], east = [HALF_WIDTH + ROUND, line], dir = sub(toward, east), d = len(dir), unitDir = mul(dir, 1 / d);
  const way = [hips6, onto, east, add(toward, mul(unitDir, TREE_HALF - GRIP + BEHIND))];
  const from = tree, lastHips = frames[frames.length - 1].hips;
  // The drag along `path` (points [x, z], his hips'), as frames.
  const dragAlong = (path) => {
    const walk = walkAlong(path, { hips: hips6, heading: 0, feet: feet6 }, 1, DRAG_STEP), { states } = walk, out = [];
    let walked = 0, tr = from, was = lastHips;
    for (let s = DT; s <= walk.seconds + 1e-9; s += DT) {
      const i = Math.min(states.length - 2, Math.floor(s / DRAG_STEP - 1e-9)), u = Math.min(1, s / DRAG_STEP - i);
      const a = states[i], b = states[i + 1], e = EASE(u), swing = b.foot;
      const feet = [...a.feet], lift = [0, 0];
      feet[swing] = lerp(a.feet[swing], b.feet[swing], e); lift[swing] = LIFT * Math.sin(Math.PI * e);
      const hips = lerp(a.hips, b.hips, u), heading = lerp(a.heading, b.heading, e), hip = Math.min(HIP, hipFor(hips, feet));
      walked += len(sub(hips, was)); was = hips;
      const body = bodyAt(hips, heading, DRAG_LEAN, hip), hand = carryHand(hips, heading, DRAG_LEAN, hip);
      tr = trailing(tr, hand);
      clearOfTruck(tr, hips, feet, END);
      out.push({ step: 8, hips, hip, heading, lean: DRAG_LEAN, feet, lift, walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, false], holds: true, tree: tr });
    }
    return out;
  };
  let dragged = dragAlong(way);
  if (enough) {
    const k = dragged.findIndex((f) => enough(f.tree));
    if (k < 0) throw new Error("[drag plan] dragged all the way, it is never enough");
    // Cut short where it first holds, and on a little further till it holds where his last step lands.
    for (let s = dragged[k].walked; ; s += 0.05) { dragged = dragAlong(cut(way, s)); if (enough(dragged[dragged.length - 1].tree)) break; }
  }
  for (const f of dragged) emit(f);
  tree = dragged[dragged.length - 1].tree;
  const walked = dragged[dragged.length - 1].walked;

  // He lets go: his hand opens up off the netting, and the butt drops, the tree turning on its tip
  // (a rod on its end: θ'' = g d cos θ / k², d its centre of gravity from the tip, k² = L²/12 + (L/2)²)
  // till it lies on the lawn; then he straightens up and takes his break, his arms hanging.
  const last = frames[frames.length - 1], stand = { hips: last.hips, hip: last.hip, heading: last.heading, feet: last.feet };
  const pivot = tipOf(tree), dCg = LENGTH - CG_FROM_BASE, k2 = (LENGTH * LENGTH) / 12 + TREE_HALF * TREE_HALF;
  const rest = restOn({ ...tree, pitch: 0 }, ground).pitch;
  let theta = tree.pitch, omega = 0, landed = false;
  const lyingAt = (p) => {
    // Its tip end on the ground at the pivot; its middle half its length up the slope.
    const [dx, dz] = [Math.sin(tree.heading), Math.cos(tree.heading)], tr0 = { ...tree, pitch: p, x: pivot[0] + dx * TREE_HALF * Math.cos(p), z: pivot[1] + dz * TREE_HALF * Math.cos(p), y: 0 };
    return { ...tr0, y: tr0.y - lowest(tr0, ground) };
  };
  const openHand = add(last.hands[1], [0, 0.1, 0]), hang0 = hang(bodyAt(stand.hips, stand.heading, 0, stand.hip));
  for (let s = DT; !landed || s <= LET_GO + 0.6 + BREAK; s += DT) {
    // (Pitch is how far its tip end is below its base: it falls toward `rest`.)
    if (!landed && s > LET_GO) {
      omega += ((G * (LENGTH - dCg) * Math.cos(theta)) / k2) * DT;
      theta = Math.max(rest, theta - omega * DT);
    }
    const sounds = [];
    if (!landed && theta <= rest) { landed = true; sounds.push({ name: "the tree thumps down", at: pivot, loud: false }); }
    tree = s > LET_GO ? lyingAt(theta) : tree;
    const u = EASE(Math.min(1, s / (LET_GO + 0.6))), lean = lerp(DRAG_LEAN, 0, u), body = bodyAt(stand.hips, stand.heading, lean, stand.hip);
    const hand = s <= LET_GO ? lerp(last.hands[1], openHand, EASE(s / LET_GO)) : lerp(openHand, hang0, EASE(Math.min(1, (s - LET_GO) / 0.6)));
    emit({ step: s <= LET_GO ? 9 : 10, ...stand, lean, lift: [0, 0], walked, shoulders: body.shoulders, hands: [hang(body), hand], bends: [elbowBack(body), elbowBack(body)], hangs: [true, s > LET_GO + 0.6], tree, sounds });
  }
  return { frames, seconds: t };
}

// While it comes off, the tree is clear of the bed: over the bed or its end, its underside above the floor.
function clearOfBed(tr, END) {
  for (let st = 0; st <= LENGTH; st += 0.05) {
    const p = pointAt(tr, st);
    if (p[2] >= END - 0.02 && Math.abs(p[0]) < TRUCK.bedHalfWidth && p[1] - radiusOf(st) < TRUCK.bedFloor - 0.01) throw new Error(`[drag plan] coming off, the tree goes into the bed's end at ${p.map((v) => v.toFixed(2))}`);
  }
}
// Dragging, he and the tree keep clear of the truck: his feet and hips CLEAR outside its footprint, the
// tree outside it too.
function clearOfTruck(tr, hips, feet, END) {
  const inside = ([x, z], m) => Math.abs(x) < HALF_WIDTH + m && z > END - m && z < TRUCK.wheelToBumper + m;
  for (const p of [hips, ...feet]) if (inside(p, CLEAR)) throw new Error(`[drag plan] dragging, he comes within ${CLEAR} m of the truck at ${p.map((v) => v.toFixed(2))}`);
  for (let st = 0; st <= LENGTH; st += 0.05) { const p = pointAt(tr, st); if (inside([p[0], p[2]], radiusOf(st))) throw new Error(`[drag plan] dragging, the tree touches the truck at ${p.map((v) => v.toFixed(2))}`); }
}
