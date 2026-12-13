// The kitchen, at the back of the wing west of the hall: its doorway into
// the hall (no door), and the oven, where she works. Metres; x east, z north.
//
//   SIZE                               its depth, and its doorway's span from its south wall
//   place(wing, B) -> { box, doorway, spots }

export const SIZE = { depth: 5.0, doorwayFrom: 1.6, doorwayTo: 2.6 };

// The kitchen across the wing (x0..x1), its back wall at B; its east wall
// is the hall's west wall, and the doorway lies in it from z = a to z = b.
export function place(wing, B) {
  const box = { x0: wing.x0, x1: wing.x1, z0: B - SIZE.depth, z1: B };
  const doorway = { name: "kitchen doorway", x: box.x1, a: box.z0 + SIZE.doorwayFrom, b: box.z0 + SIZE.doorwayTo };
  const spots = {
    "kitchen doorway, kitchen side": [box.x1 - 0.5, (doorway.a + doorway.b) / 2],
    "by the oven": [box.x0 + 2.4, box.z1 - 1.7],
  };
  return { box, doorway, spots };
}
