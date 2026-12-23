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
//      whole steps (../walk_to.mjs), to where he may stand nearest its hang
//      point on the tree's side of it, and plants a pivot to face it.
//   3. He reaches to the branch, starting a step before he gets there, and lets go:
//      it hangs ("the ornament is hung"; the branch rustles).
//   4. He straightens as he turns back for the next, to stand nearest it in the box ("he steps back
//      for ornament <n>" as his first step back lands: <n> the next ball's count, from 1).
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
import { lerp } from "../../../world/milestones.mjs";
import { sub, len } from "../../../world/vectors.mjs";
import { ballAt } from "../../../furniture/ornament_box.mjs";
import { holdAt, hungFrom } from "../../../props/ornament.mjs";
import { bodyAt, HIP, feetBeside, legRoom } from "../lifting_body.mjs";
import { hang, hangRight, elbowBack } from "../drag_stance.mjs";
import { walkTo, walkingAt } from "../walk_to.mjs";
import { HURRYING } from "../limits.mjs";
import { standFor, bendFor, unwinds } from "../reach.mjs";
import { poseFrom, speedOf } from "../pose_from.mjs";
import { armsOf } from "../../../world/robot_rig.mjs";
import { robotPose } from "../../../world/robot_pose.mjs";
import { SCALE } from "../size.mjs";
import { carry, elbowOf } from "./arm.mjs";
import { bender, bentAt, handOf } from "./bends.mjs";

// His fingers closing on a hook, or opening off it, seconds; he stands back from his work after the last.
const GRIP = 0.1, LOOKS = 1.2;
const UPRIGHT = { hip: HIP, lean: 0 };

export function decorates(marks) {
  const { tree, box, takes, hangs, clear, most } = marks, S = HURRYING;
  const walks = [], marksT = [];
  // Where he stands for a ball (`from`: where he comes from), and for its hang point.
  const atBox = (k, from) => { const s = standFor(holdAt(ballAt(box, takes[k])), from, clear.box); return { ...s, feet: feetBeside(s.hips, s.heading) }; };
  // (At the tree, on the line out from its trunk through the hang point: facing in to it.)
  const atTree = (k) => { const h = hangs[k], out = [h[0] - tree.x, h[2] - tree.z], d = Math.hypot(out[0], out[1]); return standFor(holdAt(h), [h[0] + (out[0] / d) * 3, h[2] + (out[1] / d) * 3], clear.tree); };
  // A walk from stance `a` to stance `to`, starting at t0 (../walk_to.mjs); out of a reach with his
  // right hand, as every walk here starts, he turns the way it twisted him.
  const walk = (a, to, t0) => {
    const w = walkTo(a, to, S, unwinds(1));
    walks.push({ t0, states: w.states, seconds: w.seconds });
    return { stance: w.stance, at: t0 + w.seconds };
  };
  // His bends (./bends.mjs), from standing, his right hand hanging.
  const { bend, bends, bentAt: bent } = bender({ ...UPRIGHT, hand: hangRight });

  const first = atBox(0, atTree(0).hips);
  let stance = first, t = 0;
  const hung = [], taken = [];
  for (let k = 0; k < takes.length; k++) {
    const ball = ballAt(box, takes[k]);
    // 1. Into the box.
    const down = bendFor(stance.hips, stance.heading, stance.feet, holdAt(ball), 1);
    const grab = bend(Math.max(t, bent()), down, holdAt(ball), stance);
    taken.push(grab); marksT.push({ t: grab, events: [{ name: "he takes an ornament" }] });
    // 2. Up and to the tree, the ball before his chest.
    const off = grab + GRIP, w = walk(stance, atTree(k), off);
    bend(off, UPRIGHT, carry, stance);
    stance = w.stance;
    // 3. To the branch, a step before he gets there; let go.
    const reach = bendFor(stance.hips, stance.heading, stance.feet, holdAt(hangs[k]), 1);
    const on = bend(Math.max(w.at - S.step, bent()), reach, holdAt(hangs[k]), stance);
    hung.push(on); marksT.push({ t: on, events: [{ name: "the ornament is hung" }], sounds: [{ name: "a branch rustles", at: [hangs[k][0], hangs[k][2]] }] });
    if (k > 0 && on - hung[k - 1] > most + 1e-9) throw new Error(`[decorating] ${(on - hung[k - 1]).toFixed(2)} s from ornament ${k} hung to ornament ${k + 1}, past the director's ${most} s`);
    // 4. Up, and back for the next.
    const away = on + GRIP;
    bend(away, UPRIGHT, hangRight, stance);
    if (k + 1 < takes.length) {
      const w2 = walk(stance, atBox(k + 1, stance.hips), away);
      // (His first step back toward the box lands: what the editor and the camera can take a cue from.)
      marksT.push({ t: away + S.step, events: [{ name: `he steps back for ornament ${k + 2}` }] });
      stance = w2.stance; t = w2.at - S.step;
    }
    else t = Math.max(away, bent()) + LOOKS;
  }
  const seconds = Math.max(t, bent());

  // Frame by frame: his feet and hips from the walk under way (or where the last one left him), his
  // bend and right hand from the bend under way (or the last one's end), his hips no higher than his
  // feet's spread lets them be.
  const frames = [];
  let walked = 0, was = null;
  for (let n = 0; n * DT <= seconds + 1e-9; n++) {
    const s = n * DT;
    const at = walkingAt(walks, s, S.step) ?? { hips: first.hips, heading: first.heading, feet: first.feet, lift: [0, 0] };
    if (was) walked += len(sub(at.hips, was)); was = at.hips;
    const { B, u } = bentAt(bends, s);
    const lean = lerp(B.from.lean, B.to.lean, u), hip = Math.min(lerp(B.from.hip, B.to.hip, u), legRoom(at.hips, at.feet));
    const b = bodyAt(at.hips, at.heading, lean, hip);
    const hand = lerp(handOf(B.from.hand, b), handOf(B.to.hand, b), u);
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
    // A ball in his hand hangs from his hand as his arm has it (hands are where the thing held is, by
    // construction), not from where the plan wanted the hand, should his arm fall a little short of it.
    const { body, pose } = poseFrom({ ...f, speed: speedOf(f, p) }, t), me = { ...body, pose }, hand = armsOf(me, robotPose("husband", me, SCALE), SCALE)[1].hand;
    return { body, pose, eyes: f.eyes, ornaments: f.ornaments.map((o) => (o.held ? { ...o, at: hungFrom(hand) } : o)), events: f.events, sounds: f.sounds };
  };
  return { seconds, frames, hung, at };
}
