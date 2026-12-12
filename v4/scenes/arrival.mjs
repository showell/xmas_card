// Scene 1a, the arrival: from the truck on the street to the tree set down
// halfway across the lawn. The call sheet: what the director told each
// actor before the camera rolled. No times: each direction ends when it is
// true in the world, and the scene takes its natural length.
//
//   Husband: on "action", drive in and park; get out; take the tree from
//            the bed and carry it halfway across the lawn; set it down.
//   Wife:    your cue is the truck door: go and let the dog out, shut the
//            door against the snow, and go back to the kitchen.
//   Dog:     (his training) go to your owner; keep clear of the tree.
//   Cat:     stay on the sill.
//
// It ends with the truck parked, the tree on the ground, him hunched over
// it, the dog beside him, the door shut, the cat on the sill and her back
// in the kitchen; its last frame is saved for the next scene's continuity.

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import { SPOTS } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { NORTH_LANE } from "../outside/road.mjs";
import { headingTo } from "../world/body.mjs";
import { ends } from "../props/tree.mjs";
export { camera, rolling } from "../crew/camera.mjs";

export const name = "the arrival";
// How far she opens the front door for the dog: about 86 degrees.
const DOOR_OPEN = 1.5;

export const cast = {
  husband: { ...husband, steps: [
    { do: "drive" },
    { do: "opens the cab door" },
    { do: "walk", from: "seat", to: "tailgate" },
    { do: "turn", heading: 0 },
    { do: "takes hold of the tree" },
    { do: "draws it out", metres: 0.9 },
    { do: "hauls it in and lifts it" },
    { do: "carries it", to: SPOTS.halfway },
    { do: "sets it down" },
    { do: "hunches over it", seconds: 1.5 },
  ] },
  wife: { ...wife, steps: [
    { do: "walk", to: "at the door", cue: (v) => v.heard.includes("the truck door"), react: 0.6 },
    { do: "faces", heading: headingTo(SPOTS["at the door"], SPOTS.doorstep) },
    { do: "opens the door", angle: DOOR_OPEN },
    // Once the dog is out she lets go (the door, at rest, stays open) and
    // steps onto the threshold, in full view, to see that he's all right;
    // then, since it's cold, she steps back and shuts it.
    { do: "holds the door open", angle: DOOR_OPEN, until: (v) => v.world.actors.dog.z < PLAN.F, react: 0.15 },
    { do: "steps", to: "on the threshold" },
    { do: "watches", seconds: 0.8 },
    { do: "steps", to: "at the door", reach: 1 },
    { do: "shuts the door" },
    { do: "walk", to: "by the oven" },
    { do: "faces", heading: 0 },
  ] },
  dog: { ...dog, steps: [
    { do: "gets up", cue: (v) => v.heard.includes("the truck door"), react: 0.4 },
    { do: "walk", to: "dog waits" },
    { do: "faces", heading: Math.PI },
    { do: "goes out", cue: (v) => v.world.door.angle > 1.3, react: 0.3 },
  ] },
  cat: { ...cat, steps: [] },
};

export function start() {
  return {
    truck: { x: 34, z: NORTH_LANE, heading: -Math.PI / 2, speed: 5, curvature: 0 },
    tree: { x: 0, y: 0.75, z: 0, heading: 0, inBed: true, held: null, grip: { along: 0, y: 0.75 }, vy: 0, resting: false },
    door: { angle: 0, omega: 0, push: 0 },
    actors: {
      husband: husband.start([0, 0, -Math.PI / 2]),
      wife: wife.start("by the oven", 0),
      dog: dog.start("dog's bed", Math.PI * 0.75),
      cat: cat.start("sill", -Math.PI / 2),
    },
  };
}

// The husband leads outside; once her cue comes, she leads in the house.
export function primary(world) {
  return world.actors.wife.step > 0 && world.actors.wife.step < cast.wife.steps.length ? "wife" : "husband";
}

// Done when every direction is done and everyone has come to rest: then
// the director lets it run a second more and calls cut.
export function over(world) {
  const a = world.actors, done = (n) => a[n].step >= cast[n].steps.length;
  const still = Object.values(a).every((x) => Math.abs(x.speed) < 0.02);
  const settled = done("husband") && done("wife") && done("dog") && world.door.angle === 0 && world.tree.resting && a.dog.posture === "sit" && still;
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  if (!settled) world.cutAt = undefined;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}

// What the next scene starts from: where everything is, exactly.
export function endState(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return {
    scene: name,
    truck: { x: world.truck.x, z: world.truck.z, heading: world.truck.heading },
    tree: { x: world.tree.x, y: world.tree.y, z: world.tree.z, heading: world.tree.heading, ...ends(world.tree) },
    door: { angle: world.door.angle },
    husband: { ...pick(a.husband), pose: a.husband.pose },
    wife: { ...pick(a.wife), room: "kitchen" },
    dog: { ...pick(a.dog), posture: a.dog.posture },
    cat: { ...pick(a.cat), y: a.cat.y },
  };
}

