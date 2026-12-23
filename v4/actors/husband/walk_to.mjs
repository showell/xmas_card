// A hurried walk from one stance to another, as he walks from task to task
// (scene decorating: box to tree and back): whole steps along the straight
// way (walk_along.mjs), his footfalls straddling his hips, and the last step
// landing turned into the task. Nothing in it is timed but by his limits
// (`limits`: limits.mjs, as HURRYING).
//
//   walkTo(a, to, limits, turning) -> { states, seconds, stance }
//     a: { hips, heading, feet }, to: { hips, heading }
//     turning: which way he turns to face the way (reach.mjs unwinds: out of a reach, the way
//              it twisted him)
//     states: as walk_along.mjs has them, a step apart; stance: where the last leaves him
//   walkingAt(walks, s, step) -> { hips, heading, feet, lift } or null
//     walks [{ t0, states }] in order: where the walk under way at second s (or the last begun)
//     has him, a step every `step` seconds; null before the first

import { EASE, lerp } from "../../world/milestones.mjs";
import { swinging } from "../../world/footing.mjs";
import { turnTo } from "../../world/ground.mjs";
import { add, mul } from "../../world/vectors.mjs";
import { feetBeside } from "./lifting_body.mjs";
import { walkAlong } from "./walk_along.mjs";
import { LIFT, PIVOT } from "./footwork.mjs";

// Hurrying, his footfalls straddle him: each foot lands half a stride ahead of where his hips are as
// it lands, so the feet are a stride apart about his hips and he walks tall (a foot landing beside
// the hips, the other a whole stride behind, would leave no leg room but crouched); the last lands
// beside his hips, where he stops.
function strides(states, stride) {
  const out = [states[0]];
  for (let i = 1; i < states.length; i++) {
    const s = states[i], feet = [...out[i - 1].feet], ahead = i < states.length - 1 ? stride / 2 : 0;
    feet[s.foot] = add(s.feet[s.foot], mul([Math.sin(s.heading), Math.cos(s.heading)], ahead));
    out.push({ ...s, feet });
  }
  return out;
}

// If he must turn to face the task, the last step lands turned ("we step and almost fall into a
// task", within a pivot: footwork.mjs PIVOT) and the trailing foot closes beside it, his stance
// square to the task; past a pivot, a pivot after it: the foot that didn't land last swings round,
// then the other.
export function walkTo(a, to, S, turning) {
  const w = walkAlong([a.hips, to.hips], { hips: a.hips, heading: a.heading, feet: a.feet }, 1, S.step, S.stride, turning), states = strides(w.states, S.stride), last = states[states.length - 1];
  const h = turnTo(last.heading, to.heading), before = states[states.length - 2];
  if (Math.abs(h - before.heading) <= PIVOT) {
    if (Math.abs(h - last.heading) > 0.05) {
      const goal = feetBeside(last.hips, h), feet = [...before.feet];
      feet[last.foot] = goal[last.foot];
      states[states.length - 1] = { ...last, heading: h, feet };
      states.push({ hips: last.hips, heading: h, feet: goal, foot: 1 - last.foot });
    }
  } else if (Math.abs(h - last.heading) > 0.05) {
    const goal = feetBeside(last.hips, h), f1 = last.foot === 0 ? 1 : 0, feet1 = [...last.feet];
    feet1[f1] = goal[f1];
    states.push({ hips: last.hips, heading: lerp(last.heading, h, 0.5), feet: feet1, foot: f1 }, { hips: last.hips, heading: h, feet: goal, foot: 1 - f1 });
  }
  const end = states[states.length - 1];
  return { states, seconds: (states.length - 1) * S.step, stance: { hips: end.hips, heading: end.heading, feet: end.feet } };
}

export function walkingAt(walks, s, step) {
  let at = null;
  for (const w of walks) {
    if (s < w.t0) break;
    const k = (s - w.t0) / step, i = Math.min(w.states.length - 2, Math.floor(k)), u = Math.min(1, k - i), A = w.states[i], B = w.states[i + 1], e = EASE(u);
    const f = swinging(A.feet, B.feet, B.foot, e, LIFT);
    at = { hips: lerp(A.hips, B.hips, u), heading: lerp(A.heading, B.heading, e), feet: f.feet, lift: f.lift };
  }
  return at;
}
