// The fridge in the world: the kitchen's fridge (house/kitchen.mjs) and
// its door's state. Its door is wherever a hand puts it (world/effects.mjs
// fridge); a world that says nothing of it has it shut. Radians.
//
//   FRIDGE                        the fridge's piece (furniture/fridge.mjs takes it)
//   fridge: { door (radians open) }
//   doorOf(world) -> radians      its door's angle in this world

import { PLAN } from "../world/plan.mjs";

export const FRIDGE = PLAN.fixtures.find((p) => p.kind === "fridge");
export const doorOf = (world) => world.fridge?.door ?? 0;
