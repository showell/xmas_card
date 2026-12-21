// A body's own frame: [forward, up, side], side positive to its right,
// metres, about its place { x, z } facing its `heading`.
//
//   inFrame(me, [x, y, z]) -> [f, u, s]   a world point in his own frame

import { dirOf } from "./ground.mjs";

export function inFrame(me, [x, y, z]) {
  const [dx, dz] = dirOf(me.heading), rx = x - me.x, rz = z - me.z;
  return [rx * dx + rz * dz, y, rx * dz - rz * dx];
}
