// He opens the oven (scene the-oven, Steve 12-24): in through the kitchen doorway in haste, to the
// oven, and he yanks its door open with his bare hand, wider than she did and leaning further down to
// it; he peers in, bent, till the steam that billows out reaches his face, and then he recoils: a
// quick step back, straightening and turning away from it, toward her, his hand up before his face.
// Planned whole, as his decorating is (decorate/routine.mjs), in two parts: the opening, played
// straight from its plan; then, from however he stands peering when the steam reaches him, the
// recoil. Nothing in it is timed but by his body's limits (limits.mjs HURRYING), save the recoil's
// jerk, which is quicker than any reach (RECOIL). Metres and radians, in the world.
//
//   opening(marks) -> { seconds, frames, at(t) }
//     marks: { from: { hips [x, z], heading }, stance: { hips, heading }, oven (its piece), open (radians),
//              grip (metres right of the handle's middle, as the oven faces) }
//     frames as decorate/routine.mjs lists them, each with `head` [x, y, z], `eyes`, `door` (the oven
//     door's angle while his hand has it, else null) and `events`: "he comes in" (as he sets off), "he
//     opens the oven" (as the door starts to come)
//   recoil(f, away, marks) -> { seconds, frames, at(t) }   from frame f (as he stands peering, the door
//     open as the marks say), away from the steam, turning toward `away` [x, y, z] (whom he turns
//     to); events: "he recoils"
//   steamAt(head, steam) -> bool   a puff is at his face

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { sub, len, add, mul } from "../../world/vectors.mjs";
import { headingTo } from "../../world/ground.mjs";
import { handleAt } from "../../furniture/oven.mjs";
import { bodyAt, HIP, feetBeside, legRoom } from "./lifting_body.mjs";
import { hang, hangRight, elbowBack } from "./drag_stance.mjs";
import { walkTo, walkingAt } from "./walk_to.mjs";
import { HURRYING } from "./limits.mjs";
import { bendFor, bendTime } from "./reach.mjs";
import { poseFrom, speedOf } from "./pose_from.mjs";
import { elbowOf } from "./decorate/arm.mjs";
import { bentAt, handOf } from "./decorate/bends.mjs";

// His fingers closing on the handle, opening off it, seconds; how much further down he leans to peer
// in than the handle at its lowest took him, radians (no further than his back bends: reach.mjs).
const GRIP = 0.1, PEER = 0.25, LEAN_MOST = 0.9;
// How far out from the handle's middle his hand's middle is, metres.
const BAR = 0.05;
// The recoil: each of its two steps back, and his straightening, seconds (a jerk, not a reach); how
// far back he steps, metres; how long his hand stays up, and the beat after it comes down.
const RECOIL = { step: 0.2, straighten: 0.3, back: 0.4, handUp: 0.6, handDown: 0.4, beat: 1.0 };
// His right hand on his right knee, bent: forward of his hips and a little out.
const onKnee = (b) => add(b.hips, add(mul(b.forward, 0.35), add(mul(b.right, 0.15), [0, 0.02, 0])));
// The door's outer face, open `angle`: out from the oven, turning down as it opens (furniture/oven.mjs).
const outOf = (oven, angle) => [Math.sin(oven.heading) * Math.cos(angle), -Math.sin(angle), Math.cos(oven.heading) * Math.cos(angle)];
// His right elbow, his hand on the handle (within NEAR of it): out from the door's face, up, and to
// his right, so his forearm stands off the door, open or shut; else as at decorating (decorate/arm.mjs).
const NEAR = 0.15;
const elbowFor = (oven, handle) => (b, hand, angle) => (len(sub(hand, handle(angle))) < NEAR ? add(mul(outOf(oven, angle), 0.6), add([0, 0.35, 0], mul(b.right, 0.3))) : elbowOf(b, hand));
// His face's reach for a puff: a puff this much past its own radius from his head's middle is at it.
const FACE = 0.15;

// His frames, one each DT: his hips and feet where `walkAt(s)` has them (walk_to.mjs walkingAt), his
// bend from his bends ({ t0, t1, from, to }: from and to { hip, lean, hand }; a bend's `path(u)` in
// place of `to` where it follows something, its door too).
function framesOf(walkAt, bends, seconds, eyesOf, marksT, elbowAt, angle0 = 0) {
  const frames = [];
  let walked = 0, was = null, angle = angle0;
  for (let n = 0; n * DT <= seconds + 1e-9; n++) {
    const s = n * DT;
    const at = walkAt(s);
    if (was) walked += len(sub(at.hips, was)); was = at.hips;
    const { B, u } = bentAt(bends, s), raw = s >= B.t1 ? 1 : s <= B.t0 ? 0 : (s - B.t0) / (B.t1 - B.t0);
    const to = B.path ? B.path(EASE(raw)) : B.to;
    const lean = B.path ? to.lean : lerp(B.from.lean, to.lean, u), hip = Math.min(B.path ? to.hip : lerp(B.from.hip, to.hip, u), legRoom(at.hips, at.feet));
    const b = bodyAt(at.hips, at.heading, lean, hip);
    const hand = B.path ? to.hand : lerp(handOf(B.from.hand, b), handOf(to.hand, b), u);
    const own = marksT.filter((m) => Math.abs(m.t - s) < DT / 2), door = B.path && s >= B.t0 ? to.door : null;
    if (door !== null) angle = door;
    frames.push({ step: 0, hips: at.hips, hip, heading: at.heading, lean, feet: at.feet, lift: at.lift ?? [0, 0], walked, shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), elbowAt(b, hand, angle)], hangs: [true, false], holds: false, tree: null,
      head: b.head, eyes: eyesOf(s), door, events: own.map((m) => ({ name: m.name })) });
  }
  const at = (t) => {
    const i = Math.max(0, Math.min(frames.length - 1, Math.round(t / DT))), f = frames[i], p = frames[Math.max(0, i - 1)];
    return { ...poseFrom({ ...f, speed: speedOf(f, p) }, t), frame: f };
  };
  return { seconds, frames, at };
}

export function opening(marks) {
  const { from, stance, oven, open, grip } = marks, S = HURRYING;
  const a = { hips: from.hips, heading: from.heading, feet: feetBeside(from.hips, from.heading) };
  // In, in his haste: whole steps (walk_to.mjs), the last landing turned to face the oven.
  const w = walkTo(a, stance, S, 1), st = w.stance;
  const handle = handleOf(marks);
  // A step before he gets there, down to the handle, as little as reaches it (reach.mjs).
  const UP = { hip: HIP, lean: 0, hand: hangRight }, grab = { ...bendFor(st.hips, st.heading, st.feet, handle(0), 1), hand: handle(0) };
  const t0 = Math.max(0, w.seconds - S.step), t1 = t0 + bendTime(UP, grab, 0.5);
  // The door, yanked open wide: his hand with its handle all the way, bent as little as keeps it.
  const low = { ...bendFor(st.hips, st.heading, st.feet, handle(open), 1), hand: handle(open) };
  const p0 = t1 + GRIP, p1 = p0 + bendTime(grab, low, len(sub(handle(open), handle(0))));
  const pull = (u) => ({ ...bendFor(st.hips, st.heading, st.feet, handle(open * u), 1), hand: handle(open * u), door: open * u });
  // He lets go, and leans further down to peer in, his hand on his knee (hanging, it would go into
  // the open door below him).
  const peer = { hip: low.hip, lean: Math.min(LEAN_MOST, low.lean + PEER), hand: onKnee };
  const q0 = p1 + GRIP, q1 = q0 + bendTime(low, peer, 0.3);
  const bends = [
    { t0: 0, t1: 0, from: UP, to: UP },
    { t0, t1, from: UP, to: grab },
    { t0: p0, t1: p1, from: grab, path: pull },
    { t0: q0, t1: q1, from: { ...low, hand: handle(open) }, to: peer },
  ];
  const mouth = add(handleAt(oven, 0, 0), [0, -0.25, 0.3]);
  const eyesOf = (s) => (s < p0 ? handle(0) : mouth);
  const walks = [{ t0: 0, states: w.states, seconds: w.seconds }];
  return framesOf((s) => walkingAt(walks, s, S.step), bends, q1, eyesOf, [{ t: 0, name: "he comes in" }, { t: p0, name: "he opens the oven" }], elbowFor(oven, handle));
}

// Where his hand takes the handle, the door open `angle`: round the bar's outside (his forearm,
// thicker than hers, would touch the door from its middle).
const handleOf = ({ oven, grip }) => (angle) => add(handleAt(oven, angle, grip), mul(outOf(oven, angle), BAR));

export function recoil(f, away, marks) {
  const h0 = f.heading, back = mul([Math.sin(h0), Math.cos(h0)], -RECOIL.back), end = add(f.hips, back);
  // He turns away from the steam toward whom he turns to, as he steps back: left foot, then right.
  const h1 = headingTo(end, [away[0], away[2]]), feet = feetBeside(end, h1), mid = add(f.hips, mul(back, 0.6));
  const states = [{ hips: f.hips, heading: h0, feet: f.feet, foot: 1 }, { hips: mid, heading: lerp(h0, h1, 0.6), feet: [feet[0], f.feet[1]], foot: 0 }, { hips: end, heading: h1, feet, foot: 1 }];
  const walks = [{ t0: 0, states, seconds: 2 * HURRYING.step }];
  // Straight up, a little back, his hand up before his face; it comes down; a beat.
  const bent = { hip: f.hip, lean: f.lean, hand: f.hands[1] }, guard = (b) => add(b.head, add(mul(b.forward, 0.3), add(mul(b.right, 0.08), [0, -0.12, 0])));
  const up = { hip: HIP, lean: -0.05, hand: guard }, down = { hip: HIP, lean: 0, hand: hangRight };
  const u1 = RECOIL.straighten, d0 = u1 + RECOIL.handUp, d1 = d0 + RECOIL.handDown;
  const bends = [{ t0: 0, t1: u1, from: bent, to: up }, { t0: d0, t1: d1, from: up, to: down }];
  // (His steps at the recoil's own pace, quicker than his hurry's.)
  return framesOf((s) => walkingAt(walks, Math.min(s, 2 * RECOIL.step) * (HURRYING.step / RECOIL.step), HURRYING.step), bends, d1 + RECOIL.beat, () => away, [{ t: 0, name: "he recoils" }], elbowFor(marks.oven, handleOf(marks)), marks.open);
}

export const steamAt = (head, steam) => steam.some((p) => len(sub([p.x, p.y, p.z], head)) < p.r + FACE);
