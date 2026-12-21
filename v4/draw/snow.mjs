// Snowflakes over the whole pane, drifting down with the frame's time `t`
// (seconds); drawn on the screen, not placed in the world.
//
//   snow(ctx, W, H, t)

export function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

