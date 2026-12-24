// The dog, drawn from every angle: a quadruped (draw/quadruped/figure.mjs)
// from his rig (actors/dog/rig.mjs), in v1's dog colours. One
// model gives every view: side on, three quarters, and from behind (the
// back of his head and his ears, one eye peeking over its crown: one eye
// always shows, eyes.mjs).
//
//   dogFigure(cam, o, t) -> { d, name, draw(ctx) }, a figure for the painter
//   cam a projected camera (crew/projection.mjs); o the dog's stored
//   numbers; t the frame's time (seconds), for his wag
//   COLOURS   his colours, by part (the holiday photo's likeness of him takes them too)

import { rig } from "../../actors/dog/rig.mjs";
import { eyesShown } from "./eyes.mjs";
import { LEG, TAIL } from "../../actors/dog/parts.mjs";
import { quadrupedFigure } from "../quadruped/figure.mjs";

export const COLOURS = { fur: "#c79a5b", far: "#a47940", line: "#7a5428", chest: "#e2c28c", ear: "#7d5528", nose: "#1c1c1c", eye: "#2a1a0c" };

// An eye at screen circle c: its white, and the pupil shifted toward where
// `o.look` (a world point, if any) is on the screen.
function eye(ctx, c, o, scr) {
  const look = o.look ? scr(o.look) : null;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
  let dx = 0, dy = 0;
  if (look) { const vx = look.x - c.x, vy = look.y - c.y, n = Math.hypot(vx, vy) || 1; dx = (vx / n) * c.r * 0.4; dy = (vy / n) * c.r * 0.4; }
  ctx.fillStyle = COLOURS.eye; ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, c.r * 0.62, 0, 7); ctx.fill();
}

const LOOK = { name: "dog", colours: COLOURS, LEG, TAIL, middle: 0.3, outline: 0.007, eyesShown, eye, noseShows: -0.3 };

export const dogFigure = (cam, o, t) => quadrupedFigure(cam, o, t, rig(o, t), LOOK);
