// Scene truck-arrival's continuity: where everything is when the camera rolls, and
// where everything is when the director calls cut, exactly, for the next
// scene to start from (as on a set, where continuity is kept between takes).
//
//   start() -> world   the world at "action": truck, tree, door, camera,
//                      crew and actors, each in its own module's state
//   end(world) -> { truck, tree, door, camera, husband, wife, dog, cat }
//                      places (metres) and headings (radians) at "cut"

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import { NORTH_LANE } from "../outside/road.mjs";
import { TOP_SPEED } from "../props/truck_turn.mjs";
import { SPOTS } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { headingTo } from "../world/ground.mjs";
import { ends } from "../props/tree.mjs";
import * as tripod from "../crew/tripod.mjs";
import * as operator from "../crew/operator.mjs";
import { LIFTED_TRUCK } from "../actors/husband/tree_routine.mjs";

// Before "action": the truck coming along the north lane with him at the
// wheel and the tree in its bed; the door shut, her inside beside it,
// facing out, her right hand on its knob, the dog sitting in the arch from
// the living room, his snout at the doorway's edge, between her and the
// front wall, both out of sight; the cat lying on the sill, facing west;
// the camera on the establishing wide. The tree's place here is a
// placeholder: in the bed, it is placed with the truck in the first frame's
// step 6 (props/tree_in_bed.mjs carryTree), and the husband with his seat.
export function start() {
  const camera = tripod.start();
  return {
    truck: { x: 34, z: NORTH_LANE, heading: -Math.PI / 2, speed: TOP_SPEED, curvature: 0, size: LIFTED_TRUCK },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, bed: null, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    camera,
    crew: { operator: operator.start(camera) },
    actors: {
      husband: husband.start([0, 0, -Math.PI / 2]),
      wife: wife.start("at the door", headingTo(SPOTS["at the door"], SPOTS["out on the step"]), { holdingKnob: true }),
      dog: dog.start("dog waits", headingTo(SPOTS["dog waits"], SPOTS["in the doorway"]), "sit", "husband"),
      cat: cat.start("sill", -Math.PI / 2),
    },
  };
}

// At "cut": where everything is, for the next scene.
export function end(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return {
    truck: { x: world.truck.x, z: world.truck.z, heading: world.truck.heading },
    tree: { x: world.tree.x, y: world.tree.y, z: world.tree.z, heading: world.tree.heading, ...ends(world.tree) },
    door: { angle: world.door.angle },
    camera: { yaw: world.camera.yaw, fov: world.camera.fov },
    husband: { ...pick(a.husband), pose: a.husband.pose },
    wife: { ...pick(a.wife), room: "kitchen" },
    dog: { ...pick(a.dog), posture: a.dog.posture, bend: a.dog.bend, rise: a.dog.pose.rise },
    cat: { ...pick(a.cat), y: a.cat.y, room: "living room" },
  };
}
