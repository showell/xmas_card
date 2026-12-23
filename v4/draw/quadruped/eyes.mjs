// Which of a quadruped's eyes face the camera, from its rig (world/quadruped_rig.mjs)
// through a projected camera (crew/projection.mjs). Each animal's
// `eyesShown` starts from these: the cat draws just them; the dog adds a
// peeking eye when there are none (draw/dog/eyes.mjs).
//
//   eyesFacing(cam, R) -> [{ e, peek: false }]   e one of R.eyes, turned toward the camera

import { facesCamera } from "../faces_camera.mjs";

export const eyesFacing = (cam, R) => R.eyes.filter((e) => facesCamera(e.c, e.out, cam.C)).map((e) => ({ e, peek: false }));
