// A study, outside the story and outside the sim: his routine for the tree
// (actors/husband/tree_routine.mjs), from just out of the cab door to his
// break on the lawn about halfway to the door, played whole, for Steve's
// look (study.html?study=tree_pull). The study parks the truck where scene
// 1a's plan parks it (`worldStart`), so the scene's own camera (study.html's
// "camera 1") sees it as the film will.
//
//   frames() -> the frames, as the sim stores them (world/sim.mjs)

import { routine, PHASES, LIFTED_TRUCK } from "../../actors/husband/tree_routine.mjs";
import { PLAN } from "../../world/plan.mjs";
import { SPOTS } from "../../world/places.mjs";
import { start as tripodStart } from "../../crew/tripod.mjs";
import * as husband from "../../actors/husband.mjs";
import { DT } from "../../world/clock.mjs";

export const name = "the tree pull (study)";
// The truck parked where the plan parks it (world/plan.mjs `park`), a little askew, as he parks it in
// scene 1a; nobody else on the lot, and no crew: the world the frames are drawn in.
const ASKEW = 0.15;
function worldStart() {
  const [x, z] = PLAN.park, at = SPOTS.seat;
  return {
    truck: { x, z, heading: ASKEW, speed: 0, curvature: 0, size: LIFTED_TRUCK },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, bed: null, held: null, grip: null, vy: 0, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    camera: tripodStart(),
    crew: {},
    actors: { husband: { ...husband.start([at[0], at[1], ASKEW]), riding: false, gettingOut: true } },
  };
}
export const cast = { husband: { steps: PHASES.map((d) => ({ do: d })) } };

export function frames() {
  const base = worldStart(), r = routine(base.truck, SPOTS.halfway), out = [];
  for (let n = 0, t = 0; t <= r.seconds + 1e-9; n++, t = n * DT) {
    const { body, pose, tree, sounds, phase } = r.at(t);
    const actor = { ...base.actors.husband, ...body, riding: false, gettingOut: false, step: phase, pose };
    out.push({ ...base, t, sounds, events: [], tree, actors: { husband: actor } });
  }
  return out;
}
