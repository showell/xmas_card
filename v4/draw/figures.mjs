// The figure of one actor, by name: the dog and the cat from their rigs
// (dog/figure.mjs, cat/figure.mjs), the husband and the wife from the
// robot's (robot/figure.mjs), each seen truly from every angle. The house
// asks for the cat's, since he is seen through his window. A figure
// reads only its actor's numbers: position, heading, speed, odometer and
// pose; the dog also his posture, gaze and what he looks at. This module
// turns a robot's actor numbers into a pose for his rig; a pose the robot
// can't show truly is refused (robot/build.mjs canDraw), never drawn wrong.
//
//   figure(cam, name, o, t, load?) -> { d, draw(ctx), name }   cam a projected
//                              camera (crew/projection.mjs); o the actor's
//                              stored numbers; t the frame's time (seconds);
//                              load(parts), for a robot, what he holds,
//                              painted among his parts (robot/figure.mjs)
//   robotPose(name, o, k) -> a pose for his rig (robot/rig.mjs), k his scale

import { walkFeet } from "./robot/walk.mjs";
import { dogFigure } from "./dog/figure.mjs";
import { catFigure } from "./cat/figure.mjs";
import { robotFigure } from "./robot/figure.mjs";
import { COLOURS, WIFE, canDraw } from "./robot/build.mjs";
import { SCALE as HUSBAND_SCALE } from "../actors/husband/size.mjs";

// A robot's stride, in his units (100 to the metre, times his scale).
const STRIDE = 26;

// A robot's pose for his rig (robot/rig.mjs), from his actor's numbers and
// his scale `k`: his feet walking while his speed is over 0.05 m/s
// (robot/walk.mjs: each foot planted while he passes over it) unless his
// pose plans his feet (`feet`), else standing; the husband's hands where his pose puts them while
// `pose.hands` is 1 (`h0x`..`h1s`, his units), the
// wife's right hand reaching by `pose.reach`, other hands hanging and
// swinging with the stride.
export function robotPose(name, o, k) {
  const p = o.pose, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  // (Feet his pose plans, `p.feet`, come with their hips: no stride of the walk's on top.)
  const striding = moving && !p.feet, g = striding ? walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
  const held = name === "husband" && p.hands === 1;
  const hands = held ? [0, 1].map((i) => (p[`h${i}free`] >= 1 ? null : { x: p[`h${i}x`], y: p[`h${i}y`], s: p[`h${i}s`], w: p[`h${i}w`] ?? 0, elbow: p[`h${i}ex`] == null ? null : [p[`h${i}ex`], p[`h${i}ey`], p[`h${i}es`]], elbowAt: p[`h${i}elbow`] ?? null }))
    : name === "wife" && p.reach > 0.05 ? [null, { x: 10 + 26 * p.reach, y: -56 - 10 * p.reach, s: 22 }] : [null, null];
  return { physique: o.physique, hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (striding ? 0.05 : 0), feet: p.feet ?? g.feet, hands, mood: "calm",
    droop: p.droop ?? 0, headTilt: p.headTilt ?? 0, twist: p.twist ?? 0, brace: p.brace ?? 0, headTurn: p.headTurn ?? 0, armSwing: moving && (!held || p.h0free >= 1 || p.h1free >= 1) ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) * Math.min(1, Math.abs(o.speed)) : 0 };
}

export function figure(cam, name, o, t, load) {
  if (name === "dog") return { ...dogFigure(cam, o, t), name };
  if (name === "cat") return { ...catFigure(cam, o, t), name };
  const k = name === "husband" ? HUSBAND_SCALE : 1, pose = robotPose(name, o, k);
  canDraw(name, pose);
  const look = { k, ...(name === "wife" ? { ...WIFE, wife: true } : COLOURS) };
  return { ...robotFigure(cam, o, pose, look, load), name };
}
