// A looker's focus: the one he looks at, by name (an actor, or a spot: world/places.mjs SPOTS),
// and the point on him he looks at. One who rides is where his vehicle (the truck) is. Metres.
//
//   whereIs(world, who) -> [x, z]
//   focusPoint(world, who, y) -> [x, y, z]

import { SPOTS } from "../world/places.mjs";

// Where an actor is on the ground, [x, z] (his vehicle, while he rides).
export function whereIs(world, who) {
  const a = world.actors[who];
  if (!a && SPOTS[who]) return SPOTS[who];
  if (a.riding) return [world.truck.x, world.truck.z];
  return [a.x, a.z];
}
// The point `y` metres up on him (his face, his head), [x, y, z].
export const focusPoint = (world, who, y) => { const [x, z] = whereIs(world, who); return [x, y, z]; };
