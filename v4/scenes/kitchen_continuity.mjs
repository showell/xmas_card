// Scene kitchen's continuity: where everything is when the camera rolls,
// and at "cut", for the next scene. The same time as scene decorating (the
// split screen's other half: Steve 12-23, "While he is in the living room
// decorating, the wife is dealing with the turkey"): the turkey in the hot
// oven, its timer running; the pets' bowls on the counter, the dog's food in
// his already; she has just taken the cat's food out of the fridge and is
// walking to the counter with the tin in her left hand.
//
//   start() -> world   the world at "action"
//   end(world) -> { bowls, tin, lid, oven, wife }   at "cut": the pets' food ready on the
//                      counter for a later scene, the oven shut, her by it

import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import { shut } from "../house/oven_works.mjs";
import { inHand } from "../props/tin.mjs";
import { toWorld, handsPose, restOf, STANDING_BEND, ELBOWS } from "../actors/wife/hands.mjs";
import { CARRY } from "../actors/wife/feeds_cat.mjs";
import { BOWLS, START, TIMER, CAMERA } from "./kitchen_marks.mjs";

export function start() {
  const camera = CAMERA(), me = { ...wife.start("by the oven", START.heading), x: START.at[0], z: START.at[1], speed: START.speed, at: null };
  const hand = toWorld(me, CARRY);
  me.pose = { ...me.pose, lean: 0, hip: 52, headTilt: 0.15, ...handsPose(me, [hand, restOf(me, STANDING_BEND)[1]], ELBOWS.down) };
  return {
    door: { angle: 0, omega: 0, push: 0 },
    oven: shut(TIMER),
    steam: [],
    bowls: structuredCopy(BOWLS),
    tin: { at: inHand(hand), tilt: 0, toward: 0, open: false },
    lid: null,
    food: null,
    speech: null,
    camera,
    crew: { operator: operator.start(camera) },
    actors: { wife: me },
  };
}

const structuredCopy = (o) => JSON.parse(JSON.stringify(o));

export function end(world) {
  const w = world.actors.wife;
  return { bowls: world.bowls, tin: world.tin, lid: world.lid, oven: { door: world.oven.door }, wife: { x: w.x, z: w.z, heading: w.heading } };
}
