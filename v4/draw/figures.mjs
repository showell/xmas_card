// The figures: the robots in v1's flat drawings stood up square to the
// camera (stand_up.mjs), turned by how side-on the camera sees them, or
// square on facing us (robot_front.mjs) or away; the
// dog from his rig (dog/figure.mjs). The cat is drawn by cat.mjs. Each
// reads only its actor's numbers: position, heading, speed, odometer and
// pose; the dog also his posture, gaze and what he looks at.

import { Motion } from "../../v3/draw/art/motion.mjs";
import { Robot } from "../../v3/draw/art/robot.mjs";
import { dogFigure } from "./dog/figure.mjs";
import { standUp } from "./stand_up.mjs";
import { frontView } from "./robot_front.mjs";

const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };
const STRIDE = 26;
// Facing us within about seven degrees, a robot is drawn square on.
const SQUARE = 0.12;
// The husband is cast big: v1's figure at 1.3, about 2.1 m.
export const ROBOT_SCALE = 1.3;

// A figure: the dog from his rig (dog/figure.mjs, every angle); the robots
// from v1's flat art.
export function figure(cam, name, o, t) {
  if (name === "dog") return dogFigure(cam, o, t);
  const dir = [Math.sin(o.heading), 0, Math.cos(o.heading)], foot = [o.x, 0, o.z];
  const side = dir[0] * cam.r[0] + dir[2] * cam.r[2], away = dir[0] * cam.f[0] + dir[2] * cam.f[2];
  const k = name === "husband" ? ROBOT_SCALE : 1;
  const facing = side >= 0 ? 1 : -1, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  return { d: cam.depth([o.x, 0.7, o.z]), name, draw: (ctx) => {
    ctx.save();
    if (!standUp(ctx, cam, foot, k)) { ctx.restore(); return; }
    {
      const g = moving ? Motion.walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
      const p = o.pose, held = name === "husband" && p.hands === 1;
      const hands = held ? [{ local: true, x: p.h0x, y: p.h0y }, { local: true, x: p.h1x, y: p.h1y }]
        : name === "wife" && p.reach > 0.05 ? [null, { local: true, x: 10 + 26 * p.reach, y: -56 - 10 * p.reach }] : [null, null];
      const pose = { x: 0, facing, turn: Math.max(0.45, Math.abs(side)), hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (moving ? 0.05 : 0), feet: g.feet, hands, tilt: 0,
        mood: "calm", time: t, droop: p.droop ?? 0, headTilt: p.headTilt ?? 0, armSwing: moving && !held ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) : 0, ...(name === "wife" ? WIFE : {}) };
      // Square on to us, facing us or away, the art's front and back views;
      // else the art's side view, turned by how side-on we see him.
      if (away > 0.8 && pose.hip > 45) Robot.backView(ctx, { ...pose, reach: held });
      else if (away < -0.8 && Math.abs(side) < SQUARE && pose.hip > 45 && !held) frontView(ctx, pose);
      else Robot.draw(ctx, pose, 0);
    }
    ctx.restore();
  } };
}
