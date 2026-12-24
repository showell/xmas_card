// He opens the oven (scene the-oven, Steve 12-24): standing at it, he steps back to give himself room,
// and, impatient, yanks its door open with his bare hand, a little wider than she did, and leans right over the gap, not foreseeing the
// steam; it jets up into his face, a startled beat (STARTLE), and he recoils: his head jerks away
// from it, his body after, twisting toward the camera, and lunges forward, startled and a little put
// out, down onto his hands on the floor; up to his hands on his knees, he catches his breath, and
// slowly straightens. Planned whole, as his decorating is (decorate/routine.mjs), in two parts: the
// opening, played straight from its plan; then, from however he stands peering when the steam
// reaches him, the recoil. Nothing in it is timed but by his body's limits (limits.mjs HURRYING), save
// the recoil's jerk (JERK), which is quicker than any reach. Metres and radians, in the world.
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
//   recoil(f, marks) -> { seconds, frames, at(t) }   from frame f (as he stands peering, the door
//     open as the marks say), a lunge away from the steam, twisting round toward the camera, leaning
//     forward, his head leading, his eyes away from the steam, startled, then put out; down onto his
//     hands on the floor, his eyes on the ground; up to his hands on his knees, catching his breath;
//     then slowly up straight, his eyes straight ahead;
//     events: "he recoils", "he catches himself", "he catches his breath"
//   opensWide(f, marks, mitts, onHands) -> { seconds, frames, at(t) }   from frame f (his mitts on, as
//     mitts_on.mjs leaves him), he turns back to the oven the shorter way, steps to his stance, takes the
//     handle in his mitted right hand and swings the door on down, nearly flat (WIDE), no quicker than
//     a careful hand (props/steam.mjs CAREFUL: the steam mostly gone by now, Steve 12-24), and looks
//     in at the turkey; mitts the world's, onHands which each hand wears;
//     events: "he opens the oven wide", "the turkey shows"
//   WIDE                           how far he opens it, wide, radians: about flat, a shelf
//   wideElbow(b, hand) -> his right elbow, his hand low at the oven: up over it, back toward him
//   steamAt(head, steam) -> bool   a puff is at his face
//   STARTLE                        seconds from the steam at his face to his recoil
//   JERK                           seconds of the recoil his head and body jerk away (his head quicker
//                                  than at leisure, then: husband.mjs)

import { lerp, EASE } from "../../world/milestones.mjs";
import { sub, len, add, mul } from "../../world/vectors.mjs";
import { headingTo, wrap } from "../../world/ground.mjs";
import { handleAt, onDoor } from "../../furniture/oven.mjs";
import { HIP, feetBeside, PHYSIQUE, M, PALM } from "./lifting_body.mjs";
import { kneeOf as rigKnee } from "../../world/robot_rig.mjs";
import { hangRight, hang, elbowBack } from "./drag_stance.mjs";
import { walkingAt } from "./walk_to.mjs";
import { HURRYING } from "./limits.mjs";
import { bendFor, bendTime } from "./reach.mjs";
import { planFrames } from "./plan_frames.mjs";
import { elbowOf } from "./decorate/arm.mjs";
import { wornOn } from "./mitts_on.mjs";
import { CAREFUL } from "../../props/steam.mjs";

// His fingers closing on the handle, opening off it, seconds; how much further down he leans to peer
// in than the handle at its lowest took him, radians (no further than his back bends: reach.mjs).
const GRIP = 0.1, PEER = 0.25, LEAN_MOST = 0.9;
// How far out from the handle's middle his hand's middle is, metres.
const BAR = 0.05;
// The recoil (Steve 12-24: "his head actually kind of turns before his body"): how long his head leads
// his body away from the steam, seconds; how far south of his left foot his right lands, metres, and
// the lunge's time; his lean into it, radians; then down onto his hands on the floor (seconds), his
// hips' share of standing there and his lean, radians, and how long he stays down; then up to his
// hands on his knees as his feet come under him, a step each; his startled mouth (0 shut .. 1 wide)
// and how long it stays open, seconds; his antenna's droop after, put out.
// On his knees: how low his hips, how far forward he leans, and how far back his hips go, metres, to
// keep his weight over his feet (Steve 12-24: balanced); and his breath: how long (Steve: "more like
// 2800ms"), how much of it he holds the crouch, how many breaths he heaves there and how far his back
// heaves with each, radians (a whole number of breaths: it ends at the bend it starts at); the rest
// of it, he slowly straightens.
const LUNGE = { lead: 0.1, reach: 0.8, step: 0.3, lean: 0.6, toFloor: 0.25, floorHip: 0.7, floorLean: 1.35, floorHold: 0.4, mouth: 0.7, startled: 0.65, putOut: 0.35,
  kneesHip: 0.78, kneesLean: 1.0, kneesBack: 0.24, breath: 2.8, crouch: 1.0, breaths: 2, heave: 0.05 };
// His eyes leave the steam at once, round to his left as far as his head turns (radians, from where
// he faced), and come on round ahead of his body to the way he lunges, this far off and this far below
// his eyes, metres. Down, his hands on the floor this far ahead of his
// hips and to either side, metres. Crouched, his eyes on the ground this far ahead of his hips;
// straightened, straight ahead this far, metres.
export const JERK = LUNGE.lead + LUNGE.step;
const AWAY = { round: 1.4, off: 3, down: 0.6 }, HANDS = { ahead: 0.7, side: 0.2 }, FLOOR = 0.8, AHEAD = 4;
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

export function recoil(f, marks) {
  const L = LUNGE, to = lungeOf(marks.stance);
  // The steam in his face, his head jerks away first; a moment on, his body follows: he yaws away,
  // twisting round to his left toward the camera, and lunges, the right foot out ahead, the left
  // planted, pitching forward, his right hand up before his chest, his left out for balance; and on
  // down, to catch himself on his hands on the floor. A moment there; then he pushes up to his hands
  // on his knees, his feet coming under him, a step and a half on: the left foot past the right, and
  // the right up beside it.
  const h1 = f.heading + wrap(to.heading - f.heading - 2 * Math.PI * (wrap(to.heading - f.heading) > 0 ? 1 : 0));
  const s0 = { hips: f.hips, heading: f.heading, feet: f.feet, foot: 1 }, s1 = { hips: to.hips, heading: h1, feet: to.feet, foot: 1 };
  // (Bent, his hips go back by kneesBack, to restOf: his feet are that far on.)
  const on = add(restOf(marks.stance), mul([Math.sin(h1), Math.cos(h1)], L.kneesBack)), square = feetBeside(on, h1);
  const s2 = { hips: on, heading: h1, feet: [square[0], to.feet[1]], foot: 0 }, s3 = { hips: on, heading: h1, feet: square, foot: 1 };
  const landed = L.lead + L.step, floored = landed + L.toFloor, pushed = floored + L.floorHold, down = pushed + 2 * L.step;
  const walks = [{ t0: L.lead, states: [s0, s1] }, { t0: pushed, states: [s1, s2, s3] }], first = { ...s0, lift: [0, 0] };
  const bent = { hip: f.hip, lean: f.lean, hand: f.hands[1] };
  const lunging = { hip: HIP, lean: L.lean, hand: guard, left: balance };
  const onFloor = (side) => (b) => add([b.hips[0], PALM, b.hips[2]], add(mul(b.forward, HANDS.ahead), mul(b.right, (side ? 1 : -1) * HANDS.side)));
  const floor_ = { hip: HIP * L.floorHip, lean: L.floorLean, hand: onFloor(1), left: onFloor(0), elbows: (b) => [add(mul(b.right, -0.6), mul(b.forward, -0.3)), add(mul(b.right, 0.6), mul(b.forward, -0.3))] };
  // Then he catches his breath, his hands on his knees, his eyes on the ground (Steve 12-24: "hold the
  // crouch and then slowly straighten his legs and raise his arms and turn his gaze forward"): his back
  // heaving, then up, slowly, his hands off his knees and down at his sides, his eyes coming up to
  // straight ahead. (Only then is he back to business: mitts_on.mjs.)
  const held = down + L.crouch, breathed = down + L.breath;
  // (His elbows splayed out to his sides, his arms longer than the way down to his knees.)
  const knees = { hip: HIP * L.kneesHip, lean: L.kneesLean, back: L.kneesBack, hand: onKnee, left: onLeftKnee, elbows: (b) => [add(mul(b.right, -0.6), [0, 0.15, 0]), add(mul(b.right, 0.6), [0, 0.15, 0])] };
  const breathing = (u) => ({ ...knees, lean: knees.lean + L.heave * Math.sin(2 * Math.PI * L.breaths * u) });
  // (Straightening: each hand from his knee to hanging, each elbow from splayed to its usual way.)
  const rising = (u) => ({ hip: lerp(knees.hip, HIP, u), lean: lerp(knees.lean, 0, u), back: lerp(knees.back, 0, u), hand: (b) => lerp(onKnee(b), hangRight(b), u), left: (b) => lerp(onLeftKnee(b), hang(b), u),
    elbows: (b) => { const k = knees.elbows(b), e = elbowBack(b); return [lerp(k[0], e, u), lerp(k[1], e, u)]; } });
  const bends = [{ t0: L.lead, t1: landed, from: bent, to: lunging }, { t0: landed, t1: floored, from: lunging, to: floor_ }, { t0: pushed, t1: down, from: floor_, to: knees }, { t0: down, t1: held, path: breathing }, { t0: held, t1: breathed, path: rising }];
  // His eyes: away from the steam, round to his left and down, his head leading his body; to the
  // ground as he goes down onto his hands; there till he straightens, then up to straight ahead.
  const away = (s, b) => { const a = lerp(f.heading - AWAY.round, h1, share(s, 0, landed)); return add(b.head, [Math.sin(a) * AWAY.off, -AWAY.down, Math.cos(a) * AWAY.off]); };
  const floor = (b) => [b.hips[0] + b.forward[0] * FLOOR, 0, b.hips[2] + b.forward[2] * FLOOR], ahead = (b) => add(b.head, mul(b.forward, AHEAD));
  const share = (s, a0, z) => EASE(Math.min(1, Math.max(0, (s - a0) / (z - a0))));
  const eyesOf = (s, b) => (s < held ? lerp(away(s, b), floor(b), share(s, landed, floored)) : lerp(floor(b), ahead(b), share(s, held, breathed)));
  // His face: startled, his mouth pops open; then shut, and his antenna drops a little, put out.
  const face = (s) => ({ mouth: s < L.startled ? Math.min(1, s / 0.08) * L.mouth : Math.max(0, 1 - (s - L.startled) / 0.2) * L.mouth, droop: s < L.startled ? 0 : Math.min(1, (s - L.startled) / 0.4) * L.putOut });
  return planFrames({ walkAt: (s) => walkingAt(walks, s, L.step) ?? first, bends, seconds: breathed, eyesOf, marks: [{ t: 0, name: "he recoils" }, { t: floored, name: "he catches himself" }, { t: down, name: "he catches his breath" }], elbowAt: elbowFor(marks.oven, handleOf(marks)), angle0: marks.open, faceOf: face });
}

// Wide open, radians; his steps back to the oven, seconds; the beat after, looking in, seconds.
// He stands this much further back than to open it (metres): the door comes down toward his knees.
// By its handle he takes it down this far (radians): past it, the handle turns under the door.
export const WIDE = 1.5;
const WIDE_STEP = 0.35, LOOK_IN = 1.0, WIDE_BACK = 0.2, HANDLED = 0.9;
// His mitt flat on the door's inner face, this share of the way up it from the hinge, metres off it.
const pressAt = (oven) => (angle) => onDoor(oven, angle, 0.7, -0.05);
// Going over the door's top edge, how high his hand lifts, metres.
const OVER = 0.25;

// Taking the door on down, his hand low at it, his elbow stays up over his hand and back toward him,
// clear of the door as it comes down flat (elbowFor's, along the door's face, would go under his hand).
const LOW_HAND = 0.7;
export const wideElbow = (b, hand) => (hand[1] < LOW_HAND ? add(add(mul(b.forward, -0.15), mul(b.right, 0.25)), [0, 0.45, 0]) : elbowOf(b, hand));

export function opensWide(f, marks, mitts, onHands) {
  const { stance, open } = marks, h1 = f.heading + wrap(stance.heading - f.heading);
  const hips = [stance.hips[0] - Math.sin(stance.heading) * WIDE_BACK, stance.hips[1] - Math.cos(stance.heading) * WIDE_BACK], st = { hips, heading: h1, feet: feetBeside(hips, h1) };
  // Back to the oven, the shorter way round, two steps: the right foot, then the left beside it.
  const mid = add(f.hips, mul(sub(st.hips, f.hips), 0.5)), feet = st.feet;
  const walks = [{ t0: 0, states: [{ hips: f.hips, heading: f.heading, feet: f.feet, foot: 1 }, { hips: mid, heading: f.heading + (h1 - f.heading) * 0.6, feet: [f.feet[0], feet[1]], foot: 0 }, { ...st, foot: 1 }] }];
  const stepped = 2 * WIDE_STEP, handle = handleOf(marks);
  const standing = { hip: f.hip, lean: f.lean, hand: f.hands[1], left: f.hands[0] };
  const grab = { ...bendFor(st.hips, st.heading, st.feet, handle(open), 1), hand: handle(open) };
  const t0 = stepped, t1 = t0 + bendTime(standing, grab, 0.5);
  // Down with it, carefully (no quicker than CAREFUL), by its handle till the handle turns under the
  // door (HANDLED); then he lets go of it and presses the door on down, his mitt flat on its inner face
  // near its top edge.
  const along = (a0, a1, at) => (u) => { const a = a0 + (a1 - a0) * u; return { ...bendFor(st.hips, st.heading, st.feet, at(a), 1), hand: at(a), door: a }; };
  const pull = along(open, HANDLED, handle), press = along(HANDLED, WIDE, pressAt(marks.oven));
  const p0 = t1 + GRIP, p1 = p0 + (HANDLED - open) / (0.8 * CAREFUL), r0 = p1 + GRIP, r1 = r0 + bendTime(pull(1), press(0), 0.4), w1 = r1 + (WIDE - HANDLED) / (0.8 * CAREFUL);
  // From the handle over the door's top edge to its inner face, his hand lifting clear of the edge.
  const over = (u) => { const a = pull(1).hand, z = press(0).hand, hand = add(add(a, mul(sub(z, a), u)), [0, OVER * Math.sin(Math.PI * u), 0]); return { ...bendFor(st.hips, st.heading, st.feet, hand, 1), hand }; };
  // He lets go and straightens a little, looking in.
  const low = press(1), look = { hip: HIP, lean: Math.min(LEAN_MOST, low.lean * 0.5), hand: hangRight };
  const q0 = w1 + GRIP, q1 = q0 + bendTime(low, look, 0.4);
  const bends = [
    { t0: 0, t1: 0, from: standing, to: standing },
    { t0, t1, from: standing, to: grab },
    { t0: p0, t1: p1, from: grab, path: pull },
    { t0: r0, t1: r1, path: over },
    { t0: r1, t1: w1, from: press(0), path: press },
    { t0: q0, t1: q1, from: { ...low, door: undefined }, to: look },
  ];
  const inside = add(handleAt(marks.oven, 0, 0), [0, -0.25, 0.3]);
  const base = [...mitts].sort((a, b) => a.i - b.i);
  const mittsOf = (s, b, [lh, rh]) => [wornOn(base[onHands[0]], b, lh, 0), wornOn(base[onHands[1]], b, rh, 1)].map((m, k) => ({ ...m, i: onHands[k] })).sort((a, b) => a.i - b.i);
  return planFrames({ walkAt: (s) => walkingAt(walks, s, WIDE_STEP), bends, seconds: q1 + LOOK_IN, eyesOf: (s) => (s < p0 ? handle(open) : inside), marks: [{ t: p0, name: "he opens the oven wide" }, { t: w1, name: "the turkey shows" }], elbowAt: wideElbow, angle0: open, faceOf: () => f.face ?? {}, mittsOf });
}

export const steamAt = (head, steam) => steam.some((p) => len(sub([p.x, p.y, p.z], head)) < p.r + FACE);
