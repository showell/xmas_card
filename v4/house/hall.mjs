// The hall, the house's main corridor, front to back: the front door at its
// south end; off its west wall the bedroom, the bathroom and the kitchen
// doorway; through the arch in its east wall the living room. The dog's bed
// is here. Metres; x east, z north.
//
//   SIZE                                          its width, west to east
//   place(box, door, kitchenDoorway) -> { box, spots }

export const SIZE = { width: 2.0 };

// The hall from x0 to x1 and front (z0) to back (z1), given the placed front
// door and kitchen doorway; its spots are named points [x, z] on the way
// from the kitchen to the door.
export function place(box, door, kitchenDoorway) {
  const F = box.z0;
  const spots = {
    // Her way to the door keeps to the hall's east side.
    "hall south": [door.b + 0.2, F + 2.2],
    "dog's bed": [door.mid + 0.45, F + 3.2],
    "hall north": [door.mid, kitchenDoorway.a - 1.0],
    "kitchen doorway, hall side": [box.x0 + 0.6, (kitchenDoorway.a + kitchenDoorway.b) / 2],
  };
  return { box, spots };
}
