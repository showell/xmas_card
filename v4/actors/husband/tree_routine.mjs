// His routine for the tree, from just out of the cab door to his break on
// the lawn, played straight from its plans: he walks down the truck's side
// and round its rear corner on planned footprints (footwork.mjs); as his
// last foot plants he is in the reach (pose 1 of pull_plan.mjs); he pulls
// the tree till its centre of gravity is at the bed's end (pose 2); keeping
// his grip on the netting he backs up with it held level till most of it is
// off the bed (slide_off_plan.mjs, pose 3); he lets go (pose 4), and it tips
// over the bed's rear edge and comes to lean against the back of the truck.
// Then he takes it by the butt and drags it round the truck's rear and out
// onto the lawn toward `toward`, and where `till` holds he lets go and the butt drops (drag_plan.mjs).
// The frames are the plans' lerps (the pull's segments: pull_segments.mjs),
// the tree's tipping and its drag (played at any pace: drag_frame_at.mjs);
// his arms are solved each frame (routine_arms.mjs). The scene's tasks
// (husband/plays.mjs) play them phase by phase. (Worked out in
// the tree pull study, retired 12-20: git has it.)
// The plans are worked with the truck at the origin facing north; the
// routine places them where the truck stands (truck_frame.mjs).
//
//   PHASES                         the phases, in order (names)
//   routine(truck, toward, till?) -> { seconds, phases: { [name]: [from, to] seconds }, falls: [from, to], at(t) }
//     truck: { x, z, heading } where it stands; toward: [x, z] where he drags it toward (its middle
//     would come to lie there); till(tree), the tree where it stands: he drops it at his first step it holds
//     at(t) -> { body: { x, z, heading, speed, odometer, physique }, pose, tree, sounds, phase }
//       his body and pose, the tree and the sounds made, t seconds from just out of the cab door
//       (pose 0 of the walk); `phase` the index into PHASES
//     falls: the seconds the tree tips on its own, let go (its physics' pace, not his)
//   LIFTED_TRUCK                   the truck the plans are worked for (props/truck_size.mjs LIFTED)

import { planPull } from "./pull_plan.mjs";
import { PHYSIQUE, STANDING_HIP } from "./lifting_body.mjs";
import { planSlideOff } from "./slide_off_plan.mjs";
import { planSteps } from "./footwork.mjs";
import { planDrag } from "./drag_plan.mjs";
import { parkedFrame } from "./truck_frame.mjs";
import { pullSegments } from "./pull_segments.mjs";
import { dragFrameAt } from "./drag_frame_at.mjs";
import { armsInto } from "./routine_arms.mjs";
import { inFrame } from "../../world/body_frame.mjs";
import { SCALE } from "./size.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
export { LIFTED as LIFTED_TRUCK } from "../../props/truck_size.mjs";

export const PHASES = ["walks to the tailgate", "steps into the reach", "pulls", "backs up with it", "lets go", "watches it settle", "takes the butt", "lifts it off the bed", "drags it", "drops it", "takes a break"];
// A segment's `stepping` (pull_segments.mjs): one foot moves in the first half, the other in the
// second, each lifted this high, metres.
const STEP_LIFT = 0.07;
// Walking, he leans this far forward, radians; his hips' height standing, his units.
const WALK_LEAN = 0.05, HIP = STANDING_HIP;
// His leg, hip to foot, metres: his hips come down when his feet are further from under them than it allows.
const LEG = ((PHYSIQUE.thigh + PHYSIQUE.shin) * SCALE) / 100;

export function routine(park, toward, till) {
  const plan = planPull(), [a] = plan.poses, M = SCALE / 100, steps = planSteps({ feet: a.feet, heading: a.heading });
  const off = planSlideOff(plan);
  const { point: parked, flat, tree: placed, toPlans } = parkedFrame(park);
  const lying = plan.tree.start, { segments, dropSeconds } = pullSegments(plan, off, placed);
  // His hands go to the reach from the step before he turns in to the corner (his left, on the inside
  // of the turn, up toward the rail it braces on); he leans in on his last step.
  const F = steps.falls, lastFall = F[F.length - 1], intoReach = F[F.length - 2].t, handsFrom = F[F.length - 5].t;
  const drag = planDrag(plan, off, toPlans(toward), till && ((tr) => till(placed(tr)))), dragFrom = steps.seconds + segments.reduce((n, sg) => n + sg.seconds, 0) + DT;
  const seconds = dragFrom + drag.seconds - DT;
  let t0 = steps.seconds;
  for (const x of segments) { x.t0 = t0; t0 += x.seconds; }
  const letGo = segments.find((x) => x.letsGo).t0;
  const dragAt = (k) => dragFrameAt(drag.frames, k);

  // Where he is at second t, in the plans' frame, and what of the plans is under way.
  function state(t) {
    let hipsXZ, heading, feetXZ, lift = [0, 0], walked = 0, lean, step, reach = 0, hipY = null, A = a, B = a, u = 0, tree = placed(lying), sg = null, df = null, sounds = [];
    if (t >= dragFrom - 1e-9) {
      df = dragAt((t - dragFrom) / DT);
      ({ heading, lean, step, walked, lift } = df);
      sounds = df.sounds.map((s) => { const p = flat(s.at); return { ...s, at: [p[0], p[2]] }; });
      hipsXZ = df.hips; hipY = df.hip; feetXZ = df.feet; reach = 1;
      // (Off the bed once he drags it; resting once it has dropped.)
      tree = { ...placed(df.tree), inBed: df.step < 8, resting: df.step === 10 };
    } else if (t < steps.seconds) {
      const w = steps.at(t);
      hipsXZ = w.hips; heading = w.heading; feetXZ = w.feet; lift = w.lift; walked = w.walked;
      reach = t <= handsFrom ? 0 : EASE((t - handsFrom) / (lastFall.t - handsFrom));
      lean = lerp(WALK_LEAN, a.lean, t <= intoReach ? 0 : EASE((t - intoReach) / (lastFall.t - intoReach)));
      step = t > intoReach ? 1 : 0;
    } else {
      // Which segment, and how far through it.
      sg = segments.find((x) => t <= x.t0 + x.seconds + 1e-9) ?? segments[segments.length - 1];
      const k = Math.max(0, Math.min(1, (t - sg.t0) / sg.seconds));
      A = sg.from; B = sg.to; u = EASE(k); step = sg.step; reach = 1;
      const hips = lerp(A.hips, B.hips, u);
      hipsXZ = [hips[0], hips[2]]; hipY = hips[1]; heading = lerp(A.heading, B.heading, u); lean = lerp(A.lean, B.lean, u);
      tree = sg.tree(u, t < letGo ? 0 : t - letGo);
      if (sg.stepping) {
        // A step with each foot, each lifted as it goes: his right, then his left; backing up, his front
        // (left) foot first, so his feet come together rather than spread and his hips don't sink.
        const first = EASE(Math.min(1, k * 2)), second = EASE(Math.max(0, k * 2 - 1));
        const [kl, kr] = sg.stepping === "front foot first" ? [first, second] : [second, first];
        feetXZ = [lerp(A.feet[0], B.feet[0], kl), lerp(A.feet[1], B.feet[1], kr)];
        lift = [STEP_LIFT * Math.sin(Math.PI * kl), STEP_LIFT * Math.sin(Math.PI * kr)];
      } else feetXZ = lerp(A.feet, B.feet, u);
    }
    return { hipsXZ, heading, feetXZ, lift, walked, lean, step, reach, hipY, A, B, u, tree, sg, df, sounds };
  }
  // His speed at second t, m/s: his hips' way since the frame before, along his heading (backing, negative).
  function speedAt(t, s) {
    if (t < DT / 2) return 0;
    const p = state(t - DT).hipsXZ, d = [s.hipsXZ[0] - p[0], s.hipsXZ[1] - p[1]];
    return (d[0] * Math.sin(s.heading) + d[1] * Math.cos(s.heading)) / DT;
  }

  function at(t) {
    const s = state(t), { hipsXZ, heading, feetXZ, lift, walked, lean, step, reach, hipY, A, B, u, tree, sg, df, sounds } = s;
    const H = flat(hipsXZ), me = { x: H[0], z: H[2], heading: heading + park.heading };
    const his = (p) => inFrame(me, p).map((v) => v / M);
    // His hips come down as far as his feet, spread, need (each leg no longer than it is).
    const spread = Math.max(...feetXZ.map((f) => Math.hypot(f[0] - hipsXZ[0], f[1] - hipsXZ[1])));
    const legs = (Math.sqrt(Math.max(0, LEG * LEG - spread * spread)) / M) * 0.99, hip = Math.min(hipY === null ? HIP : hipY / M, legs);
    const pose = { hip, lean, twist: 0, brace: 1, droop: 0, headTurn: 0, headTilt: 0.2, hands: 0 };
    pose.feet = feetXZ.map((f, i) => { const q = his(flat(f)); return { dx: q[0], ds: q[2] - (i === 0 ? -1 : 1) * (PHYSIQUE.hipSpread + 1), lift: lift[i] / M }; });
    const body = { ...me, speed: speedAt(t, s), yaw: 0, odometer: walked, physique: PHYSIQUE };
    // (On the way in, his hands up and over: lifted at the middle, over the wheel and the bed's end; and
    // his left hand off the rail as he pulls, up and back over the wall's end before it drops.)
    const lifting = (i) => (t < steps.seconds ? Math.sin(Math.PI * reach) : sg?.leftOff && i === 0 ? Math.sin(Math.PI * u) : 0);
    if (reach > 0) armsInto(pose, body, { t, parked, his, df, A, B, u, reach, lifting });
    return { body, pose, tree, sounds, phase: step };
  }
  // Each phase's seconds, from its first frame to the first frame of the next.
  const firsts = [];
  for (let n = 0, t = 0; t <= seconds + 1e-9; n++, t = n * DT) { const p = at(t).phase; if (firsts[p] === undefined) firsts[p] = t; }
  const phases = Object.fromEntries(PHASES.map((name, i) => [name, [firsts[i], firsts[i + 1] ?? seconds + DT]]));
  return { seconds, phases, falls: [letGo, letGo + dropSeconds], at };
}
