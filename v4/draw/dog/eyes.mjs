// Which of the dog's eyes show, from his rig (actors/dog/rig.mjs) through a projected
// camera (crew/projection.mjs), starting from the eyes that face it
// (draw/quadruped/eyes.mjs). One eye always shows.
//
//   eyesSeen(cam, R) -> 0, 1 or 2   how many eyes are turned to the camera
//   eyesShown(cam, R) -> [{ e, peek }]   the eyes to draw (e one of R.eyes);
//                                        peek: drawn over his crown

import { towardCamera } from "../faces_camera.mjs";
import { eyesFacing } from "../quadruped/eyes.mjs";

// The eyes the camera sees: those turned toward it.
export const eyesSeen = (cam, R) => eyesFacing(cam, R).length;
// The eyes we draw: those the camera sees; and when it sees neither (his
// head turned away from us), the nearer one, peeking over the crown of his
// head. One eye always shows.
export function eyesShown(cam, R) {
  const seen = eyesFacing(cam, R);
  if (seen.length) return seen;
  const toward = (e) => towardCamera(e.c, e.out, cam.C);
  const near = toward(R.eyes[0]) >= toward(R.eyes[1]) ? R.eyes[0] : R.eyes[1];
  return [{ e: near, peek: true }];
}
