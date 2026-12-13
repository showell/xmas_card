// The figures: the dog from his rig (dog/figure.mjs) and the robots from
// theirs (robot/figure.mjs), each seen truly from every angle. Each reads
// only its actor's numbers: position, heading, speed, odometer and pose;
// the dog also his posture, gaze and what he looks at. A pose the drawing
// can't show truly is refused (robot/build.mjs canDraw), never drawn wrong.

import { Motion } from "../../v3/draw/art/motion.mjs";
import { dogFigure } from "./dog/figure.mjs";
import { robotFigure } from "./robot/figure.mjs";
import { COLOURS, WIFE, canDraw } from "./robot/build.mjs";

const STRIDE = 26;
// The husband is cast big: v1's figure at 1.3, about 2.1 m.
export const ROBOT_SCALE = 1.3;

// A robot's pose for his rig, from his actor's numbers: his feet walking
// (v1's walk: each foot planted while he passes over it), his hands where
// his pose puts them or hanging, swinging with his stride.
function robotPose(name, o, k) {
  const p = o.pose, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  const g = moving ? Motion.walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
  const held = name === "husband" && p.hands === 1;
  const hands = held ? [{ x: p.h0x, y: p.h0y, s: p.h0s }, { x: p.h1x, y: p.h1y, s: p.h1s }]
    : name === "wife" && p.reach > 0.05 ? [null, { x: 10 + 26 * p.reach, y: -56 - 10 * p.reach, s: 22 }] : [null, null];
  return { hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (moving ? 0.05 : 0), feet: g.feet, hands, mood: "calm",
    droop: p.droop ?? 0, headTilt: p.headTilt ?? 0, twist: p.twist ?? 0, headTurn: p.headTurn ?? 0, armSwing: moving && !held ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) : 0 };
}

export function figure(cam, name, o, t) {
  if (name === "dog") return dogFigure(cam, o, t);
  const k = name === "husband" ? ROBOT_SCALE : 1, pose = robotPose(name, o, k);
  canDraw(name, pose);
  const look = { k, ...(name === "wife" ? { ...WIFE, wife: true } : COLOURS) };
  return { ...robotFigure(cam, o, pose, look), name };
}
