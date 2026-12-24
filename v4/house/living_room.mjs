// The living room, east of the hall through an arch beside the front door
// (people walk in and straight into the living room): its front window,
// with the cat's sill inside it, and its furniture (furnishings.mjs).
// Metres; x east, z north, y up.
//
//   SIZE                     its width, its window's width (centred in the front wall), the sill's depth, the arch's span from the front wall,
//                            its back window's place
//   place(box) -> { box, window, backWindow, sill, arch, furniture, spots }   backWindow: in the back wall (its `z`)

import * as windows from "./windows.mjs";
import { furnish } from "./furnishings.mjs";
import { TALLEST as CAT_TALLEST } from "../actors/cat/size.mjs";

// How far the shade's edge clears the cat, metres.
const SMIDGE = 0.04;

// 6.0 m wide (Steve 12-22: the 4.1 m room "feels very narrow"; v2's was 6.4); a window in the back
// (north) wall too, behind the tree's corner, `backWindowFromEast` from the east wall.
export const SIZE = { width: 6.0, windowWidth: 1.6, sillDepth: 0.45, arch: [0.0, 1.6], backWindowFromEast: 0.4 };

// The living room in `box`; its west wall is the hall's east wall, where the
// arch is.
export function place(box) {
  const F = box.z0;
  // Centred in its front wall (Steve 12-23: "keep the window centered"). Its
  // shade comes down to clear the cat on the sill by a smidge (Steve 12-23: "The
  // shade basically needs to clear the max height of the cat by just a smidge"):
  // below it we see him, and a little of the room behind him.
  const shadeAt = windows.SIZE.sill + CAT_TALLEST + SMIDGE;
  const window = windows.place((box.x0 + box.x1 - SIZE.windowWidth) / 2, SIZE.windowWidth, (windows.SIZE.height - (shadeAt - windows.SIZE.sill)) / windows.SIZE.height);
  const sill = { x0: window.x0, x1: window.x1, z0: F, z1: F + SIZE.sillDepth, y: windows.SIZE.sill };
  const furniture = furnish(box, F + SIZE.arch[1]);
  const backWindow = { ...windows.place(box.x1 - SIZE.backWindowFromEast - SIZE.windowWidth, SIZE.windowWidth, 0), z: box.z1 };
  return {
    box, window, backWindow, sill, furniture,
    arch: { name: "arch", x: box.x0, a: F + SIZE.arch[0], b: F + SIZE.arch[1] },
    // The cat's sill, and the floor just inside it, where he jumps down to;
    // where the dog waits to be let out, his whole side along the front
    // wall, most of him in the living room, his snout through the arch at
    // the front doorway's edge (he faces it), out of sight of the street;
    // and the arch's front end, his way into the hall.
    spots: {
      sill: [sill.x0 + 0.35, F + 0.25], "below the sill": [sill.x0 + 0.1, F + 1.0],
      "dog waits": [box.x0 + 0.05, F + 0.18], "arch, front end": [box.x0, F + 0.55],
      ...furniture.spots,
    },
  };
}
