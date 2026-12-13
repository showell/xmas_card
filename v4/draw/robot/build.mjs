// The robots' build: v1's robot (v3/draw/art/robot.mjs) given depth, in
// its units (100 to the metre, times the robot's scale), and their colours.
// And what the 3-D robot can draw: a pose asking for more is refused, loud,
// rather than drawn wrong.

import { Robot } from "../../../v3/draw/art/robot.mjs";

// v1's lengths, and the depths v1 never needed: the torso's and the head's
// front to back; the shoulders' and hips' half spread; the corner rounding.
export const SIZE = { ...Robot.size, torsoDepth: 20, headDepth: 24, shoulder: 18, hipSpread: 8, footLength: 14, footHeight: 7, eye: 6 };
export const COLOURS = { paint: Robot.paint, trim: Robot.trim, dark: Robot.dark };
export const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5" };

// What v1's art can ask for that the 3-D robot does not draw yet.
const NOT_YET = ["steam", "beam", "mitts", "dial", "finger", "bang", "thumb", "palm", "fog", "blink", "smile", "eyeAt"];

// Refuses a pose it would draw wrong.
export function canDraw(name, pose) {
  for (const k of NOT_YET) if (pose[k]) throw new Error(`[robot] the ${name} can't be drawn with "${k}" yet`);
  if (pose.mood && pose.mood !== "calm") throw new Error(`[robot] the ${name} can't be drawn ${pose.mood} yet`);
  if (pose.tilt) throw new Error(`[robot] the ${name} can't be drawn tilted (falling or lying) yet`);
}
