// The cat, drawn from every angle: a quadruped (draw/quadruped/figure.mjs)
// from his rig (rig.mjs), in v1's cat colours: dark
// grey short fur, a paler front, a pink nose, yellow-green almond eyes with
// slit pupils, that blink (`pose.eye`: 1 open, toward 0 shut).
//
//   catFigure(cam, o, t) -> { d, name, draw(ctx) }, a figure for the painter
//   cam a projected camera (crew/projection.mjs); o the cat's stored
//   numbers; t the frame's time (seconds), for his tail's twitch. He shows
//   only the eyes turned toward the camera; unlike the dog, no eye peeks.

import { rig } from "./rig.mjs";
import { LEG, TAIL } from "./parts.mjs";
import { quadrupedFigure } from "../quadruped/figure.mjs";
import { facesCamera } from "../faces_camera.mjs";

const C = { fur: "#4b5058", far: "#3b3f46", line: "#2c3036", chest: "#5b616a", ear: "#4b5058", nose: "#e9a3ad", eye: "#c9d85a", pupil: "#1d2024" };

// An almond eye at screen circle c, open as far as `pose.eye` (never under
// 0.1), its pupil a slit.
function eye(ctx, c, o) {
  const open = Math.max(0.1, o.pose.eye ?? 1);
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 1.1, c.r * 0.75 * open, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C.pupil; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 0.25, c.r * 0.7 * open, 0, 0, 7); ctx.fill();
}
// The eyes the camera sees: those turned toward it.
const eyesShown = (cam, R) => R.eyes.filter((e) => facesCamera(e.c, e.out, cam.C)).map((e) => ({ e, peek: false }));

const LOOK = { name: "cat", colours: C, LEG, TAIL, middle: 0.1, outline: 0.004, eyesShown, eye, noseShows: -0.2 };

export const catFigure = (cam, o, t) => quadrupedFigure(cam, o, t, rig(o, t), LOOK);
