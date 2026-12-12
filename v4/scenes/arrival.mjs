// Scene 1a, the arrival: from the truck on the street to the tree set down
// halfway across the lawn. The call sheet: what the director told each
// actor before the camera rolled. No times: each direction ends when it is
// true in the world, and the scene takes its natural length. Where things
// stand at "action" and at "cut" is the scene's continuity
// (arrival_continuity.mjs).
//
//   Husband: on "action", drive in and park; get out; take the tree from
//            the bed and carry it halfway across the lawn; set it down.
//   Wife:    your cue is the truck stopping: go and let the dog out; once
//            he's out, step out and see he's all right; shut the door
//            against the cold, and go back to the kitchen.
//   Dog:     the truck stopping gets you up; out you go, and sit a few
//            metres to his right, watching him get the tree out; once it's
//            up, go to him (your training: go to your owner; keep clear of
//            the tree).
//   Cat:     stay on the sill, watching him; when the dog is out the door,
//            notice the dog.
//
//   Camera 1: open on the whole house. When the truck stops, keep him on
//            the left edge and bring the right edge in toward the cat. When
//            the dog is out the door, bring the right edge in past the cat,
//            to just right of the door. (operator.mjs: how he does it.)
//
// It ends with the truck parked, the tree on the ground, him hunched over
// it, the dog beside him, the door shut, the cat on the sill and her back
// in the kitchen.

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import * as continuity from "./arrival_continuity.mjs";
import { SPOTS } from "../world/places.mjs";
import { headingTo } from "../world/body.mjs";
export { WIDE as camera } from "../crew/tripod.mjs";
export { rolling } from "../crew/operator.mjs";

export const name = "the arrival";
// How far she opens the front door for the dog: about 86 degrees.
const DOOR_OPEN = 1.5;
const heard = (sound) => (v) => v.heard.includes(sound);
const saw = (event) => (v) => v.saw.includes(event);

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
    { do: "walk", to: "at the door", pace: "brisk", cue: heard("the truck stops"), react: 0.6 },
    // She faces the doorway: the way she'll step to look out.
    { do: "faces", heading: headingTo(SPOTS["at the door"], SPOTS["on the threshold"]) },
    { do: "opens the door", angle: DOOR_OPEN },
    // Once the dog is out she lets go (the door, at rest, stays open) and
    // steps onto the threshold, in full view, to see that he's all right;
    // then, since it's cold, she steps back and shuts it.
    { do: "holds the door open", angle: DOOR_OPEN, until: saw("the dog is out the door"), react: 0.15 },
    { do: "steps", to: "on the threshold" },
    { do: "watches", seconds: 0.8 },
    { do: "steps", to: "at the door", reach: 1 },
    { do: "shuts the door" },
    { do: "walk", to: "by the oven" },
    { do: "faces", heading: 0 },
  ] },
  dog: { ...dog, steps: [
    { do: "gets up", cue: heard("the truck stops"), react: 0.4 },
    { do: "walk", to: "dog waits" },
    { do: "faces", heading: Math.PI },
    { do: "goes out", cue: (v) => v.world.door.angle > 1.3, react: 0.3 },
    { do: "trots to", to: "watching the tailgate" },
    { do: "sits and watches", until: saw("the tree is up") },
  ] },
  cat: { ...cat, steps: [
    { do: "notices", subject: "dog", cue: saw("the dog is out the door"), react: 0.2 },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", right: "the cat", cue: heard("the truck stops"), until: saw("the dog is out the door") },
    { do: "frames", right: "the door" },
  ] },
};

export const start = continuity.start;
export const endState = (world) => ({ scene: name, ...continuity.end(world) });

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
