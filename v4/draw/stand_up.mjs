// Stands a flat drawing up in the world: art in v1's units (100 to the
// metre, times `k`), its origin at `foot` ([x, y, z], metres), square to the
// camera and turned with the picture's vertical there. It moves the canvas
// context (translate, scale, rotate) so the art can be drawn in its own
// units; it returns false, the context untouched, if the foot or the point
// a metre above it is behind the camera.
//
//   standUp(ctx, cam, foot, k = 1) -> boolean
export function standUp(ctx, cam, foot, k = 1) {
  const p = cam.project(foot), up = cam.project([foot[0], foot[1] + 1, foot[2]]);
  if (!p || !up) return false;
  const s = (k * Math.hypot(up.x - p.x, up.y - p.y)) / 100;
  ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.rotate(Math.atan2(up.x - p.x, p.y - up.y));
  return true;
}
