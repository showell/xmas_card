// The split screen (Steve 12-23: the kitchen "will happen in a split
// screen"): two scenes side by side, each drawn into its half of the picture
// through its own camera, framed for a half (crew/tripod.mjs `aspect` 9/8),
// a thin line between them; a half with nothing in it is black. A scene that
// is a half alone (its `half`: scene kitchen, "left") plays so on its own.
//
//   halves(ctx, W, H, { left?, right? })   each [draw, frame]: a scene's draw (as draw/draw.mjs's
//                                         drawFrame) and its frame

import { lens } from "../crew/tripod.mjs";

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
}
