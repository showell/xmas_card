// The sky: the whole canvas, a winter blue fading to pale toward the ground,
// painted first, outdoors and in (through the windows).
//
//   sky(ctx, W, H)

export function sky(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#8fa9c4"); g.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
