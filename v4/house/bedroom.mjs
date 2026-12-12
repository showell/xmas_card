// The bedroom, at the front of the wing west of the hall: a window centred
// in its front wall, and its door off the hall, near its north end.

import * as windows from "./windows.mjs";

export const SIZE = { windowWidth: 1.6 };

// `box` is the room, `width` its width (the wing's); its east wall is the
// hall's west wall.
export function place(box, width, innerDoor) {
  return {
    box,
    window: windows.place(box.x0 + (width - SIZE.windowWidth) / 2, SIZE.windowWidth),
    door: { x: box.x1, a: box.z1 - 0.3 - innerDoor.width, b: box.z1 - 0.3, height: innerDoor.height },
  };
}
