// A speech bubble: what someone says (the frame's `speech`: { words, by }),
// over the picture above the speaker's head, its tail pointing down to
// them; kept inside the picture. Its speaker is seen through `cam` (her
// half's camera, its pane at `x0` in the picture); the bubble may reach
// over the whole picture, `W` wide: in a split screen, it is centred over
// the line between the halves, so it plainly reaches the other room (Steve
// 12-23: "have the speech bubble show across the split-screen, so that it's
// clear he hears it").
//
//   paintSpeech(ctx, cam, f, { x0, W, centred })   centred: over the picture's middle, else over her

import { HEIGHT as WIFE } from "../actors/wife/size.mjs";

const TOPS = { wife: WIFE };

export function paintSpeech(ctx, cam, f, { x0 = 0, W = cam.W, centred = false } = {}) {
  const s = f.speech, a = f.actors[s.by], seen = cam.project([a.x, (TOPS[s.by] ?? 1.7) - 0.1, a.z]);
  if (!seen) return;
  const head = { x: x0 + seen.x, y: seen.y };
  const size = Math.max(11, cam.W / 22), pad = size * 0.5, most = Math.min(W * 0.8, cam.W * 1.4);
  ctx.save();
  ctx.font = `bold ${size.toFixed(1)}px sans-serif`;
  // The words, wrapped to the bubble's width.
  const lines = [];
  for (const w of s.words.split(" ")) { const l = lines.length ? `${lines[lines.length - 1]} ${w}` : w; if (lines.length && ctx.measureText(l).width > most - 2 * pad) lines.push(w); else lines[lines.length ? lines.length - 1 : 0] = l; }
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 2 * pad, h = lines.length * size * 1.2 + 2 * pad;
  const tail = size * 1.2, x = Math.max(4, Math.min(W - w - 4, (centred ? W / 2 : head.x) - w / 2)), y = Math.max(4, head.y - tail - h);
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#222"; ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.beginPath();
  const r = size * 0.6, tx = Math.max(x + r + size * 0.5, Math.min(x + w - r - size * 0.5, head.x));
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(tx + size * 0.4, y + h); ctx.lineTo(head.x, Math.min(head.y, y + h + tail)); ctx.lineTo(tx - size * 0.4, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#222"; ctx.textAlign = "center"; ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + pad + i * size * 1.2));
  ctx.restore();
}
