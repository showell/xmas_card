// A robot's pose for his rig (robot_rig.mjs), from his actor's numbers: what
// the drawing (draw/figures.mjs), the bodies' solids (bodies_indoors.mjs,
// hulls.mjs) and his plans (husband/routine_arms.mjs) build him from.
//
//   robotPose(name, o, k) -> a pose for his rig, k his scale

import { walkFeet } from "./robot_walk.mjs";

// A robot's stride, in his units (100 to the metre, times his scale).
const STRIDE = 26;

// A robot's pose for his rig (robot_rig.mjs), from his actor's numbers and
// his scale `k`: his feet walking while his speed is over 0.05 m/s
// (robot_walk.mjs: each foot planted while he passes over it) unless his
// pose plans his feet (`feet`), else standing; a robot's hands where its pose puts them while
// `pose.hands` is 1 (`h0x`..`h1s`, its units: the husband's plans, the wife's kitchen work), else the
// wife's right hand reaching by `pose.reach` (its elbow the way `pose.elbow` says, if it
// does: [forward, up, side]), other hands hanging and
// swinging with the stride, her left tucked in by `pose.tuck` (0 .. 1: robot_rig.mjs); her mouth
// open by `pose.mouth` (0 shut .. 1 wide: speaking).
export function robotPose(name, o, k) {
  const p = o.pose, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  // (Feet his pose plans, `p.feet`, come with their hips: no stride of the walk's on top.)
  const striding = moving && !p.feet, g = striding ? walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
  const held = p.hands === 1;
  const hands = held ? [0, 1].map((i) => (p[`h${i}free`] >= 1 ? null : { x: p[`h${i}x`], y: p[`h${i}y`], s: p[`h${i}s`], w: p[`h${i}w`] ?? 0, elbow: p[`h${i}ex`] == null ? null : [p[`h${i}ex`], p[`h${i}ey`], p[`h${i}es`]], elbowAt: p[`h${i}elbow`] ?? null }))
    : name === "wife" && p.reach > 0.05 ? [null, { x: 10 + 26 * p.reach, y: -56 - 10 * p.reach, s: 22, ...(p.elbow ? { elbow: p.elbow } : {}) }] : [null, null];
  return { physique: o.physique, hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (striding ? 0.05 : 0), feet: p.feet ?? g.feet, hands, mood: "calm",
    tuck: [p.tuck ?? 0, 0], droop: p.droop ?? 0, mouth: p.mouth ?? 0, headTilt: p.headTilt ?? 0, twist: p.twist ?? 0, brace: p.brace ?? 0, headTurn: p.headTurn ?? 0, armSwing: moving && (!held || p.h0free >= 1 || p.h1free >= 1) ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) * Math.min(1, Math.abs(o.speed)) : 0 };
}
