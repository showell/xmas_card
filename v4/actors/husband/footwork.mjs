// His footwork from the cab door to the pull's stance, planned as an
// athlete plans it (Steve: "I know where I want my feet to be... If I would
// get there in 4.5 natural steps, I round up to 5 and then take 10% shorter
// steps"): the footprints first, then whole steps fitted to the way there.
//
//   1. Down the truck's left side, from just out of the cab door, on a line
//      clear of its wheels, to the rear corner: as many steps as STRIDE
//      makes it, rounded up, each the same length, so his LEFT foot lands
//      last, just clear of the bed's corner (CORNER_CLEAR).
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
//   planSteps(stance) -> { falls, seconds, at(t) }
//     stance: { feet: [left, right] [x, z], heading }   pull_plan.mjs pose 1
//     falls: [{ foot: 0 left | 1 right, at: [x, z], heading, t }] footfalls in order
//     at(t) -> { hips: [x, z], heading, feet: [[x, z], [x, z]], lift: [l, r], walked }
//       where he is at second t of the walk (`walked` metres, his hips' way so far)

import { SIZE as TRUCK } from "../../props/truck_size.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";

// His natural step (how far his hips go a footfall), metres, and how long a step takes, seconds; a pivot
// or a step into the reach takes TURN_STEP. His swinging foot is lifted LIFT at its highest, metres.
export const STRIDE = 0.45, STEP_TIME = 0.34, TURN_STEP = 0.45, LIFT = 0.07;
// The most he turns pivoting on one foot, radians (120 degrees).
export const PIVOT = (2 * Math.PI) / 3;
// His left foot plants this far clear of the bed's rear corner, each way, metres.
export const CORNER_CLEAR = 0.2;
// His feet are this far to either side of his hips' middle, metres (robot/rig.mjs).
const FOOT = (SIZE.hipSpread + 1) * (SCALE / 100);
// How far out from his middle his hanging arm reaches (the elbow bends out a little), metres.
const ARMS_OUT = 0.5;
// Just out of the cab door, facing west (out of it), his hips there, metres: on the line he walks
// down, his left arm clear of the wheels (the widest of the truck) by 5 cm, behind the front wheel.
const DOOR = [-(HALF_WIDTH + ARMS_OUT + 0.05), -0.6];

const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]), lerp = (a, b, u) => a + (b - a) * u, lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
// Heading h: 0 north, +pi/2 east (world/ground.mjs). His right, from his heading.
const rightOf = (h) => [Math.cos(h), -Math.sin(h)], headingOf = (v) => Math.atan2(v[0], v[1]);
// The shorter way round from heading a to b.
const turnTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function planSteps(stance) {
  const END = -TRUCK.wheelToTailgate, [L1, R1] = stance.feet;
  // The corner footprint (his left). The way: down the line he starts on till he is past the rear
  // wheel, then in to the corner, his hips beside that footprint as he comes in.
  const P = [-0.9 - CORNER_CLEAR, END - CORNER_CLEAR], lineX = DOOR[0], turnIn = [lineX, END + 0.05];
  const inward = headingOf(sub(P, turnIn)), hipsP = add(P, mul(rightOf(inward), FOOT)), way = [DOOR, turnIn, hipsP];
  const legs = way.slice(1).map((p, i) => len(sub(p, way[i]))), total = legs.reduce((a, b) => a + b, 0);
  const along = (s) => { for (let i = 0; i < legs.length; i++) { if (s <= legs[i] || i === legs.length - 1) return { p: lerp2(way[i], way[i + 1], Math.min(1, s / legs[i])), h: headingOf(sub(way[i + 1], way[i])) }; s -= legs[i]; } };
  // Whole steps, rounded up, his left foot last: the first foot is whichever makes it so.
  const n = Math.ceil(total / STRIDE - 1e-9), first = n % 2 === 1 ? 0 : 1;
  const falls = [], start = { hips: DOOR, heading: -Math.PI / 2 };
  let t = 0, h = start.heading;
  for (let i = 1; i <= n; i++) {
    const foot = (first + i - 1) % 2, q = along((total * i) / n);
    h = turnTo(h, q.h);
    t += STEP_TIME;
    const at = i === n ? P : add(q.p, mul(rightOf(h), foot === 1 ? FOOT : -FOOT));
    falls.push({ foot, at, heading: h, hips: q.p, t });
  }
  // The pivot: on his left foot, his right swings round onto its footprint, turned as far as that needs
  // but no further than PIVOT.
  // (The heading that has that footprint straight to his right of the left: right = [cos h, -sin h].)
  const r = sub(R1, P), want = turnTo(h, Math.atan2(-r[1], r[0])), hPivot = Math.max(h - PIVOT, Math.min(h, want));
  t += TURN_STEP;
  falls.push({ foot: 1, at: R1, heading: hPivot, hips: lerp2(P, R1, 0.5), t });
  // Into the reach: his left foot onto its footprint, facing the stance's way.
  t += TURN_STEP;
  falls.push({ foot: 0, at: L1, heading: turnTo(hPivot, stance.heading), hips: lerp2(L1, R1, 0.5), t });

  // Where he is at second t: between the footfall before and the one landing.
  const stand0 = { hips: start.hips, heading: start.heading, feet: [add(DOOR, mul(rightOf(start.heading), -FOOT)), add(DOOR, mul(rightOf(start.heading), FOOT))] };
  const states = [stand0];
  for (const f of falls) { const s = states[states.length - 1], feet = [...s.feet]; feet[f.foot] = f.at; states.push({ hips: f.hips, heading: f.heading, feet, t: f.t }); }
  const walkedTo = [0];
  for (let i = 1; i < states.length; i++) walkedTo.push(walkedTo[i - 1] + len(sub(states[i].hips, states[i - 1].hips)));
  function at(time) {
    let i = falls.findIndex((f) => f.t >= time);
    if (i < 0) i = falls.length - 1;
    const a = states[i], b = states[i + 1], t0 = i === 0 ? 0 : falls[i - 1].t, u = Math.max(0, Math.min(1, (time - t0) / (falls[i].t - t0)));
    const swing = falls[i].foot, feet = [...a.feet], lift = [0, 0];
    feet[swing] = lerp2(a.feet[swing], b.feet[swing], u); lift[swing] = LIFT * Math.sin(Math.PI * u);
    return { hips: lerp2(a.hips, b.hips, u), heading: lerp(a.heading, b.heading, u), feet, lift, walked: lerp(walkedTo[i], walkedTo[i + 1], u) };
  }
  return { falls, seconds: t, at, steps: n };
}
