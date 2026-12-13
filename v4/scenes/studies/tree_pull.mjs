// A study, outside the story and outside the sim: from just out of the cab
// door to the tree pulled, played straight from its plans. He walks down
// the truck's side and round its rear corner on planned footprints
// (actors/husband/footwork.mjs); as his last foot plants he is in the reach
// (pose 1 of actors/husband/pull_plan.mjs), and he pulls (pose 2), the tree
// with his hand, and holds. No physics: the frames are the plans' lerps, for
// Steve's look (study.html?study=tree_pull).
// The plans are worked with the truck at the origin facing north; the study
// parks it where scene 1a does (tree_drag.mjs start), so the scene's own
// camera (study.html's "camera 1") sees it as the film will.
//
//   frames() -> the frames, as the sim stores them (world/sim.mjs)

import { planPull, PHYSIQUE, STANDING_HIP } from "../../actors/husband/pull_plan.mjs";
import { planGather } from "../../actors/husband/gather_plan.mjs";
import { planSteps } from "../../actors/husband/footwork.mjs";
import { start as worldStart } from "./tree_drag.mjs";
import { inFrame } from "../../props/tree_carry.mjs";
import { SCALE } from "../../actors/husband/size.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { rig } from "../../draw/robot/rig.mjs";
import { robotPose } from "../../draw/figures.mjs";

export const name = "the tree pull (study)";
export const cast = { husband: { steps: [{ do: "walks to the tailgate" }, { do: "steps into the reach" }, { do: "pulls" }, { do: "steps square, reaching in" }, { do: "gathers it" }, { do: "holds it" }] } };
// After the walk, pose to pose: [from, to, seconds, step, tree from, tree to, stepping]. `stepping`: his
// right foot moves in the first half, his left in the second, each lifted (the stutter step).
const AFTER_WALK = (a, b, g, trees) => [
  [a, a, 0.3, 1, trees.lying, trees.lying], [a, b, 1.0, 2, trees.lying, trees.pulled], [b, b, 0.2, 2, trees.pulled, trees.pulled],
  [b, g[0], 0.7, 3, trees.pulled, trees.pulled, true], [g[0], g[1], 0.9, 4, trees.pulled, trees.held], [g[1], g[1], 1.2, 5, trees.held, trees.held],
];
const STEP_LIFT = 0.07;
// Going round the bundle to the cradle, his right hand and elbow go this far outside the cradle's elbow, metres.
const ROUND_OUT = 0.3;
// Along a path of points, u (0 to 1) shared out equally between its legs.
const through = (pts, u) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)); return lerp(pts[i], pts[i + 1], u * n - i); };
// Walking, he leans this far forward, radians; his hips' height standing, his units.
const WALK_LEAN = 0.05, HIP = STANDING_HIP;
// Reaching in, his hands go up and over what is in their way, this much at the middle, metres.
const ARC = 0.35;
const add3 = (p, q) => p.map((v, i) => v + q[i]);
// His leg, hip to foot, metres: his hips come down when his feet are further from under them than it allows.
const LEG = ((PHYSIQUE.thigh + PHYSIQUE.shin) * SCALE) / 100;

export function frames() {
  const plan = planPull(), [a, b] = plan.poses, M = SCALE / 100, steps = planSteps({ feet: a.feet, heading: a.heading });
  const base = worldStart(), out = [], park = base.truck, c = Math.cos(park.heading), sn = Math.sin(park.heading);
  // A point of the plans' frame where the truck is parked ([x, y, z]; `flat` takes [x, z]).
  const parked = ([x, y, z]) => [park.x + x * c + z * sn, y, park.z - x * sn + z * c];
  const flat = ([x, z]) => parked([x, 0, z]);
  // His hands go to the reach from the step before he turns in to the corner (his left, on the inside
  // of the turn, up toward the bed's end it braces on before he reaches it); he leans in on his last step.
  const F = steps.falls, lastFall = F[F.length - 1], intoReach = F[F.length - 2].t, handsFrom = F[F.length - 5].t;
  const gather = planGather(plan), segments = AFTER_WALK(a, b, gather.poses, { lying: plan.tree.start, pulled: plan.tree.end, held: gather.tree.end });
  const treeAt = (s, e, u) => { const [tx, ty, tz] = parked([lerp(s.x, e.x, u), lerp(s.y, e.y, u), lerp(s.z, e.z, u)]); return { ...s, x: tx, y: ty, z: tz, heading: s.heading + park.heading, pitch: lerp(s.pitch, e.pitch, u), inBed: true, held: null, grip: null, vy: 0, resting: true }; };
  const end = steps.seconds + segments.reduce((n, sg) => n + sg[2], 0);
  for (let t = 0; t <= end + 1e-9; t += DT) {
    let hipsXZ, heading, feetXZ, lift = [0, 0], walked = 0, lean, step, reach = 0, hipY = null, A = a, B = a, u = 0, stepping = false, tree = treeAt(plan.tree.start, plan.tree.start, 0);
    if (t < steps.seconds) {
      const w = steps.at(t);
      hipsXZ = w.hips; heading = w.heading; feetXZ = w.feet; lift = w.lift; walked = w.walked;
      reach = t <= handsFrom ? 0 : EASE((t - handsFrom) / (lastFall.t - handsFrom));
      lean = lerp(WALK_LEAN, a.lean, t <= intoReach ? 0 : EASE((t - intoReach) / (lastFall.t - intoReach)));
      step = t > intoReach ? 1 : 0;
    } else {
      // Which segment, and how far through it.
      let t0 = steps.seconds, sg = segments[segments.length - 1];
      for (const x of segments) { if (t <= t0 + x[2] + 1e-9) { sg = x; break; } t0 += x[2]; }
      const k = Math.max(0, Math.min(1, (t - t0) / sg[2]));
      [A, B] = sg; u = EASE(k); step = sg[3]; reach = 1;
      const hips = lerp(A.hips, B.hips, u);
      hipsXZ = [hips[0], hips[2]]; hipY = hips[1]; heading = lerp(A.heading, B.heading, u); lean = lerp(A.lean, B.lean, u);
      // From the gather on, he holds it.
      tree = { ...treeAt(sg[4], sg[5], u), held: step >= 4 ? "husband" : null };
      stepping = !!sg[6];
      if (stepping) {
        // The stutter step: his right foot, then his left, each lifted as it goes.
        const kr = EASE(Math.min(1, k * 2)), kl = EASE(Math.max(0, k * 2 - 1));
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
      // then pose 1 to pose 2 with the pull.
      const still = { ...actor, speed: 0, pose: { ...pose } }, hung = rig(still, robotPose("husband", still, SCALE), SCALE).arms;
      pose.hands = 1;
      for (const i of [0, 1]) {
        let toHand = parked(lerp(A.hands[i], B.hands[i], u)), toElbow = parked(lerp(A.elbows[i], B.elbows[i], u));
        if (stepping && i === 1) {
          // His right arm from the bundle's top to the cradle: off the top, down its outside, and in under it.
          const outX = B.elbows[1][0] + ROUND_OUT, mz = (A.hands[1][2] + B.hands[1][2]) / 2;
          toHand = parked(through([A.hands[1], [outX, A.hands[1][1] + 0.1, mz], [outX, B.hands[1][1], B.hands[1][2]], B.hands[1]], u));
          toElbow = parked(through([A.elbows[1], [outX, A.elbows[1][1] + 0.3, mz], [outX, B.elbows[1][1] + 0.1, B.elbows[1][2]], B.elbows[1]], u));
        } else if (stepping) { toHand = add3(toHand, [0, ARC * Math.sin(Math.PI * u), 0]); toElbow = add3(toElbow, [0, ARC * Math.sin(Math.PI * u), 0]); }
        // (On the way in, up and over: lifted ARC at the middle, over the wheel and the bed's end.)
        const arc = [0, t < steps.seconds ? ARC * Math.sin(Math.PI * reach) : 0, 0];
        const [hf, hu, hs] = his(add3(lerp(hung[i].hand, toHand, reach), arc)), [ef, eu, es] = his(add3(lerp(hung[i].elbow, toElbow, reach), arc));
        Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
      }
    }
    out.push({ ...base, t, sounds: [], events: [], truck: { ...park, speed: 0, curvature: 0, size: plan.truck.size }, tree, actors: { husband: { ...actor, pose } } });
  }
  return out;
}
