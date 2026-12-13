// A study, outside the story: the husband takes the tree from the bed of his
// parked truck, carries it to where scene 1a sets it down, and sets it down.
// Nobody else is on the lot, and no crew: the study is looked at through
// its own cameras (tools/study.html). It runs in the sim like any scene
// (world/sim.mjs), so what it gets right, the scene gets right.
//
// The truck stands parked where the plan parks it (world/plan.mjs `park`),
// a little askew, as he parks it in scene 1a; he stands behind it, where
// he comes round from his cab door (the spot "truck rear"), his hands empty.
const ASKEW = 0.15;

import * as husband from "../../actors/husband.mjs";
import { SPOTS } from "../../world/places.mjs";
import { PLAN } from "../../world/plan.mjs";
import { WIDE, start as tripodStart } from "../../crew/tripod.mjs";

export const name = "the tree hoist (study)";
export const camera = WIDE;

export const cast = {
  husband: { ...husband, steps: [
    { do: "steps up to the tailgate" },
    { do: "takes hold of the tree" },
    { do: "draws it out" },
    { do: "walks his hands in" },
    { do: "lifts it" },
    { do: "backs it out" },
    { do: "tucks it under his arm" },
    { do: "carries it", to: SPOTS.halfway },
    { do: "sets it down" },
    { do: "hunches over it", seconds: 1.5 },
  ] },
};
export const crew = {};

export function start() {
  const [x, z] = PLAN.park, at = SPOTS["truck rear"];
  return {
    truck: { x, z, heading: ASKEW, speed: 0, curvature: 0 },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, slid: 0, held: null, grip: null, vy: 0, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    camera: tripodStart(),
    crew: {},
    actors: { husband: { ...husband.start([at[0], at[1], 0]), riding: false } },
  };
}

export const primary = () => "husband";

// Cut a second after he has done everything and the tree lies still.
export function over(world) {
  const h = world.actors.husband, settled = h.step >= cast.husband.steps.length && world.tree.resting && Math.abs(h.speed) < 0.02;
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}

export const endState = (world) => ({ scene: name, tree: { x: world.tree.x, z: world.tree.z, heading: world.tree.heading } });
