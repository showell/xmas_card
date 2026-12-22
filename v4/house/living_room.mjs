// The living room, east of the hall through an arch beside the front door
// (people walk in and straight into the living room): its front window,
// with the cat's sill inside it, and its furniture (furnishings.mjs).
// Metres; x east, z north, y up.
//
//   SIZE                     its width, its window, the sill's depth, the arch's span from the front wall
//   place(box) -> { box, window, sill, arch, furniture, spots }

import * as windows from "./windows.mjs";
import { furnish } from "./furnishings.mjs";

export const SIZE = { width: 4.1, windowWidth: 1.6, windowFromWest: 0.9, sillDepth: 0.45, arch: [0.0, 1.6] };

// The living room in `box`; its west wall is the hall's east wall, where the
// arch is.
export function place(box) {
  const F = box.z0;
  // Its shade is half down: below it we see the cat on the sill, and the
  // room behind him.
  const window = windows.place(box.x0 + SIZE.windowFromWest, SIZE.windowWidth, 0.5);
  const sill = { x0: window.x0, x1: window.x1, z0: F, z1: F + SIZE.sillDepth, y: windows.SIZE.sill };
  const furniture = furnish(box);
  return {
    box, window, sill, furniture,
    arch: { name: "arch", x: box.x0, a: F + SIZE.arch[0], b: F + SIZE.arch[1] },
    // The cat's sill, and the floor just inside it, where he jumps down to;
    // where the dog waits to be let out, his whole side along the front
    // wall, most of him in the living room, his snout through the arch at
    // the front doorway's edge (he faces it), out of sight of the street;
    // and the arch's front end, his way into the hall.
    spots: {
      sill: [(sill.x0 + sill.x1) / 2, F + 0.25], "below the sill": [(sill.x0 + sill.x1) / 2 - 0.25, F + 1.0],
      "dog waits": [box.x0 + 0.05, F + 0.18], "arch, front end": [box.x0, F + 0.55],
      ...furniture.spots,
    },
  };
}
