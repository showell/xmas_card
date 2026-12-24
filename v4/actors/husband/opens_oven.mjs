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
//   restOf(stance) -> [x, z]   where his hips are as he catches his breath after it, bent over
//   recoil(f, eyes, marks) -> { seconds, frames, at(t) }   from frame f (as he stands peering, the door
//     open as the marks say), a lunge away from the steam, twisting round toward the camera, leaning
//     forward, startled, then put out, his eyes on `eyes` [x, y, z]; steadied, his hands on his knees,
//     his eyes on the ground, catching his breath; then slowly up straight, his eyes straight ahead;
//     events: "he recoils", "he catches himself", "he catches his breath"
//   steamAt(head, steam) -> bool   a puff is at his face
//   STARTLE                        seconds from the steam at his face to his recoil

import { lerp, EASE } from "../../world/milestones.mjs";
import { sub, len, add, mul } from "../../world/vectors.mjs";
import { headingTo, wrap } from "../../world/ground.mjs";
import { handleAt } from "../../furniture/oven.mjs";
import { HIP, feetBeside, PHYSIQUE, M } from "./lifting_body.mjs";
import { kneeOf as rigKnee } from "../../world/robot_rig.mjs";
import { hangRight, hang, elbowBack } from "./drag_stance.mjs";
import { walkingAt } from "./walk_to.mjs";
import { HURRYING } from "./limits.mjs";
import { bendFor, bendTime } from "./reach.mjs";
import { planFrames } from "./plan_frames.mjs";
import { elbowOf } from "./decorate/arm.mjs";

// His fingers closing on the handle, opening off it, seconds; how much further down he leans to peer
// in than the handle at its lowest took him, radians (no further than his back bends: reach.mjs).
const GRIP = 0.1, PEER = 0.25, LEAN_MOST = 0.9;
// How far out from the handle's middle his hand's middle is, metres.
const BAR = 0.05;
// The lunge: how far south of his left foot his right lands, metres; the lunge's time, and how long he
// holds it before he steadies, and straightens, seconds; his lean into it, radians; his startled
// mouth (0 shut .. 1 wide) and how long it stays open, seconds; his antenna's droop after, put out;
// and the beat after.
// Then his hands to his knees (seconds), how low his hips, how far forward he leans there, and how far
// back his hips go, metres, to keep his weight over his feet (Steve 12-24: balanced); and his breath:
// how long (Steve: "a full 700ms"), how much of it he holds the crouch, how many breaths he heaves
// there and how far his back heaves with each, radians (a whole number of breaths: it ends at the
// bend it starts at); the rest of it, he slowly straightens.
const LUNGE = { reach: 0.8, step: 0.3, hold: 0.35, recover: 0.6, lean: 0.35, mouth: 0.7, startled: 0.45, putOut: 0.35, toKnees: 0.35, kneesHip: 0.78, kneesLean: 1.0, kneesBack: 0.24, breath: 0.7, crouch: 0.2, breaths: 1, heave: 0.05 };
// Crouched, his eyes on the ground this far ahead of his hips; straightened, straight ahead this far,
// metres.
const FLOOR = 0.8, AHEAD = 4;
// His right hand up before his chest, startled; his left out to his side for balance.
const guard = (b) => add(b.shoulders[1], add(mul(b.forward, 0.3), add(mul(b.right, -0.12), [0, -0.2, 0])));
const balance = (b) => add(b.shoulders[0], add(mul(b.right, -0.4), add(mul(b.forward, 0.1), [0, -0.6, 0])));
// The steam in his face before he jerks back: long enough to see it hit him.
export const STARTLE = 0.3;
// Squared up to the oven, a moment before he goes for it (the fade in).
const READY = 0.4;
// His knee, `side` (0 left, 1 right), as the rig draws it (world/robot_rig.mjs kneeOf), from his hips
// and where his feet are (b's `feet`: plan_frames.mjs); his hand on it, its palm on the knee's top and
// front. (Peering at the oven, his right hand rests on his knee too.)
const kneeOf = (b, side) => {
  const s = side ? 1 : -1, d = [b.feet[side][0] - b.hips[0], 0, b.feet[side][1] - b.hips[2]], dot = (u, v) => u[0] * v[0] + u[2] * v[2];
  const [f, u, w] = rigKnee(PHYSIQUE, b.hips[1] / M, { dx: dot(d, b.forward) / M, ds: dot(d, b.right) / M - s * (PHYSIQUE.hipSpread + 1) }, s);
  return add([b.hips[0], 0, b.hips[2]], add(mul(b.forward, f * M), add([0, u * M, 0], mul(b.right, w * M))));
};
const onKneeOf = (side) => (b) => add(kneeOf(b, side), add(mul(b.forward, 0.04), [0, 0.07, 0]));
const onKnee = onKneeOf(1), onLeftKnee = onKneeOf(0);
// The door's outer face, open `angle`: out from the oven, turning down as it opens (furniture/oven.mjs).
const outOf = (oven, angle) => [Math.sin(oven.heading) * Math.cos(angle), -Math.sin(angle), Math.cos(oven.heading) * Math.cos(angle)];
// His right elbow, his hand on the handle (within NEAR of it): out from the door's face, up, and to
// his right, so his forearm stands off the door, open or shut; else as at decorating (decorate/arm.mjs).
const NEAR = 0.15;
const elbowFor = (oven, handle) => (b, hand, angle) => (len(sub(hand, handle(angle))) < NEAR ? add(mul(outOf(oven, angle), 0.6), add([0, 0.35, 0], mul(b.right, 0.3))) : elbowOf(b, hand));
// His face's reach for a puff: a puff this much past its own radius from his head's middle is at it.
const FACE = 0.15;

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
  return planFrames({ walkAt: (s) => walkingAt(walks, s, HURRYING.step) ?? first, bends, seconds: q1, eyesOf, marks: [{ t: 0, name: "he goes for the oven" }, { t: p0, name: "he opens the oven" }], elbowAt: elbowFor(oven, handle) });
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

// (Catching himself, his feet go on past his right foot by as much as his hips go back as he bends:
// bent, his hips are over where it landed.)
export const restOf = (stance) => lungeOf(stance).feet[1];

export function recoil(f, eyes, marks) {
  const L = LUNGE, to = lungeOf(marks.stance);
  // He yaws away from the steam, twisting round to his left toward the camera, and lunges: the right
  // foot out ahead, the left planted, leaning well forward into it (his knees giving with the spread:
  // lifting_body.mjs legRoom); then he catches himself, a step and a half on: the left foot past the
  // right, and the right up beside it.
  const h1 = f.heading + wrap(to.heading - f.heading - 2 * Math.PI * (wrap(to.heading - f.heading) > 0 ? 1 : 0));
  const s0 = { hips: f.hips, heading: f.heading, feet: f.feet, foot: 1 }, s1 = { hips: to.hips, heading: h1, feet: to.feet, foot: 1 };
  const on = add(to.feet[1], mul([Math.sin(h1), Math.cos(h1)], L.kneesBack)), square = feetBeside(on, h1);
  const s2 = { hips: on, heading: h1, feet: [square[0], to.feet[1]], foot: 0 }, s3 = { hips: on, heading: h1, feet: square, foot: 1 };
  const lunged = L.step, steady = lunged + L.hold;
  const walks = [{ t0: 0, states: [s0, s1] }, { t0: steady, states: [s1, s2, s3] }];
  // His bends: up out of his peer and forward into the lunge, his right hand startled up before his
  // chest and his left out for balance; then upright, his arms down; a beat.
  const bent = { hip: f.hip, lean: f.lean, hand: f.hands[1] };
  const lunging = { hip: HIP, lean: L.lean, hand: guard, left: balance }, up = { hip: HIP, lean: 0, hand: hangRight };
  // Then he bends, his hands on his knees, his eyes going to the ground, and catches his breath (Steve
  // 12-24: "hold the crouch and then slowly straighten his legs and raise his arms and turn his gaze
  // forward during the 700ms"): his back heaving, then up, slowly, his hands off his knees and down at
  // his sides, his eyes coming up to straight ahead. (Only then is he back to business: mitts_on.mjs.)
  const upright = steady + L.recover, down = upright + L.toKnees, held = down + L.crouch, breathed = down + L.breath;
  // (His elbows splayed out to his sides, his arms longer than the way down to his knees.)
  const knees = { hip: HIP * L.kneesHip, lean: L.kneesLean, back: L.kneesBack, hand: onKnee, left: onLeftKnee, elbows: (b) => [add(mul(b.right, -0.6), [0, 0.15, 0]), add(mul(b.right, 0.6), [0, 0.15, 0])] };
  const breathing = (u) => ({ ...knees, lean: knees.lean + L.heave * Math.sin(2 * Math.PI * L.breaths * u) });
  // (Straightening: each hand from his knee to hanging, each elbow from splayed to its usual way.)
  const rising = (u) => ({ hip: lerp(knees.hip, HIP, u), lean: lerp(knees.lean, 0, u), back: lerp(knees.back, 0, u), hand: (b) => lerp(onKnee(b), hangRight(b), u), left: (b) => lerp(onLeftKnee(b), hang(b), u),
    elbows: (b) => { const k = knees.elbows(b), e = elbowBack(b); return [lerp(k[0], e, u), lerp(k[1], e, u)]; } });
  const bends = [{ t0: 0, t1: lunged, from: bent, to: lunging }, { t0: steady, t1: upright, from: lunging, to: up }, { t0: upright, t1: down, from: up, to: knees }, { t0: down, t1: held, path: breathing }, { t0: held, t1: breathed, path: rising }];
  // His eyes: on her as he lunges; to the ground from when he has caught his balance till he is bent;
  // held there; up to straight ahead as he straightens.
  const floor = (b) => [b.hips[0] + b.forward[0] * FLOOR, 0, b.hips[2] + b.forward[2] * FLOOR], ahead = (b) => add(b.head, mul(b.forward, AHEAD));
  const share = (s, a, z) => EASE(Math.min(1, Math.max(0, (s - a) / (z - a))));
  const eyesOf = (s, b) => (s < steady ? eyes : s < held ? lerp(eyes, floor(b), share(s, steady, down)) : lerp(floor(b), ahead(b), share(s, held, breathed)));
  // His face: startled, his mouth pops open; then shut, and his antenna drops a little, put out.
  const face = (s) => ({ mouth: s < L.startled ? Math.min(1, s / 0.08) * L.mouth : Math.max(0, 1 - (s - L.startled) / 0.2) * L.mouth, droop: s < L.startled ? 0 : Math.min(1, (s - L.startled) / 0.4) * L.putOut });
  return planFrames({ walkAt: (s) => walkingAt(walks, s, L.step), bends, seconds: breathed, eyesOf, marks: [{ t: 0, name: "he recoils" }, { t: lunged, name: "he catches himself" }, { t: down, name: "he catches his breath" }], elbowAt: elbowFor(marks.oven, handleOf(marks)), angle0: marks.open, faceOf: face });
}

export const steamAt = (head, steam) => steam.some((p) => len(sub([p.x, p.y, p.z], head)) < p.r + FACE);
