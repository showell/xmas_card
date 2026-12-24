// The split screen (Steve 12-23: the kitchen "will happen in a split
// screen"): two scenes side by side, each drawn into its half of the picture
// through its own camera, framed for a half (crew/tripod.mjs `aspect` 9/8),
// a thin line between them; a half with nothing in it is black. A scene that
// is a half alone (its `half`: scene kitchen, "left") plays so on its own.
// What is said is painted last, over the whole picture (draw/speech.mjs).
// Or a box in the picture (Steve 12-24: "box-in-a-box ... the same overall shape as an eventual
// split screen"): the partner, framed for a half (9/8), small in the picture's top right corner,
// over the dead space there, a thin frame round it. It may grow (`grow` 0 .. 1, crew/editor.mjs) to the
// split screen's right half, the picture sliding left by as much as it widens (Steve 12-24: his
// half of the kitchen in the left half, the cat in the right).
//
//   halves(ctx, W, H, { left?, right? })   each [draw, frame]: a scene's draw (as draw/draw.mjs's
//                                         drawFrame) and its frame
//   inset(ctx, W, H, whole, boxed, grow?)  each [draw, frame]: the picture, and the box in it
//   insetBox(W, H, grow?) -> { x, y, w, h }   the box, in the picture's pixels
//   INSET                                  the box's height, a share of the picture's

import { lens } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { paintSpeech } from "./speech.mjs";

export const INSET = 0.3;
// Its margin from the picture's top and right edges, a share of the picture's height; its frame, pixels.
const MARGIN = 0.025, RIM = 3;

// (Grown, the box's height goes from INSET of the picture's to all of it, its margin to none.)
export function insetBox(W, H, grow = 0) {
  const h = Math.round((INSET + (1 - INSET) * grow) * H), w = Math.round((h * 8) / 9), m = Math.round(MARGIN * H * (1 - grow));
  return { x: W - m - w, y: m, w, h };
}

export function inset(ctx, W, H, [draw, frame], [drawBox, boxed], grow = 0) {
  // (The picture slides left by as much as the box has widened, to half the picture's width.)
  const shift = Math.round((grow * W) / 2);
  ctx.save(); ctx.translate(-shift, 0);
  draw(frame, lens(frame.camera), ctx, W, H);
  ctx.restore();
  const b = insetBox(W, H, grow), rim = Math.max(1, Math.round((RIM * H) / 900));
  ctx.fillStyle = "#111"; ctx.fillRect(b.x - rim, b.y - rim, b.w + 2 * rim, b.h + 2 * rim);
  ctx.save();
  ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); ctx.translate(b.x, b.y);
  drawBox(boxed, lens(boxed.camera), ctx, b.w, b.h);
  ctx.restore();
}

export function halves(ctx, W, H, sides) {
  const half = Math.round(W / 2);
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  for (const [side, x] of [["left", 0], ["right", half]]) {
    const s = sides[side];
    if (!s) continue;
    const [draw, frame] = s;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, 0, W - half, H); ctx.clip(); ctx.translate(x, 0);
    draw(frame, lens(frame.camera), ctx, W - half, H);
    ctx.restore();
  }
  ctx.fillStyle = "#111"; ctx.fillRect(half - 1, 0, 2, H);
  // What is said, over the whole picture: centred over the line when both halves show.
  for (const [side, x] of [["left", 0], ["right", half]]) {
    const s = sides[side];
    if (s?.[1].speech) paintSpeech(ctx, project(lens(s[1].camera), W - half, H), s[1], { x0: x, W, centred: !!(sides.left && sides.right) });
  }
}
