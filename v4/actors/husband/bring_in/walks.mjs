// Walking with nothing in his hands (scene entering-house's way round the tree to its bow):
// whole steps along a way (walk_along.mjs), his hands hanging at his
// sides; then, if `face` is given, turning on the spot to face it, a small
// step of each foot for each TURN of the way round. Metres, in the world.
//
//   walksTo(from, way, step, face?) -> frames, as drag_plan.mjs lists them (`step` each)
//     from: the last frame (his hips, heading, feet, walked, and the tree as it lies)
//   walksRound(from, via, step, face, obstacles, turning?) -> frames   the same, his way through the
//     points `via` found round `obstacles` leg by leg (world/ways.mjs findWay); `turning` (+1 to his
//     right, -1 his left), if given, the way he first turns on the spot to face his way (the
//     director's: "turn to your right")
//   turnsTo(from, face, step, turning?) -> frames   only the turn: the short way, or `turning`'s
//   standing(f) -> frame                 his body in frame f's place, upright, hands hanging

import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { rightOf, turnTo } from "../../../world/ground.mjs";
import { add, mul, sub, len } from "../../../world/vectors.mjs";
import { HIP, FOOT, bodyAt } from "../lifting_body.mjs";
import { LIFT, STRIDE } from "../footwork.mjs";
import { hipFor, hang, hangRight, elbowBack } from "../drag_stance.mjs";
import { walkAlong } from "../walk_along.mjs";
import { findWay } from "../../../world/ways.mjs";

// A step, walking briskly (he is hasty), seconds; a step of the turn, and the most it turns him, radians.
const WALK_STEP = 0.34, TURN_STEP = 0.3, TURN = 0.8;

// His body at hips, heading and feet, upright, his hands hanging: a frame.
function upright(step, hips, heading, feet, lift, walked, tree) {
  const hip = Math.min(HIP, hipFor(hips, feet)), b = bodyAt(hips, heading, 0, hip);
  return { step, hips, hip, heading, lean: 0, feet, lift, walked, shoulders: b.shoulders, hands: [hang(b), hangRight(b)], bends: [elbowBack(b), elbowBack(b)], hangs: [true, true], holds: false, tree };
}
export const standing = (f) => upright(f.step, f.hips, f.heading, f.feet, [0, 0], f.walked, f.tree);

export function walksTo(from, way, step, face) {
  const out = [], walk = walkAlong([from.hips, ...way], { hips: from.hips, heading: from.heading, feet: from.feet }, 1, WALK_STEP), S = walk.states;
  let walked = from.walked, was = from.hips;
  for (let s = DT; s <= walk.seconds + 1e-9; s += DT) {
    const i = Math.min(S.length - 2, Math.floor(s / WALK_STEP - 1e-9)), u = Math.min(1, s / WALK_STEP - i), a = S[i], b = S[i + 1], e = EASE(u);
    const feet = [...a.feet], lift = [0, 0];
    feet[b.foot] = lerp(a.feet[b.foot], b.feet[b.foot], e); lift[b.foot] = LIFT * Math.sin(Math.PI * e);
    const hips = lerp(a.hips, b.hips, u);
    walked += len(sub(hips, was)); was = hips;
    out.push(upright(step, hips, lerp(a.heading, b.heading, e), feet, lift, walked, from.tree));
  }
  const last = out[out.length - 1] ?? standing({ ...from, step });
  return face === undefined ? out : [...out, ...turnsTo(last, face, step)];
}

export function walksRound(from, via, step, face, obstacles, turning) {
  const way = [];
  let at = from.hips;
  for (const q of via) { way.push(...findWay(at, q, obstacles)); at = q; }
  // (Points a hair apart, a nudge out of a keep-clear zone, are no step of his.)
  for (let i = 0; i < way.length; i++) if (Math.hypot(way[i][0] - (i ? way[i - 1][0] : from.hips[0]), way[i][1] - (i ? way[i - 1][1] : from.hips[1])) < 0.3 && i < way.length - 1) way.splice(i--, 1);
  if (!turning) return walksTo(from, way, step, face);
  const turned = turnsTo(from, Math.atan2(way[0][0] - from.hips[0], way[0][1] - from.hips[1]), step, turning);
  return [...turned, ...walksTo(turned[turned.length - 1] ?? from, way, step, face)];
}

export function turnsTo(from, face, step, turning) {
  const near = turnTo(from.heading, face), to = !turning || Math.sign(near - from.heading) === turning ? near : near + turning * 2 * Math.PI;
  const out = [], n = Math.ceil(Math.abs(to - from.heading) / TURN - 1e-9);
  let feet = from.feet, h = from.heading;
  for (let k = 1; k <= n; k++) {
    const next = from.heading + ((to - from.heading) * k) / n, foot = (k + 1) % 2, aim = [...feet];
    // Each foot in turn swings to its place beside his hips for the new heading.
    for (const f of [foot, 1 - foot]) aim[f] = add(from.hips, mul(rightOf(next), f === 1 ? FOOT : -FOOT));
    for (let s = DT; s <= TURN_STEP + 1e-9; s += DT) {
      const u = EASE(Math.min(1, s / TURN_STEP)), two = [lerp(feet[0], aim[0], Math.min(1, u * 2)), lerp(feet[1], aim[1], Math.max(0, u * 2 - 1))];
      const lift = [LIFT * Math.sin(Math.PI * Math.min(1, u * 2)), LIFT * Math.sin(Math.PI * Math.max(0, u * 2 - 1))];
      out.push(upright(step, from.hips, lerp(h, next, u), two, lift, from.walked, from.tree));
    }
    feet = aim; h = next;
  }
  return out;
}
