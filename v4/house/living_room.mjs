// The living room, east of the hall through an arch: its front window, near
// the door, with the cat's sill inside it.

import * as windows from "./windows.mjs";

export const SIZE = { width: 5.6, windowWidth: 1.6, windowFromWest: 0.9, sillDepth: 0.45, arch: [0.6, 3.0] };

export function place(box) {
  const F = box.z0;
  // Its shade is half down: below it we see the cat on the sill, and the
  // room behind him, bare (the furniture pushed aside for the tree).
  const window = windows.place(box.x0 + SIZE.windowFromWest, SIZE.windowWidth, 0.5);
  const sill = { x0: window.x0, x1: window.x1, z0: F, z1: F + SIZE.sillDepth, y: windows.SIZE.sill };
  return {
    box, window, sill,
    arch: { name: "arch", x: box.x0, a: F + SIZE.arch[0], b: F + SIZE.arch[1] },
    // The cat's sill, and the floor just inside it, where he jumps down to.
    spots: { sill: [(sill.x0 + sill.x1) / 2, F + 0.25], "below the sill": [(sill.x0 + sill.x1) / 2 + 0.3, F + 1.0] },
  };
}
