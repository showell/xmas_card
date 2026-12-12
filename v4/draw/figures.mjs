// The figures: v1's flat drawings stood up square to the camera, 100
// drawing units to the metre, turned by how side-on the camera sees them.
// Each reads only its actor's numbers: position, heading, speed, odometer, pose.

import { Motion } from "../../v3/draw/art/motion.mjs";
import { Pets } from "../../v3/draw/art/pets.mjs";
import { Robot } from "../../v3/draw/art/robot.mjs";

const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };
const STRIDE = 26;
// The husband is cast big: v1's figure at 1.3, about 2.1 m.
export const ROBOT_SCALE = 1.3;

function stand(ctx, cam, foot, k = 1) {
  const p = cam.project(foot), up = cam.project([foot[0], foot[1] + 1, foot[2]]);
  if (!p || !up) return false;
  const s = (k * Math.hypot(up.x - p.x, up.y - p.y)) / 100;
  ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.rotate(Math.atan2(up.x - p.x, p.y - up.y));
  return true;
}

// The cat: lying, or up with his back arched (`rise`); leaping, the art's
// keyed leap at its phase (`leap`), blended in from the arch as he gathers.
export function catFigure(cam, o, t) {
  const side = Math.sin(o.heading) * cam.r[0] + Math.cos(o.heading) * cam.r[2], p = o.pose, leap = p.leap ?? 0;
  const body = leap > 0 ? { pose: "leap", u: leap, to: "arch", k: Math.max(0, 1 - leap / 0.12) } : { pose: "lie", to: "arch", k: p.rise ?? 0 };
  return { d: cam.depth([o.x, o.y, o.z]), draw: (ctx) => { ctx.save(); if (stand(ctx, cam, [o.x, o.y, o.z])) Pets.cat(ctx, 0, 0, t, { ...body, eye: p.eye, flick: p.flick, twitch: p.twitch, nod: p.nod, look: p.look * (side >= 0 ? 1 : -1), facing: side >= 0 ? 1 : -1 }); ctx.restore(); } };
}

export function figure(cam, name, o, t) {
  const dir = [Math.sin(o.heading), 0, Math.cos(o.heading)], foot = [o.x, 0, o.z];
  const side = dir[0] * cam.r[0] + dir[2] * cam.r[2], away = dir[0] * cam.f[0] + dir[2] * cam.f[2];
  const k = name === "husband" ? ROBOT_SCALE : 1;
  const facing = side >= 0 ? 1 : -1, along = (o.odometer * 100) / k, moving = Math.abs(o.speed) > 0.05;
  return { d: cam.depth([o.x, 0.7, o.z]), name, draw: (ctx) => {
    ctx.save();
    const base = ctx.getTransform();
    if (!stand(ctx, cam, foot, k)) { ctx.restore(); return; }
    if (name === "dog") {
      const posture = o.posture === "move" ? (moving ? "trot" : "stand") : o.posture;
      // What he looks at (`o.look`, a point in the world), in his drawing's own units.
      const q = o.look ? cam.project(o.look) : null;
      const look = q ? ctx.getTransform().inverse().transformPoint(base.transformPoint(new DOMPoint(q.x, q.y))) : null;
      Pets.dog(ctx, 0, 0, t, { pose: posture, u: ((along / 60) % 1 + 1) % 1, wag: o.pose.wag, facing, look, gaze: !!look, ...(posture === "lying" ? { up: 1 } : {}) });
    } else {
      const g = moving ? Motion.walkFeet(along, STRIDE, 7, 1) : { feet: [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }], bob: 0 };
      const p = o.pose, held = name === "husband" && p.hands === 1;
      const hands = held ? [{ local: true, x: p.h0x, y: p.h0y }, { local: true, x: p.h1x, y: p.h1y }]
        : name === "wife" && p.reach > 0.05 ? [null, { local: true, x: 10 + 26 * p.reach, y: -56 - 10 * p.reach }] : [null, null];
      const pose = { x: 0, facing, turn: Math.max(0.45, Math.abs(side)), hip: (p.hip ?? 52) + g.bob, lean: (p.lean ?? 0) + (moving ? 0.05 : 0), feet: g.feet, hands, tilt: 0,
        mood: "calm", time: t, droop: p.droop ?? 0, headTilt: p.headTilt ?? 0, armSwing: moving && !held ? Math.sin((along / (2 * STRIDE)) * 2 * Math.PI) : 0, ...(name === "wife" ? WIFE : {}) };
      if (away > 0.8 && pose.hip > 45) Robot.backView(ctx, { ...pose, reach: held });
      else Robot.draw(ctx, pose, 0);
    }
    ctx.restore();
  } };
}
