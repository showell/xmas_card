// The bathroom, in the wing between the bedroom and the kitchen, with its
// door off the hall, centred in its east wall. Metres; x east, z north.
//
//   SIZE                                  its depth, south to north
//   place(wing, z1, innerDoor) -> { box, door }

export const SIZE = { depth: 1.6 };

// The bathroom across the wing (x0..x1), its north wall at z1; `innerDoor`
// is { width, height } of the house's inside doors. The door lies in the
// wall x = box.x1, from z = a to z = b.
export function place(wing, z1, innerDoor) {
  const box = { x0: wing.x0, x1: wing.x1, z0: z1 - SIZE.depth, z1 };
  return { box, door: { x: box.x1, a: (box.z0 + box.z1 - innerDoor.width) / 2, b: (box.z0 + box.z1 + innerDoor.width) / 2, height: innerDoor.height } };
}
