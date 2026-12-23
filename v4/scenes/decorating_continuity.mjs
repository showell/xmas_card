// Scene decorating's continuity: where everything is when the camera rolls,
// and at "cut", for the next scene. A fade from scene entering-house (Steve
// 12-23): in the time cut, the tree went up in its stand, the bag and the
// bow he tossed aside were cleared away, and the pets shifted a little.
//
//   start() -> world   the world at "action"
//   end(world) -> { ornaments, husband, dog, cat }   at "cut"
//
// At "action": the tree stands in its stand in the corner, open; the front
// door shut; the ornament box where it was, at the rug's far end; he stands
// at it, about to reach down for the first ball; the dog lying a little off
// his bed toward the bookcase, facing the action; the cat perched on the
// armchair's arm nearer the tree, lying along it. The wife is elsewhere.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import { PLAN } from "../world/plan.mjs";
import { decoratingFor } from "../actors/husband/decorate/plays.mjs";
import { TREE, DECORATING, DOG_AT, DOG_FACING, CAT_ON, CAT_FACING, CAMERA } from "./decorating_marks.mjs";

export function start() {
  const first = decoratingFor(DECORATING).at(0), camera = CAMERA();
  return {
    tree: TREE,
    ornaments: [],
    door: { angle: 0, omega: 0, push: 0 },
    camera,
    crew: { operator: operator.start(camera) },
    actors: {
      husband: { ...husband.start([first.body.x, first.body.z, first.body.heading]), riding: false, ...first.body, pose: first.pose },
      // (Lying, his eyes doing the work: his neck turns, his body stays; the action is all within it.)
      dog: { ...dog.start("the dog's bed", DOG_FACING, "lying", "husband"), x: DOG_AT[0], z: DOG_AT[1], at: null, down: true },
      cat: { ...cat.start("sill", CAT_FACING), ...CAT_ON },
    },
  };
}

export function end(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return {
    ornaments: world.ornaments,
    husband: { ...pick(a.husband), pose: a.husband.pose },
    dog: { ...pick(a.dog), posture: a.dog.posture },
    cat: { ...pick(a.cat), y: a.cat.y },
  };
}
