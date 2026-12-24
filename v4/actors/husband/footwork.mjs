// His footwork from his seat in the cab to the pull's stance, planned as an
// athlete plans it (Steve: "I know where I want my feet to be... If I would
// get there in 4.5 natural steps, I round up to 5 and then take 10% shorter
// steps"): the footprints first, then whole steps fitted to the way there.
//
//   1. Out of the cab door and, turning as he comes out, down the truck's
//      left side on a line clear of its wheels, to the rear corner: one way,
//      never a stop on it (Steve: "His motion from the truck door to the back
//      of the truck needs to be fast and efficient... turn the corner
//      efficiently, and face in the direction that he's walking"): as many
//      steps as STRIDE makes it, rounded up, each the same length, so his
//      LEFT foot lands last, just clear of the bed's corner (CORNER_CLEAR).
//   2. The pivot: on that left foot, his body rigid, his right foot swings
//      round (at most PIVOT, Steve: "up to 120 degrees") and lands on its
//      stance footprint.
//   3. His left foot steps onto its stance footprint, and as it lands he is
//      in the reach (Steve: "straight into the reach as the last foot plants").
//
// Worked in the truck's frame (truck at the origin facing north, x east,
// z north), metres, as pull_plan.mjs is. His hips go straight from where
// they are at one footfall to the next, his heading too; the foot in the
// air goes straight to its next footprint, lifted LIFT at the middle.
//
//   planSteps(stance) -> { falls, seconds, at(t), out: { falls, seconds, at(t) } }
//     stance: { feet: [left, right] [x, z], heading }   pull_plan.mjs pose 1
//     falls: [{ foot: 0 left | 1 right, at: [x, z], heading, t }] footfalls in order
//     at(t) -> { hips: [x, z], heading, feet: [[x, z], [x, z]], lift: [l, r], walked }
//       where he is at second t of the walk (`walked` metres, his hips' way so far)
//     The walk is in two: `out`, from his seat out of the door to the corner onto the line,
//     whose end, in stride, is where the rest starts (its second 0).

import { SIZE as TRUCK } from "../../props/truck_size.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";
import { lerp } from "../../world/milestones.mjs";
import { headingOf, turnTo, rightOf, legsOf } from "../../world/ground.mjs";
import { add, sub, mul, len } from "../../world/vectors.mjs";
import { FOOT, feetBeside } from "./lifting_body.mjs";
import { swinging } from "../../world/footing.mjs";

// His natural step (how far his hips go a footfall), metres, and how long a step takes, seconds; a pivot
// or a step into the reach takes TURN_STEP. His swinging foot is lifted LIFT at its highest, metres.
export const STRIDE = 0.45, STEP_TIME = 0.34, TURN_STEP = 0.45, LIFT = 0.07;
// The most he turns pivoting on one foot, radians (120 degrees).
export const PIVOT = (2 * Math.PI) / 3;
// His left foot plants this far clear of the bed's rear corner, each way, metres.
export const CORNER_CLEAR = 0.2;
// How far out from his middle his hanging arm reaches (the elbow bends out a little), metres.
const ARMS_OUT = 0.5;
// He starts in his seat (truck.mjs carryRider), facing the truck's nose. Out of the cab door, the
// corner he turns, his hips there, metres: on the line he walks down, his left arm clear of the
// wheels (the widest of the truck) by 5 cm, behind the front wheel.
const SEAT = [-TRUCK.seatLeft, -TRUCK.seatBack], DOOR = [-(HALF_WIDTH + ARMS_OUT + 0.05), -0.6];


export function planSteps(stance) {
  const END = -TRUCK.wheelToTailgate, [L1, R1] = stance.feet;
  // The corner footprint (his left). The way: out of the door to the line; then down it till he is
  // past the rear wheel, then in to the corner, his hips beside that footprint as he comes in.
  const P = [-0.9 - CORNER_CLEAR, END - CORNER_CLEAR], lineX = DOOR[0], turnIn = [lineX, END + 0.05];
  const inward = headingOf(sub(P, turnIn)), hipsP = add(P, mul(rightOf(inward), FOOT)), out = [SEAT, DOOR], down = [DOOR, turnIn, hipsP];
  // Whole steps down the line, rounded up, his left foot last: its first foot is whichever makes it so;
  // and whole steps out of the door, rounded up, the last of them with his other foot.
  const n = Math.ceil(legsOf(down).total / STRIDE - 1e-9), first = n % 2 === 1 ? 0 : 1;
  const m = Math.ceil(legsOf(out).total / STRIDE - 1e-9), firstOut = (((1 - first - (m - 1)) % 2) + 2) % 2;
  const gettingOut = walkOf({ hips: SEAT, heading: 0, feet: feetBeside(SEAT, 0) }, stepsAlong(out, m, firstOut, 0));
  const [last] = gettingOut.states.slice(-1), falls = stepsAlong(down, n, first, last.heading, P);
  let h = falls[falls.length - 1].heading, t = falls[falls.length - 1].t;
  // The pivot: on his left foot, his right swings round onto its footprint, turned as far as that needs
  // but no further than PIVOT.
  // (The heading that has that footprint straight to his right of the left: right = [cos h, -sin h].)
  const r = sub(R1, P), want = turnTo(h, Math.atan2(-r[1], r[0])), hPivot = Math.max(h - PIVOT, Math.min(h, want));
  t += TURN_STEP;
  falls.push({ foot: 1, at: R1, heading: hPivot, hips: lerp(P, R1, 0.5), t });
  // Into the reach: his left foot onto its footprint, facing the stance's way.
  t += TURN_STEP;
  falls.push({ foot: 0, at: L1, heading: turnTo(hPivot, stance.heading), hips: lerp(L1, R1, 0.5), t });
  const down_ = walkOf({ hips: last.hips, heading: last.heading, feet: last.feet }, falls);
  // The corner onto the line, rounded (Steve: "turn the corner efficiently, and face in the direction
  // that he's walking"): from halfway through his last step out to halfway through his first step down,
  // his hips go round a curve (a quadratic Bézier with the corner its control point), facing along it.
  const before = gettingOut.states[gettingOut.states.length - 2].hips, after = falls[0].hips, half = STEP_TIME / 2;
  const from = lerp(before, DOOR, 0.5), to = lerp(DOOR, after, 0.5);
  const round = (w, s) => {
    const p = add(add(mul(from, (1 - s) ** 2), mul(DOOR, 2 * s * (1 - s))), mul(to, s * s)), v = add(mul(sub(DOOR, from), 2 * (1 - s)), mul(sub(to, DOOR), 2 * s));
    return { ...w, hips: p, heading: turnTo(w.heading, headingOf(v)) };
  };
  const outAt = (t) => (t > gettingOut.seconds - half ? round(gettingOut.at(t), (t - gettingOut.seconds + half) / STEP_TIME) : gettingOut.at(t));
  const at = (t) => (t < half ? round(down_.at(t), 0.5 + t / STEP_TIME) : t < STEP_TIME ? { ...down_.at(t), heading: turnTo(down_.at(t).heading, headingOf(sub(after, DOOR))) } : down_.at(t));
  return { falls, seconds: down_.seconds, at, steps: n, out: { ...gettingOut, at: outAt } };
}

// Footfalls along a way: k whole steps of one length, from `foot`, turning from heading h to each
// leg's way as he comes to it, a step every STEP_TIME from second 0; the last on `last`, if given.
function stepsAlong(way, k, foot, h, last) {
  const { legs, total } = legsOf(way), falls = [];
  const along = (s) => { for (let i = 0; i < legs.length; i++) { if (s <= legs[i] || i === legs.length - 1) return { p: lerp(way[i], way[i + 1], Math.min(1, s / legs[i])), h: headingOf(sub(way[i + 1], way[i])) }; s -= legs[i]; } };
  for (let i = 1; i <= k; i++, foot = 1 - foot) {
    const q = along((total * i) / k);
    h = turnTo(h, q.h);
    const at = i === k && last ? last : add(q.p, mul(rightOf(h), foot === 1 ? FOOT : -FOOT));
    falls.push({ foot, at, heading: h, hips: q.p, t: i * STEP_TIME });
  }
  return falls;
}

// A walk from `start` ({ hips, heading, feet }) over its footfalls: where he is at second t, between
// the footfall before and the one landing.
function walkOf(start, falls) {
  const states = [start];
  for (const f of falls) { const s = states[states.length - 1], feet = [...s.feet]; feet[f.foot] = f.at; states.push({ hips: f.hips, heading: f.heading, feet, t: f.t }); }
  const walkedTo = [0];
  for (let i = 1; i < states.length; i++) walkedTo.push(walkedTo[i - 1] + len(sub(states[i].hips, states[i - 1].hips)));
  function at(time) {
    let i = falls.findIndex((f) => f.t >= time);
    if (i < 0) i = falls.length - 1;
    const a = states[i], b = states[i + 1], t0 = i === 0 ? 0 : falls[i - 1].t, u = Math.max(0, Math.min(1, (time - t0) / (falls[i].t - t0)));
    const { feet, lift } = swinging(a.feet, b.feet, falls[i].foot, u, LIFT);
    return { hips: lerp(a.hips, b.hips, u), heading: lerp(a.heading, b.heading, u), feet, lift, walked: lerp(walkedTo[i], walkedTo[i + 1], u) };
  }
  return { falls, states, seconds: falls[falls.length - 1].t, at };
}
