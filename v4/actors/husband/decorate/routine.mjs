// His routine for decorating (scene decorating): ornament after ornament,
// from the box to the tree and back, planned whole and played straight from
// its plan (plays.mjs). Nothing in it is timed: he hurries at his body's own
// limits (../limits.mjs HURRYING), and the time an ornament takes is what
// they make of the way. For each:
//
//   1. He bends into the box (a ball's place in it: furniture/ornament_box.mjs
//      ballAt), as little as reaches it (../reach.mjs), starting as his last step
//      lands, and takes the ball by its hook ("he takes an ornament").
//   2. He straightens as he turns (the way his reach twisted him: ../reach.mjs unwinds) and walks to the tree, the ball before his chest:
//      whole steps (../walk_along.mjs), to where he may stand nearest its hang
//      point on the tree's side of it, and plants a pivot to face it.
//   3. He reaches to the branch, starting a step before he gets there, and lets go:
//      it hangs ("the ornament is hung"; the branch rustles).
//   4. He straightens as he turns back for the next, to stand nearest it in the box.
//
// After the last, he stands back from his work a moment. The marks are the scene's
// (where the box is, which balls, where each goes, where he may stand); the director's
// `most`: the most seconds from one ornament hung to the next, past which the take
// stops (fail fast, never nudge). Metres, in the world.
//
//   decorates(marks) -> { seconds, frames, hung, at(t) }
//     marks: { tree (stood up: props/tree.mjs inStand), box (the box's piece: house/furnishings.mjs), takes [i] (balls, ornament_box.mjs
//              ORNAMENTS order), hangs [[x, y, z]] (where each ball's middle hangs), clear: { box,
//              tree } (clear(hips, heading) -> bool: he may stand there), most (seconds) }
//     frames: as drag_plan.mjs lists them, each with `eyes` [x, y, z] (what he looks at), `ornaments`
//             [{ i, at, held }] (the balls out of the box), `events`, `sounds`
//     hung: the second each ornament is hung
//     at(t) -> { body, pose, eyes, ornaments, events, sounds }

import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { rightOf, turnTo } from "../../../world/ground.mjs";
import { add, mul, sub, len } from "../../../world/vectors.mjs";
import { swinging } from "../../../world/footing.mjs";
import { ballAt } from "../../../furniture/ornament_box.mjs";
import { holdAt, hungFrom } from "../../../props/ornament.mjs";
import { bodyAt, HIP, FOOT, legRoom } from "../lifting_body.mjs";
import { hang, hangRight, elbowBack } from "../drag_stance.mjs";
import { walkAlong } from "../walk_along.mjs";
import { LIFT, PIVOT } from "../footwork.mjs";
import { HURRYING } from "../limits.mjs";
import { standFor, bendFor, bendTime, unwinds } from "../reach.mjs";
import { poseFrom } from "../bring_in/pose_from.mjs";
import { armsOf } from "../../../world/robot_rig.mjs";
import { robotPose } from "../../../world/robot_pose.mjs";
import { SCALE } from "../size.mjs";

// His fingers closing on a hook, or opening off it, seconds; he stands back from his work after the last.
const GRIP = 0.1, LOOKS = 1.2;
const UPRIGHT = { hip: HIP, lean: 0 };
// Carrying a ball before his chest: from his right shoulder, forward, down and in, metres.
const carry = (b) => add(b.shoulders[1], add(mul(b.forward, 0.32), add([0, -0.25, 0], mul(b.right, -0.12))));
// His elbow, by where his hand is: reaching high (above his shoulder's height, less a little), out to
// his right and a little up, over the tree's lower tiers, which stand out further than the branch he
// reaches for; reaching low (below his hips), out, back and down, into the box; else, carrying before
// his chest, tucked down at his side.
const elbowOf = (b, hand) => {
  const S = b.shoulders[1][1];
  if (hand[1] > S - 0.15) return add(mul(b.right, 0.6), add(mul(b.forward, -0.35), [0, 0.25, 0]));
  if (hand[1] < b.hips[1]) return add(mul(b.right, 0.6), add(mul(b.forward, -0.35), [0, -0.3, 0]));
  return add(mul(b.right, 0.2), add(mul(b.forward, -0.5), [0, -0.5, 0]));
};
const feetAt = (hips, heading) => [add(hips, mul(rightOf(heading), -FOOT)), add(hips, mul(rightOf(heading), FOOT))];

export function decorates(marks) {
  const { tree, box, takes, hangs, clear, most } = marks, S = HURRYING;
  const walks = [], bends = [], marksT = [];
  // Where he stands for a ball (`from`: where he comes from), and for its hang point.
  const atBox = (k, from) => { const s = standFor(holdAt(ballAt(box, takes[k])), from, clear.box); return { ...s, feet: feetAt(s.hips, s.heading) }; };
  // (At the tree, on the line out from its trunk through the hang point: facing in to it.)
  const atTree = (k) => { const h = hangs[k], out = [h[0] - tree.x, h[2] - tree.z], d = Math.hypot(out[0], out[1]); return standFor(holdAt(h), [h[0] + (out[0] / d) * 3, h[2] + (out[1] / d) * 3], clear.tree); };
  // Hurrying, his footfalls straddle him: each foot lands half a stride ahead of where his hips are as
  // it lands, so the feet are a stride apart about his hips and he walks tall (a foot landing beside
  // the hips, the other a whole stride behind, would leave no leg room but crouched); the last lands
  // beside his hips, where he stops.
  const strides = (states) => {
    const out = [states[0]];
    for (let i = 1; i < states.length; i++) {
      const s = states[i], feet = [...out[i - 1].feet], ahead = i < states.length - 1 ? S.stride / 2 : 0;
      feet[s.foot] = add(s.feet[s.foot], mul([Math.sin(s.heading), Math.cos(s.heading)], ahead));
      out.push({ ...s, feet });
    }
    return out;
  };
  // A walk from stance `a` to stance `to` ({ hips, heading }), starting at t0: whole steps; if he must
  // turn to face its way, the last lands turned ("we step and almost fall into a task", within a pivot:
  // ../footwork.mjs PIVOT) and the trailing foot closes beside it, his stance square to the task; past a
  // pivot, a pivot after it: the foot that didn't land last swings round, then the other.
  const walk = (a, to, t0) => {
    // (Out of a reach with his right hand, as every walk here starts, he turns the way it twisted him.)
    const w = walkAlong([a.hips, to.hips], { hips: a.hips, heading: a.heading, feet: a.feet }, 1, S.step, S.stride, unwinds(1)), states = strides(w.states), last = states[states.length - 1];
    const h = turnTo(last.heading, to.heading), before = states[states.length - 2];
    if (Math.abs(h - before.heading) <= PIVOT) {
      if (Math.abs(h - last.heading) > 0.05) {
        const goal = feetAt(last.hips, h), feet = [...before.feet];
        feet[last.foot] = goal[last.foot];
        states[states.length - 1] = { ...last, heading: h, feet };
        states.push({ hips: last.hips, heading: h, feet: goal, foot: 1 - last.foot });
      }
    } else if (Math.abs(h - last.heading) > 0.05) {
      const goal = feetAt(last.hips, h), f1 = last.foot === 0 ? 1 : 0, feet1 = [...last.feet];
      feet1[f1] = goal[f1];
      states.push({ hips: last.hips, heading: lerp(last.heading, h, 0.5), feet: feet1, foot: f1 }, { hips: last.hips, heading: h, feet: goal, foot: 1 - f1 });
    }
    const seconds = (states.length - 1) * S.step, end = states[states.length - 1];
    walks.push({ t0, states, seconds });
    return { stance: { hips: end.hips, heading: end.heading, feet: end.feet }, at: t0 + seconds };
  };
  // A bend from t0 to bend `to` with his hand going to `hand` (a point, or a body's point: carry, hangRight).
  let pose = { ...UPRIGHT, hand: hangRight }, bentAt = 0;
  const bend = (t0, to, hand, stance) => {
    const b0 = bodyAt(stance.hips, stance.heading, pose.lean, pose.hip), b1 = bodyAt(stance.hips, stance.heading, to.lean, to.hip);
    const p0 = typeof pose.hand === "function" ? pose.hand(b0) : pose.hand, p1 = typeof hand === "function" ? hand(b1) : hand;
    const t1 = t0 + bendTime(pose, to, len(sub(p1, p0)));
    bends.push({ t0, t1, from: pose, to: { ...to, hand } });
    pose = { ...to, hand }; bentAt = t1;
    return t1;
  };

  const first = atBox(0, atTree(0).hips);
  let stance = first, t = 0;
  const hung = [], taken = [];
  for (let k = 0; k < takes.length; k++) {
    const ball = ballAt(box, takes[k]);
    // 1. Into the box.
    const down = bendFor(stance.hips, stance.heading, stance.feet, holdAt(ball), 1);
    const grab = bend(Math.max(t, bentAt), down, holdAt(ball), stance);
    taken.push(grab); marksT.push({ t: grab, events: [{ name: "he takes an ornament" }] });
    // 2. Up and to the tree, the ball before his chest.
    const off = grab + GRIP, w = walk(stance, atTree(k), off);
    bend(off, UPRIGHT, carry, stance);
    stance = w.stance;
    // 3. To the branch, a step before he gets there; let go.
    const reach = bendFor(stance.hips, stance.heading, stance.feet, holdAt(hangs[k]), 1);
    const on = bend(Math.max(w.at - S.step, bentAt), reach, holdAt(hangs[k]), stance);
    hung.push(on); marksT.push({ t: on, events: [{ name: "the ornament is hung" }], sounds: [{ name: "a branch rustles", at: [hangs[k][0], hangs[k][2]] }] });
    if (k > 0 && on - hung[k - 1] > most + 1e-9) throw new Error(`[decorating] ${(on - hung[k - 1]).toFixed(2)} s from ornament ${k} hung to ornament ${k + 1}, past the director's ${most} s`);
    // 4. Up, and back for the next.
    const away = on + GRIP;
    bend(away, UPRIGHT, hangRight, stance);
    if (k + 1 < takes.length) { const w2 = walk(stance, atBox(k + 1, stance.hips), away); stance = w2.stance; t = w2.at - S.step; }
    else t = Math.max(away, bentAt) + LOOKS;
  }
  const seconds = Math.max(t, bentAt);

  // Frame by frame: his feet and hips from the walk under way (or where the last one left him), his
  // bend and right hand from the bend under way (or the last one's end), his hips no higher than his
  // feet's spread lets them be.
  const frames = [];
  let walked = 0, was = null;
  for (let n = 0; n * DT <= seconds + 1e-9; n++) {
    const s = n * DT;
    let at = null;
    for (const w of walks) {
      if (s < w.t0) break;
      const k = (s - w.t0) / S.step, i = Math.min(w.states.length - 2, Math.floor(k)), u = Math.min(1, k - i), A = w.states[i], B = w.states[i + 1], e = EASE(u);
      const f = swinging(A.feet, B.feet, B.foot, e, LIFT);
      at = { hips: lerp(A.hips, B.hips, u), heading: lerp(A.heading, B.heading, e), feet: f.feet, lift: f.lift };
    }
    if (!at) at = { hips: first.hips, heading: first.heading, feet: first.feet, lift: [0, 0] };
    if (was) walked += len(sub(at.hips, was)); was = at.hips;
    let B = bends[0], u = 0;
    for (const b of bends) if (s >= b.t0) B = b;
    u = s >= B.t1 ? 1 : s <= B.t0 ? 0 : EASE((s - B.t0) / (B.t1 - B.t0));
    const lean = lerp(B.from.lean, B.to.lean, u), hip = Math.min(lerp(B.from.hip, B.to.hip, u), legRoom(at.hips, at.feet));
    const b = bodyAt(at.hips, at.heading, lean, hip), point = (h) => (typeof h === "function" ? h(b) : h);
    const hand = lerp(point(B.from.hand), point(B.to.hand), u);
    // The balls out of the box: held from the hand, till hung.
    const ornaments = [];
    taken.forEach((g, k) => { if (s >= g - 1e-9) ornaments.push(k < hung.length && s >= hung[k] - 1e-9 ? { i: takes[k], at: hangs[k], held: false } : { i: takes[k], at: hungFrom(hand), held: true }); });
    // His eyes: on the next ball till he has it, then on where it goes.
    const k = taken.filter((g) => s >= g - 1e-9).length, carrying = k > hung.filter((h) => s >= h - 1e-9).length;
    const eyes = carrying ? hangs[k - 1] : k < takes.length ? ballAt(box, takes[k]) : hangs[k - 1];
    const own = marksT.filter((m) => Math.abs(m.t - s) < DT / 2);
    frames.push({ step: 0, hips: at.hips, hip, heading: at.heading, lean, feet: at.feet, lift: at.lift, walked, shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), elbowOf(b, hand)], hangs: [true, false], holds: false, tree: null,
      eyes, ornaments, events: own.flatMap((m) => m.events), sounds: own.flatMap((m) => m.sounds ?? []) });
  }
  const at = (t) => {
    const i = Math.max(0, Math.min(frames.length - 1, Math.round(t / DT))), f = frames[i], p = frames[Math.max(0, i - 1)];
    const speed = ((f.hips[0] - p.hips[0]) * Math.sin(f.heading) + (f.hips[1] - p.hips[1]) * Math.cos(f.heading)) / DT;
    // A ball in his hand hangs from his hand as his arm has it (hands are where the thing held is, by
    // construction), not from where the plan wanted the hand, should his arm fall a little short of it.
    const { body, pose } = poseFrom({ ...f, speed }, t), me = { ...body, pose }, hand = armsOf(me, robotPose("husband", me, SCALE), SCALE)[1].hand;
    return { body, pose, eyes: f.eyes, ornaments: f.ornaments.map((o) => (o.held ? { ...o, at: hungFrom(hand) } : o)), events: f.events, sounds: f.sounds };
  };
  return { seconds, frames, hung, at };
}
