// He opens the oven (scene the-oven, Steve 12-24): standing at it, he steps back to give himself room,
// and, impatient, yanks its door open with his bare hand, a little wider than she did, and leans right over the gap, not foreseeing the
// steam; it jets up into his face, a startled beat (STARTLE), and he recoils: he yaws away from it,
// twisting toward the camera, and lunges forward, startled and a little put out, and catches himself.
// Planned whole, as his decorating is (decorate/routine.mjs), in two parts: the opening, played
// straight from its plan; then, from however he stands peering when the steam reaches him, the
// recoil. Nothing in it is timed but by his body's limits (limits.mjs HURRYING), save the recoil's
// jerk, which is quicker than any reach (RECOIL). Metres and radians, in the world.
//
//   opening(marks) -> { seconds, frames, at(t) }
//     marks: { start, stance: { hips [x, z], heading } (where he stands at first, and where he steps
//              back to, to open it), oven (its piece), open (radians), grip (metres right of the handle's
//              middle, as the oven faces) }
//     frames as decorate/routine.mjs lists them, each with `head` [x, y, z], `eyes`, `door` (the oven
//     door's angle while his hand has it, else null) and `events`: "he goes for the oven" (at once),
//     "he opens the oven" (as the door starts to come)
//   lungeOf(stance) -> { hips, heading, feet }   where his lunge out of the steam lands him
//   recoil(f, eyes, marks) -> { seconds, frames, at(t) }   from frame f (as he stands peering, the door
//     open as the marks say), a lunge away from the steam, twisting round toward the camera, leaning
//     forward, startled, then put out; his eyes on `eyes` [x, y, z]; events: "he recoils", "he
//     catches himself"
//   steamAt(head, steam) -> bool   a puff is at his face
//   STARTLE                        seconds from the steam at his face to his recoil

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { sub, len, add, mul } from "../../world/vectors.mjs";
import { headingTo, wrap } from "../../world/ground.mjs";
import { handleAt } from "../../furniture/oven.mjs";
import { bodyAt, HIP, feetBeside, legRoom } from "./lifting_body.mjs";
import { hang, hangRight, elbowBack } from "./drag_stance.mjs";
import { walkingAt } from "./walk_to.mjs";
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
// The lunge: how far south of his left foot his right lands, metres; the lunge's time, and how long he
// holds it before he steadies, and straightens, seconds; his lean into it, radians; his startled
// mouth (0 shut .. 1 wide) and how long it stays open, seconds; his antenna's droop after, put out;
// and the beat after.
const LUNGE = { reach: 0.8, step: 0.3, hold: 0.35, recover: 0.5, lean: 0.35, mouth: 0.7, startled: 0.45, putOut: 0.35, beat: 1.0 };
// His right hand up before his chest, startled; his left out to his side for balance.
const guard = (b) => add(b.shoulders[1], add(mul(b.forward, 0.3), add(mul(b.right, -0.12), [0, -0.2, 0])));
const balance = (b) => add(b.shoulders[0], add(mul(b.right, -0.4), add(mul(b.forward, 0.1), [0, -0.6, 0])));
const elbowOut = (b) => add(mul(b.right, -0.6), [0, -0.2, 0]);
// The steam in his face before he jerks back: long enough to see it hit him.
export const STARTLE = 0.3;
// Squared up to the oven, a moment before he goes for it (the fade in).
const READY = 0.4;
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
function framesOf(walkAt, bends, seconds, eyesOf, marksT, elbowAt, angle0 = 0, faceOf = () => ({})) {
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
    // (His left hangs, unless a bend takes it out: `left`.)
    const left = B.path || (!B.from.left && !to.left) ? hang(b) : lerp(handOf(B.from.left ?? hang, b), handOf(to.left ?? hang, b), u), out = !B.path && (B.from.left || to.left);
    const own = marksT.filter((m) => Math.abs(m.t - s) < DT / 2), door = B.path && s >= B.t0 ? to.door : null;
    if (door !== null) angle = door;
    frames.push({ step: 0, hips: at.hips, hip, heading: at.heading, lean, feet: at.feet, lift: at.lift ?? [0, 0], walked, shoulders: b.shoulders, hands: [left, hand], bends: [out ? elbowOut(b) : elbowBack(b), elbowAt(b, hand, angle)], hangs: [true, false], holds: false, tree: null,
      head: b.head, eyes: eyesOf(s), door, face: faceOf(s), events: own.map((m) => ({ name: m.name })) });
  }
  const at = (t) => {
    const i = Math.max(0, Math.min(frames.length - 1, Math.round(t / DT))), f = frames[i], p = frames[Math.max(0, i - 1)];
    const { body, pose } = poseFrom({ ...f, speed: speedOf(f, p) }, t);
    return { body, pose: { ...pose, ...f.face }, frame: f };
  };
  return { seconds, frames, at };
}

export function opening(marks) {
  const { start, stance, oven, open } = marks, st = { ...stance, feet: feetBeside(stance.hips, stance.heading) };
  // First, two steps back from the oven, the left then the right: he knows his height, and gives
  // himself room to lean to it (Steve 12-24).
  const from = { hips: start.hips, heading: start.heading, feet: feetBeside(start.hips, start.heading) };
  const half = add(from.hips, mul(sub(st.hips, from.hips), 0.5));
  const back = [{ ...from, foot: 1 }, { hips: half, heading: st.heading, feet: [st.feet[0], from.feet[1]], foot: 0 }, { ...st, foot: 1 }];
  const walks = [{ t0: READY, states: back }], stepped = READY + 2 * HURRYING.step;
  const handle = handleOf(marks);
  // Down to the handle, as little as reaches it (reach.mjs).
  const UP = { hip: HIP, lean: 0, hand: hangRight }, grab = { ...bendFor(st.hips, st.heading, st.feet, handle(0), 1), hand: handle(0) };
  const t0 = stepped, t1 = t0 + bendTime(UP, grab, 0.5);
  // The door, yanked open wide: his hand with its handle all the way, bent as little as keeps it.
  const low = { ...bendFor(st.hips, st.heading, st.feet, handle(open), 1), hand: handle(open) };
  const p0 = t1 + GRIP, p1 = p0 + bendTime(grab, low, len(sub(handle(open), handle(0))));
  const pull = (u) => ({ ...bendFor(st.hips, st.heading, st.feet, handle(open * u), 1), hand: handle(open * u), door: open * u });
  // He lets go, and leans right over the gap to peer in, his hand on his knee (hanging, it would go
  // into the open door below him).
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
  const first = { ...from, lift: [0, 0] };
  return framesOf((s) => walkingAt(walks, s, HURRYING.step) ?? first, bends, q1, eyesOf, [{ t: 0, name: "he goes for the oven" }, { t: p0, name: "he opens the oven" }], elbowFor(oven, handle));
}

// Where his hand takes the handle, the door open `angle`: round the bar's outside (his forearm,
// thicker than hers, would touch the door from its middle).
const handleOf = ({ oven, grip }) => (angle) => add(handleAt(oven, angle, grip), mul(outOf(oven, angle), BAR));

// His lunge out of the steam (Steve 12-24: "he should lunge and twist enough that his right foot
// comes almost directly south of his left foot"), from his stance at the oven: the left foot planted,
// the right landing LUNGE.reach due south of it, his hips between them, facing the way it went
// (south, his full face to the camera in the south-west corner).
export function lungeOf(stance) {
  const left = feetBeside(stance.hips, stance.heading)[0], right = [left[0], left[1] - LUNGE.reach];
  return { hips: [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2], heading: headingTo(left, right), feet: [left, right] };
}

export function recoil(f, eyes, marks) {
  const L = LUNGE, to = lungeOf(marks.stance);
  // He yaws away from the steam, twisting round to his left toward the camera, and lunges: the right
  // foot out ahead, the left planted, leaning well forward into it (his knees giving with the spread:
  // lifting_body.mjs legRoom); then he catches himself, the left foot up beside the right.
  const h1 = f.heading + wrap(to.heading - f.heading - 2 * Math.PI * (wrap(to.heading - f.heading) > 0 ? 1 : 0));
  const s0 = { hips: f.hips, heading: f.heading, feet: f.feet, foot: 1 }, s1 = { hips: to.hips, heading: h1, feet: to.feet, foot: 1 };
  const square = feetBeside(to.feet[1], h1), s2 = { hips: to.feet[1], heading: h1, feet: square, foot: 0 };
  const lunged = L.step, steady = lunged + L.hold;
  const walks = [{ t0: 0, states: [s0, s1] }, { t0: steady, states: [s1, s2] }];
  // His bends: up out of his peer and forward into the lunge, his right hand startled up before his
  // chest and his left out for balance; then upright, his arms down; a beat.
  const bent = { hip: f.hip, lean: f.lean, hand: f.hands[1] };
  const lunging = { hip: HIP, lean: L.lean, hand: guard, left: balance }, up = { hip: HIP, lean: 0, hand: hangRight };
  const bends = [{ t0: 0, t1: lunged, from: bent, to: lunging }, { t0: steady, t1: steady + L.recover, from: lunging, to: up }];
  // His face: startled, his mouth pops open; then shut, and his antenna drops a little, put out.
  const face = (s) => ({ mouth: s < L.startled ? Math.min(1, s / 0.08) * L.mouth : Math.max(0, 1 - (s - L.startled) / 0.2) * L.mouth, droop: s < L.startled ? 0 : Math.min(1, (s - L.startled) / 0.4) * L.putOut });
  return framesOf((s) => walkingAt(walks, s, L.step), bends, steady + L.recover + L.beat, () => eyes, [{ t: 0, name: "he recoils" }, { t: lunged, name: "he catches himself" }], elbowFor(marks.oven, handleOf(marks)), marks.open, face);
}

export const steamAt = (head, steam) => steam.some((p) => len(sub([p.x, p.y, p.z], head)) < p.r + FACE);
