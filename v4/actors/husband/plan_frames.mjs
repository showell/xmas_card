// His frames from a plan in the world (scene the-oven's routines: opens_oven.mjs, mitts_on.mjs), one
// each DT: his hips and feet where the plan's walk has him, his bend and his hands where its bends
// have them, and what else each frame carries (his eyes, the oven's door, his face, the mitts, events);
// and his body and pose at any second (pose_from.mjs), as decorate/routine.mjs lists and plays them.
//
//   planFrames({ walkAt, bends, seconds, eyesOf, marks, elbowAt?, angle0?, faceOf?, mittsOf? })
//     -> { seconds, frames, at(t) -> { body, pose, frame } }
//     walkAt(s) -> { hips, heading, feet, lift? }   (walk_to.mjs walkingAt)
//     bends [{ t0, t1, from, to } | { t0, t1, path(u) }]: from, to and path(u)'s are poses { hip, lean,
//       back?, hand, left?, door?, elbows? }: back, how far his hips go back of where the walk has them,
//       metres (bent over, his weight kept over his feet); hands points or (body) -> point (lifting_body.mjs bodyAt), the left
//       hanging where none is given; door, the oven door where his hand has it; elbows(body) -> [left,
//       right], either null for the usual
//     eyesOf(s, body, hands) -> [x, y, z]; marks [{ t, name }] (events); elbowAt(body, hand, angle) his right elbow
//     (angle: the oven door's, as last set); faceOf(s) -> pose numbers (mouth, droop); mittsOf(s, body,
//     hands) -> the mitts he has, [{ i, ...mitt }], or null

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { sub, len, add, mul } from "../../world/vectors.mjs";
import { bodyAt, legRoom } from "./lifting_body.mjs";
import { hang, elbowBack } from "./drag_stance.mjs";
import { poseFrom, speedOf } from "./pose_from.mjs";
import { elbowOf } from "./decorate/arm.mjs";
import { bentAt, handOf } from "./decorate/bends.mjs";

// His left elbow, his left hand out: out to his left and a little down.
const elbowOut = (b) => add(mul(b.right, -0.6), [0, -0.2, 0]);

export function planFrames({ walkAt, bends, seconds, eyesOf, marks, elbowAt = elbowOf, angle0 = 0, faceOf = () => ({}), mittsOf = () => null, turkeyOf = () => null }) {
  const frames = [];
  let walked = 0, was = null, angle = angle0;
  for (let n = 0; n * DT <= seconds + 1e-9; n++) {
    const s = n * DT, at = walkAt(s);
    if (was) walked += len(sub(at.hips, was)); was = at.hips;
    const { B, u } = bentAt(bends, s), raw = s >= B.t1 ? 1 : s <= B.t0 ? 0 : (s - B.t0) / (B.t1 - B.t0);
    const P = B.path ? B.path(EASE(raw)) : null, to = P ?? B.to, from = P ?? B.from, k = P ? 1 : u;
    const back = lerp(from.back ?? 0, to.back ?? 0, k), hips = [at.hips[0] - Math.sin(at.heading) * back, at.hips[1] - Math.cos(at.heading) * back];
    const hip = Math.min(lerp(from.hip, to.hip, k), legRoom(hips, at.feet)), lean = lerp(from.lean, to.lean, k);
    // (His body, and where his feet are, for a hand that goes to his knee.)
    const b = { ...bodyAt(hips, at.heading, lean, hip), feet: at.feet };
    const hand = lerp(handOf(from.hand, b), handOf(to.hand, b), k);
    const left = !from.left && !to.left ? hang(b) : lerp(handOf(from.left ?? hang, b), handOf(to.left ?? hang, b), k);
    const door = P && s >= B.t0 && P.door !== undefined ? P.door : null;
    if (door !== null) angle = door;
    // (Each elbow's way blended from pose to pose, as the hands are: its pose's, else the usual.)
    const elbowsOf = (Q) => { const e = Q.elbows?.(b) ?? [null, null]; return [e[0] ?? (Q.left ? elbowOut(b) : elbowBack(b)), e[1] ?? elbowAt(b, hand, angle)]; };
    const ef = elbowsOf(from), et = elbowsOf(to), elbows = [lerp(ef[0], et[0], k), lerp(ef[1], et[1], k)];
    // (Each event on the one frame nearest its time.)
    const own = marks.filter((m) => Math.round(m.t / DT) === n);
    frames.push({ step: 0, hips, hip, heading: at.heading, lean, feet: at.feet, lift: at.lift ?? [0, 0], walked, shoulders: b.shoulders, hands: [left, hand], bends: elbows, hangs: [!to.left && !from.left, false], holds: false, tree: null,
      head: b.head, eyes: eyesOf(s, b, [left, hand]), door, face: faceOf(s), mitts: mittsOf(s, b, [left, hand]), turkey: turkeyOf(s, b), events: own.map((m) => ({ name: m.name })) });
  }
  const at = (t) => {
    const i = Math.max(0, Math.min(frames.length - 1, Math.round(t / DT))), f = frames[i], p = frames[Math.max(0, i - 1)];
    const { body, pose } = poseFrom({ ...f, speed: speedOf(f, p) }, t);
    return { body, pose: { ...pose, ...f.face }, frame: f };
  };
  return { seconds, frames, at };
}
