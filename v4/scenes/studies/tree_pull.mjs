// A study, outside the story and outside the sim: from just out of the cab
// door to the tree off the truck, played straight from its plans. He walks
// down the truck's side and round its rear corner on planned footprints
// (actors/husband/footwork.mjs); as his last foot plants he is in the reach
// (pose 1 of actors/husband/pull_plan.mjs); he pulls the tree till its
// centre of gravity is at the bed's end (pose 2); keeping his grip on the
// netting he backs up with it held level till most of it is off the bed
// (actors/husband/slide_off_plan.mjs, pose 3); he lets go (pose 4), and it
// tips over the bed's rear edge and comes to lean against the back of the
// truck. Then he takes it by the butt and drags it round the truck's rear and
// out onto the lawn, and about halfway to the door he lets go and the butt
// drops (actors/husband/drag_plan.mjs). No sim: the frames are the plans'
// lerps, the tree's tipping and its drag, for
// Steve's look (study.html?study=tree_pull).
// The plans are worked with the truck at the origin facing north; the study
// parks it where scene 1a does (`start`), so the scene's own
// camera (study.html's "camera 1") sees it as the film will.
//
//   frames() -> the frames, as the sim stores them (world/sim.mjs)

import { planPull, PHYSIQUE, STANDING_HIP, bent } from "../../actors/husband/pull_plan.mjs";
import { planSlideOff } from "../../actors/husband/slide_off_plan.mjs";
import { planSteps } from "../../actors/husband/footwork.mjs";
import { planDrag } from "../../actors/husband/drag_plan.mjs";
import { PLAN } from "../../world/plan.mjs";
import { SPOTS } from "../../world/places.mjs";
import { start as tripodStart } from "../../crew/tripod.mjs";
import * as husband from "../../actors/husband.mjs";
import { inFrame } from "../../props/tree_carry.mjs";
import { SCALE } from "../../actors/husband/size.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { rig } from "../../draw/robot/rig.mjs";
import { robotPose } from "../../draw/figures.mjs";

export const name = "the tree pull (study)";
// The truck parked where the plan parks it (world/plan.mjs `park`), a little askew, as he parks it in
// scene 1a; nobody else on the lot, and no crew: the world the frames are drawn in.
const ASKEW = 0.15;
function worldStart() {
  const [x, z] = PLAN.park, at = SPOTS.seat;
  return {
    truck: { x, z, heading: ASKEW, speed: 0, curvature: 0 },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, bed: null, held: null, grip: null, vy: 0, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    camera: tripodStart(),
    crew: {},
    actors: { husband: { ...husband.start([at[0], at[1], ASKEW]), riding: false, gettingOut: true } },
  };
}
const STEPS = ["walks to the tailgate", "steps into the reach", "pulls", "backs up with it", "lets go", "watches it settle", "takes the butt", "lifts it off the bed", "drags it", "drops it", "takes a break"];
export const cast = { husband: { steps: STEPS.map((d) => ({ do: d })) } };
// After the walk, pose to pose, each { from, to, seconds, step (of STEPS), tree(u, since) (the tree, u
// the eased share of the segment, since the seconds since he let go), stepping, leftOff, letsGo }.
// `stepping`: one foot moves in the first half, the other in the second, each lifted.
const STEP_LIFT = 0.07;
// Walking, he leans this far forward, radians; his hips' height standing, his units.
const WALK_LEAN = 0.05, HIP = STANDING_HIP;
// Reaching in, his hands go up and over what is in their way, this much at the middle, metres.
const ARC = 0.35;
const add3 = (p, q) => p.map((v, i) => v + q[i]), sub3 = (p, q) => p.map((v, i) => v - q[i]), mid3 = (p, q) => p.map((v, i) => (v + q[i]) / 2);
// A hand no further from its shoulder than the arm reaches (a hair short of straight).
function within(S, H) { const d = sub3(H, S), n = Math.hypot(...d), most = ARM * 0.999; return n <= most ? H : add3(S, d.map((v) => (v * most) / n)); }
// His leg, hip to foot, metres: his hips come down when his feet are further from under them than it allows.
const LEG = ((PHYSIQUE.thigh + PHYSIQUE.shin) * SCALE) / 100, ARM = ((PHYSIQUE.upper + PHYSIQUE.fore) * SCALE) / 100;
// Seconds he watches it lie, once it has come to rest.
const WATCH = 1.2;

export function frames() {
  const plan = planPull(), [a, b] = plan.poses, M = SCALE / 100, steps = planSteps({ feet: a.feet, heading: a.heading });
  const off = planSlideOff(plan), [dragged, released] = off.poses;
  const base = worldStart(), out = [], park = base.truck, c = Math.cos(park.heading), sn = Math.sin(park.heading);
  // A point of the plans' frame where the truck is parked ([x, y, z]; `flat` takes [x, z]).
  const parked = ([x, y, z]) => [park.x + x * c + z * sn, y, park.z - x * sn + z * c];
  const flat = ([x, z]) => parked([x, 0, z]);
  // A tree of the plans' frame where the truck is parked.
  const placed = (tr) => { const [x, y, z] = parked([tr.x, tr.y, tr.z]); return { ...tr, x, y, z, heading: tr.heading + park.heading, inBed: true, held: null, grip: null, vy: 0, resting: true }; };
  const between = (s, e) => (u) => placed({ ...s, x: lerp(s.x, e.x, u), y: lerp(s.y, e.y, u), z: lerp(s.z, e.z, u), pitch: lerp(s.pitch ?? 0, e.pitch ?? 0, u) });
  // Let go, it tips: its angle frame by frame (slide_off_plan.mjs), then still.
  const falling = (u, since) => placed(off.tree.at(off.drop[Math.min(off.drop.length - 1, Math.floor(since / DT))]));
  const dropSeconds = off.drop.length * DT;
  const lying = plan.tree.start, pulled = plan.tree.end;
  const segments = [
    { from: a, to: a, seconds: 0.3, step: 1, tree: between(lying, lying) },
    { from: a, to: b, seconds: 1.0, step: 2, tree: between(lying, pulled), leftOff: true },
    { from: b, to: b, seconds: 0.2, step: 2, tree: between(pulled, pulled) },
    { from: b, to: dragged, seconds: 0.9, step: 3, tree: between(pulled, off.tree.dragged), stepping: "front foot first" },
    { from: dragged, to: released, seconds: 0.2, step: 4, tree: falling, letsGo: true },
    { from: released, to: released, seconds: Math.max(0, dropSeconds - 0.2) + WATCH, step: 5, tree: falling },
  ];
  // His hands go to the reach from the step before he turns in to the corner (his left, on the inside
  // of the turn, up toward the rail it braces on); he leans in on his last step.
  const F = steps.falls, lastFall = F[F.length - 1], intoReach = F[F.length - 2].t, handsFrom = F[F.length - 5].t;
  // The halfway spot, in the plans' frame.
  const toPlans = ([x, z]) => { const dx = x - park.x, dz = z - park.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
  const drag = planDrag(plan, off, toPlans(SPOTS.halfway)), dragFrom = steps.seconds + segments.reduce((n, sg) => n + sg.seconds, 0) + DT;
  const end = dragFrom + drag.seconds - DT;
  let letGo = null;
  for (let t = 0; t <= end + 1e-9; t += DT) {
    let hipsXZ, heading, feetXZ, lift = [0, 0], walked = 0, lean, step, reach = 0, hipY = null, A = a, B = a, u = 0, tree = placed(lying), sg = null, df = null, sounds = [];
    if (t >= dragFrom - 1e-9) {
      df = drag.frames[Math.min(drag.frames.length - 1, Math.round((t - dragFrom) / DT))];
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
      let t0 = steps.seconds;
      sg = segments[segments.length - 1];
      for (const x of segments) { if (t <= t0 + x.seconds + 1e-9) { sg = x; break; } t0 += x.seconds; }
      const k = Math.max(0, Math.min(1, (t - t0) / sg.seconds));
      A = sg.from; B = sg.to; u = EASE(k); step = sg.step; reach = 1;
      if (sg.letsGo && letGo === null) letGo = t0;
      const hips = lerp(A.hips, B.hips, u);
      hipsXZ = [hips[0], hips[2]]; hipY = hips[1]; heading = lerp(A.heading, B.heading, u); lean = lerp(A.lean, B.lean, u);
      tree = sg.tree(u, letGo === null ? 0 : t - letGo);
      if (sg.stepping) {
        // A step with each foot, each lifted as it goes: his right, then his left; backing up, his front
        // (left) foot first, so his feet come together rather than spread and his hips don't sink.
        const first = EASE(Math.min(1, k * 2)), second = EASE(Math.max(0, k * 2 - 1));
        const [kl, kr] = sg.stepping === "front foot first" ? [first, second] : [second, first];
        feetXZ = [lerp(A.feet[0], B.feet[0], kl), lerp(A.feet[1], B.feet[1], kr)];
        lift = [STEP_LIFT * Math.sin(Math.PI * kl), STEP_LIFT * Math.sin(Math.PI * kr)];
      } else feetXZ = lerp(A.feet, B.feet, u);
    }
    const H = flat(hipsXZ), me = { x: H[0], z: H[2], heading: heading + park.heading };
    const his = (p) => inFrame(me, p).map((v) => v / M);
    // His hips come down as far as his feet, spread, need (each leg no longer than it is).
    const spread = Math.max(...feetXZ.map((f) => Math.hypot(f[0] - hipsXZ[0], f[1] - hipsXZ[1])));
    const legs = (Math.sqrt(Math.max(0, LEG * LEG - spread * spread)) / M) * 0.99, hip = Math.min(hipY === null ? HIP : hipY / M, legs);
    const pose = { hip, lean, twist: 0, brace: 1, droop: 0, headTurn: 0, headTilt: 0.2, hands: 0 };
    pose.feet = feetXZ.map((f, i) => { const q = his(flat(f)); return { dx: q[0], ds: q[2] - (i === 0 ? -1 : 1) * (PHYSIQUE.hipSpread + 1), lift: lift[i] / M }; });
    const actor = { ...base.actors.husband, ...me, speed: t < intoReach ? 1.3 : 0, yaw: 0, odometer: walked, riding: false, gettingOut: false, step, physique: PHYSIQUE };
    if (reach > 0) {
      // His arms: from hanging (as the rig hangs them in this pose) to pose 1 as his last foot lands,
      // then pose to pose. Each frame his hand goes where the motion puts it (a hand that hangs in both
      // poses hangs from his shoulder as it is now), and his elbow is solved from his shoulder as it is now,
      // with the arm's two lengths, bent the way the poses either side bend it (pull_plan.mjs `bent`): so
      // the arm is whole in every frame.
      const still = { ...actor, speed: 0, pose: { ...pose } }, hung = rig(still, robotPose("husband", still, SCALE), SCALE).arms;
      pose.hands = 1;
      for (const i of [0, 1]) {
        if (df) {
          // Dragging: his hand where the plan puts it (a hanging hand from his shoulder as it is now), his
          // elbow the way the plan bends it. The tree was placed from that hand, so it must be in reach.
          const S = hung[i].shoulder, toHand = df.hangs[i] ? add3(S, sub3(parked(df.hands[i]), parked(df.shoulders[i]))) : parked(df.hands[i]);
          const hand = within(S, toHand);
          if (df.holds && i === 1 && Math.hypot(...sub3(hand, toHand)) > 0.01) throw new Error(`[tree pull study] at ${t.toFixed(2)} s his hand is ${Math.hypot(...sub3(hand, toHand)).toFixed(2)} m short of the tree it holds`);
          const elbow = bent(S, hand, sub3(parked(df.bends[i]), parked([0, 0, 0])));
          const [hf, hu, hs] = his(hand), [ef, eu, es] = his(elbow);
          Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
          continue;
        }
        const S = hung[i].shoulder, bendOf = (P) => sub3(parked(P.elbows[i]), mid3(parked(P.shoulders[i]), parked(P.hands[i])));
        const hangs = A.hangs?.[i] && B.hangs?.[i];
        const toHand = hangs ? add3(S, lerp(sub3(parked(A.hands[i]), parked(A.shoulders[i])), sub3(parked(B.hands[i]), parked(B.shoulders[i])), u)) : parked(lerp(A.hands[i], B.hands[i], u));
        // (On the way in, up and over: lifted ARC at the middle, over the wheel and the bed's end; and his
        // left hand off the rail as he pulls, up and back over the wall's end before it drops.)
        const lifting = t < steps.seconds ? Math.sin(Math.PI * reach) : sg?.leftOff && i === 0 ? Math.sin(Math.PI * u) : 0;
        const arc = [0, ARC * lifting, 0];
        const hand = add3(lerp(hung[i].hand, toHand, reach), arc);
        const way = lerp(sub3(hung[i].elbow, mid3(S, hung[i].hand)), lerp(bendOf(A), bendOf(B), u), reach);
        const elbow = bent(S, within(S, hand), way);
        const [hf, hu, hs] = his(within(S, hand)), [ef, eu, es] = his(elbow);
        Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
      }
    }
    out.push({ ...base, t, sounds, events: [], truck: { ...park, speed: 0, curvature: 0, size: plan.truck.size }, tree, actors: { husband: { ...actor, pose } } });
  }
  return out;
}
