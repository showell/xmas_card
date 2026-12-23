// A split screen's half: a scene drawn into the left half of the picture
// (Steve 12-23: the kitchen "will happen in a split screen"), the right
// half black till its own scene is drawn there, a thin line between them.
// Its camera frames for the half (crew/tripod.mjs `aspect` 9/8).
//
//   leftHalf(draw) -> draw(f, camera, ctx, W, H)   a scene's `draw`, as draw/draw.mjs's

export const leftHalf = (draw) => (f, camera, ctx, W, H) => {
  const half = Math.round(W / 2);
  ctx.save();
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.rect(0, 0, half, H); ctx.clip();
  draw(f, camera, ctx, half, H);
  ctx.restore();
  ctx.fillStyle = "#111"; ctx.fillRect(half - 1, 0, 2, H);
};
