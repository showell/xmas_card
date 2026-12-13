// The bedroom, at the front of the wing west of the hall: a window centred
// in its front wall, and its door off the hall, near its north end. Metres;
// x east, z north.
//
//   SIZE                                       its window's width
//   place(box, width, innerDoor) -> { box, window, door }

import * as windows from "./windows.mjs";

export const SIZE = { windowWidth: 1.6 };

// `box` is the room, `width` its width (the wing's); its east wall is the
// hall's west wall. `innerDoor` is { width, height } of the inside doors;
// the door lies in the wall x = box.x1, its north edge 0.3 m from the
// room's north wall.
export function place(box, width, innerDoor) {
  return {
    box,
    // Its shade is down: we never see into the bedroom.
    window: windows.place(box.x0 + (width - SIZE.windowWidth) / 2, SIZE.windowWidth, 1),
    door: { x: box.x1, a: box.z1 - 0.3 - innerDoor.width, b: box.z1 - 0.3, height: innerDoor.height },
  };
}
