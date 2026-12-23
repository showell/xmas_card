// Scene entering-house's continuity: where everything is when the camera rolls
// (we fade in on him in the front doorway, a little time after Act 1's
// last outdoor shot, Steve 12-22: "we can cut past a tiny bit of time")
// and where everything is at "cut", for the next scene.
//
//   start() -> world   the world at "action": the parked truck, the tree,
//                      the door, the camera, the crew and the actors
//   end(world) -> { tree, bag, bow, door, husband, dog, cat, wife }   at "cut"
//
// At "action": he is just inside the doorway, facing in, the bagged tree
// (re-bagged, its rope tied in a bow) trailing behind him by its butt in his
// right hand, most of it still out on the step; the front door open against
// its stop, as he left it; the dog lying on his bed by the stand
// (he bolted in at the second sproing, and has calmed down since); the cat
// off camera in the hall just past the arch, she beside him, both hidden by
// the hall's wall. The truck stands parked on the driveway, seen through the door.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";
import { headingTo } from "../world/ground.mjs";
import { bringInFor } from "../actors/husband/bring_in/plays.mjs";
import { MARKS, CAMERA, CAT_WAY, WIFE_START } from "./entering_house_marks.mjs";
import * as wife from "../actors/wife.mjs";
import { LIFTED as LIFTED_TRUCK } from "../props/truck_size.mjs";

export function start() {
  const first = bringInFor(MARKS).at(0), camera = CAMERA();
  return {
    truck: { x: PLAN.park[0], z: PLAN.park[1], heading: 0, speed: 0, curvature: 0, size: LIFTED_TRUCK },
    tree: first.tree,
    door: { angle: PLAN.door.stopRadians, omega: 0, push: 0 },
    camera,
    crew: { operator: operator.start(camera) },
    actors: {
      husband: { ...husband.start([first.body.x, first.body.z, first.body.heading]), riding: false, ...first.body, pose: first.pose },
      // (At attention, as on the lawn: lying, he turns to keep his owner in view, as a dog does.)
      dog: { ...dog.start("the dog's bed", headingTo(SPOTS["the dog's bed"], SPOTS["arch, front end"]), "lying", "husband"), down: true, attention: "lying" },
      // (At the hall's far end, beyond the arch, out of sight, standing, watching.)
      cat: { ...cat.start("sill", Math.PI), x: CAT_WAY[0][0], z: CAT_WAY[0][1], y: 0 },
      // (In the hall beside him, hidden by its wall, facing down it to the door.)
      wife: { ...wife.start("at the door", Math.PI), x: WIFE_START[0], z: WIFE_START[1], at: null },
    },
  };
}

export function end(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return {
    tree: { x: world.tree.x, y: world.tree.y, z: world.tree.z, heading: world.tree.heading, ...ends(world.tree) },
    bag: world.bag ? { x: world.bag.x, z: world.bag.z } : null,
    bow: world.bow ? { x: world.bow.x, z: world.bow.z } : null,
    door: { angle: world.door.angle },
    husband: { ...pick(a.husband), pose: a.husband.pose },
    dog: { ...pick(a.dog), posture: a.dog.posture },
    cat: { ...pick(a.cat), y: a.cat.y },
    wife: pick(a.wife),
  };
}
