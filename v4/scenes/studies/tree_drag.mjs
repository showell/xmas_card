// A study, outside the story: the first part of taking the tree off the
// truck. The husband gets out of his cab, comes round to the tailgate,
// nudges the tree's tip over and drags it along itself till just under half
// its weight is off the bed (actors/husband/drag_plan.mjs), and straightens
// up. Nobody else is on the lot, and no crew: it is watched through its own
// cameras (study.html?study=tree_drag). It runs in the sim like any scene
// (world/sim.mjs).
//
// The truck stands parked where the plan parks it (world/plan.mjs `park`),
// a little askew, as he parks it in scene 1a; he stands just out of his
// cab (the spot "seat"), facing as it does, his hands empty.
const ASKEW = 0.15;

import * as husband from "../../actors/husband.mjs";
import { SPOTS } from "../../world/places.mjs";
import { PLAN } from "../../world/plan.mjs";
import { WIDE, start as tripodStart } from "../../crew/tripod.mjs";

export const name = "the tree drag (study)";
export const camera = WIDE;

export const cast = {
  husband: { ...husband, steps: [
    { do: "steps up to the tailgate", from: "seat", via: "truck west corner", plan: "drag" },
    { do: "drags it to the edge", quick: husband.BRISK },
  ] },
};
export const crew = {};

export function start() {
  const [x, z] = PLAN.park, at = SPOTS.seat;
  return {
    truck: { x, z, heading: ASKEW, speed: 0, curvature: 0 },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, bed: null, held: null, grip: null, vy: 0, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    camera: tripodStart(),
    crew: {},
    actors: { husband: { ...husband.start([at[0], at[1], ASKEW]), riding: false, gettingOut: true } },
  };
}

export const primary = () => "husband";

// Cut a second after he has straightened up.
export function over(world) {
  const h = world.actors.husband;
  if (h.step >= cast.husband.steps.length && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}

export const endState = (world) => ({ scene: name, tree: { x: world.tree.x, z: world.tree.z, heading: world.tree.heading } });
