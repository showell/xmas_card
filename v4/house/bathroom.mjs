// The bathroom, in the wing between the bedroom and the kitchen, with its
// door off the hall.

export const SIZE = { depth: 1.6 };

// The bathroom across the wing (x0..x1), its north wall at z1.
export function place(wing, z1, innerDoor) {
  const box = { x0: wing.x0, x1: wing.x1, z0: z1 - SIZE.depth, z1 };
  return { box, door: { x: box.x1, a: (box.z0 + box.z1 - innerDoor.width) / 2, b: (box.z0 + box.z1 + innerDoor.width) / 2, height: innerDoor.height } };
}
