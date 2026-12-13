// Standing a flat drawing up in the world: v1's art, 100 drawing units to
// the metre (times `k`), stood square to the camera at `foot` and leaning
// with the picture's vertical there. Moves the context to it; false if the
// foot is behind the camera.
export function standUp(ctx, cam, foot, k = 1) {
  const p = cam.project(foot), up = cam.project([foot[0], foot[1] + 1, foot[2]]);
  if (!p || !up) return false;
  const s = (k * Math.hypot(up.x - p.x, up.y - p.y)) / 100;
  ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.rotate(Math.atan2(up.x - p.x, p.y - up.y));
  return true;
}
