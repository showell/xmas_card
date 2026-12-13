// A robot's rig in the world: where every part of him is, from his place,
// heading and pose numbers, worked out as v1's art works out its joints
// (v3/draw/art/robot.mjs joints), in three dimensions.
//
// His own frame: [forward, up, side] in his units (100 to the metre, times
// `k`, his scale), side positive to his right, origin between his feet.
//
//   pose: { hip, lean, headTilt, droop, feet: [left, right] { dx, lift },
//           hands: [left, right] null (hanging, swung by `armSwing`) or
//           { x, y, s } (forward, up negative, side, his units) }
//
//   rig(o, pose, k) -> { at, head, torso, legs, arms, neck }

import { Motion } from "../../../v3/draw/art/motion.mjs";
import { SIZE } from "./build.mjs";

export function rig(o, pose, k) {
  const S = SIZE, m = k / 100, h = o.heading, fw = [Math.sin(h), Math.cos(h)];
  // A point of his own frame, in the world [x, y, z].
  const at = (f, u, s) => [o.x + (fw[0] * f + fw[1] * s) * m, u * m, o.z + (fw[1] * f - fw[0] * s) * m];
  // His body bends forward at the hip by `lean`; his hips go back to balance.
  const lean = pose.lean ?? 0, hip = { f: -lean * 20, u: pose.hip ?? 52 };
  const up = { f: Math.sin(lean), u: Math.cos(lean) }, fore = { f: Math.cos(lean), u: -Math.sin(lean) };
  const along = (base, d) => ({ f: base.f + up.f * d, u: base.u + up.u * d });
  const shoulder = along(hip, S.torso - 8), neck = along(hip, S.torso + S.neck);
  // The torso: a rounded box from just below the hip to its top.
  const torso = { base: along(hip, -4), height: S.torso + 4, up, fore };
  // The head: on the neck, tipped forward with half his lean and its own tilt.
  const tip = lean * 0.5 + (pose.headTilt ?? 0);
  const head = { neck, up: { f: Math.sin(tip), u: Math.cos(tip) }, fore: { f: Math.cos(tip), u: -Math.sin(tip) }, droop: pose.droop ?? 0 };
  // The legs: hip to foot, the knee bent forward (v1's reach).
  const legs = [-1, 1].map((side, i) => {
    const f = (pose.feet ?? [{ dx: -5, lift: 0 }, { dx: 6, lift: 0 }])[i], foot = { x: f.dx, y: -f.lift };
    const r = Motion.reach({ x: hip.f, y: -hip.u }, foot, S.thigh, S.shin, -1);
    return { side, hip: at(hip.f, hip.u, side * S.hipSpread), knee: at(r.joint.x, -r.joint.y, side * S.hipSpread * 1.1), foot: at(foot.x, -foot.y, side * (S.hipSpread + 1)), heel: at(foot.x - S.footLength / 2, -foot.y, side * (S.hipSpread + 1)), toe: at(foot.x + S.footLength / 2, -foot.y, side * (S.hipSpread + 1)) };
  });
  // The arms: shoulder to hand, the elbow bent back (v1's reach); a hand
  // hangs, swinging with the stride, or goes where his pose puts it.
  const arms = [-1, 1].map((side, i) => {
    const hand = (pose.hands ?? [])[i];
    const swing = pose.armSwing ? pose.armSwing * (i === 0 ? 1 : -1) : 0;
    const target = hand ? { x: hand.x, y: hand.y } : { x: shoulder.f + swing * 14, y: -shoulder.u + 48 };
    const s = hand?.s ?? side * (S.shoulder + 4);
    const r = Motion.reach({ x: shoulder.f, y: -shoulder.u }, target, S.upper, S.fore, 1);
    return { side, shoulder: at(shoulder.f, shoulder.u, side * S.shoulder), elbow: at(r.joint.x, -r.joint.y, (side * S.shoulder + s) / 2 + side * 3), hand: at(r.end.x, -r.end.y, s) };
  });
  return { at, head, torso, legs, arms, neck };
}
