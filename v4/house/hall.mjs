// The hall, the house's main corridor, front to back: the front door at its
// south end; off its west wall the bedroom, the bathroom and the kitchen
// doorway; through the arch in its east wall the living room. The dog's bed
// is here, and where he waits to be let out.

export const SIZE = { width: 2.0 };

// The hall from x0 to x1 and front (z0) to back (z1), with the front door
// and the kitchen doorway placed.
export function place(box, door, kitchenDoorway) {
  const F = box.z0;
  const spots = {
    // The dog waits straight behind the doorway, clear of her and of the swing.
    "dog waits": [door.mid - 0.15, F + 1.8],
    // Her way to the door keeps to the hall's east side, past the waiting dog.
    "hall south": [door.b + 0.2, F + 2.2],
    "dog's bed": [door.mid + 0.45, F + 3.2],
    "hall north": [door.mid, kitchenDoorway.a - 1.0],
    "kitchen doorway, hall side": [box.x0 + 0.6, (kitchenDoorway.a + kitchenDoorway.b) / 2],
  };
  return { box, spots };
}
