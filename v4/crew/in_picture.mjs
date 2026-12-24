// Is it in the picture: points in the world, as a camera's lens frames them (its pane: tripod.mjs).
// One test for the scenes and the tests that ask.
//
//   inPicture(camera, pts, every = false) -> bool   some of the points in the picture, or every one

import { lens, pane } from "./tripod.mjs";
import { project } from "./projection.mjs";

export function inPicture(camera, pts, every = false) {
  const P = project(lens(camera), ...pane(camera));
  const shows = (p) => { const q = P.project(p); return q !== null && q.x >= 0 && q.x <= P.W && q.y >= 0 && q.y <= P.H; };
  return every ? pts.every(shows) : pts.some(shows);
}
