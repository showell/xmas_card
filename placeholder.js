// A card for a beat the rough cut doesn't draw yet: its title, what we'll
// see, and how far through it the clock is.
"use strict";

const Placeholder = {
  draw(ctx, t, beat, W, H) {
    ctx.fillStyle = "#1f2a3a"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#2c3d54"; ctx.fillRect(60, 80, W - 120, H - 160);
    ctx.fillStyle = "#9fb3c8"; ctx.font = "18px sans-serif";
    ctx.fillText(`Scene ${beat.scene}  ·  ${Placeholder.clock(beat.start)} to ${Placeholder.clock(beat.end)}  ·  not drawn yet`, 100, 130);
    ctx.fillStyle = "#fff"; ctx.font = "bold 40px sans-serif";
    ctx.fillText(beat.title, 100, 190);
    ctx.font = "22px sans-serif"; ctx.fillStyle = "#dde6ef";
    Placeholder.wrap(ctx, beat.see, 100, 240, W - 200, 32);
    const u = Motion.progress(t, beat.start, beat.end);
    ctx.fillStyle = "#44597a"; ctx.fillRect(100, H - 130, W - 200, 8);
    ctx.fillStyle = "#f2c230"; ctx.fillRect(100, H - 130, (W - 200) * u, 8);
  },
  clock: (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`,
  wrap(ctx, text, x, y, width, lineHeight) {
    let line = "";
    for (const word of text.split(" ")) {
      if (line && ctx.measureText(line + " " + word).width > width) { ctx.fillText(line, x, y); y += lineHeight; line = word; }
      else line = line ? line + " " + word : word;
    }
    if (line) ctx.fillText(line, x, y);
  },
};
