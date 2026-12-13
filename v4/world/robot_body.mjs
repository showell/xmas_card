// A robot's body (both robots share it): v1's robot given depth, its sizes
// in its own units (100 to the metre, times the robot's scale), and where
// its hips and shoulders are as it bends. The actors read it to place
// their hands; the drawing (draw/robot/) reads it to build the rig.
//
//   SIZE               lengths, in his units (below)
//   hipOf(pose) -> { f, u }        his hips in his own [forward, up], his units
//   shoulderOf(pose) -> { f, u }   his shoulders, the same (each SIZE.shoulder
//                                  to its side); his own sizes if the pose
//                                  carries them (`physique`), else SIZE
//   toUpper(pose, [f, u, s], m) -> [f, u, s]   a point of his own frame in his
//                                  upper body's, turned by `twist` at the waist
//                                  (world/spine.mjs bodyPoint, "front"); m metres
//                                  to a unit, the points in metres

// v1's lengths, and the depths v1 never needed: the torso's and the head's
// front to back (torsoDepth, headDepth); the shoulders' and hips' spread
// from his middle (shoulder, hipSpread); the foot's length and height.
export const SIZE = { thigh: 27, shin: 27, torso: 46, width: 32, neck: 5, headW: 30, headH: 26, upper: 26, fore: 26, torsoDepth: 20, headDepth: 24, shoulder: 18, hipSpread: 8, footLength: 14, footHeight: 7, eye: 6 };

// His body bends forward at the hip by `lean`; his hips go back to balance,
// unless he braces himself with his other hand (`brace` 1): then they stay
// over his feet.
export const hipOf = (pose) => ({ f: -(pose.lean ?? 0) * 20 * (1 - (pose.brace ?? 0)), u: pose.hip ?? 52 });
export function shoulderOf(pose) {
  const lean = pose.lean ?? 0, hip = hipOf(pose), d = (pose.physique ?? SIZE).torso - 8;
  return { f: hip.f + Math.sin(lean) * d, u: hip.u + Math.cos(lean) * d };
}

// His upper body turns on his hips by `twist` (radians, to his right
// positive) about the point of his back above his hips; a point of his own
// frame, seen from his upper body.
export function toUpper(pose, [f, u, s], m) {
  const b = pose.twist ?? 0, pivot = hipOf(pose).f * m, df = f - pivot;
  return [pivot + df * Math.cos(b) + s * Math.sin(b), u, -df * Math.sin(b) + s * Math.cos(b)];
}
