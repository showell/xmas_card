// Scene kitchen's continuity: where everything is when the camera rolls,
// and at "cut", for the next scene. The same time as scene decorating (the
// split screen's other half: Steve 12-23, "While he is in the living room
// decorating, the wife is dealing with the turkey"): the turkey in the hot
// oven, its timer running; the pets' bowls on the counter, the dog's food in
// his already; the oven mitts lying at the counter's end by the oven, a cloth
// by them; she has just taken the cat's food out of the fridge and is
// walking to the counter with the tin in her left hand.
//
//   start() -> world   the world at "action"
//   end(world) -> { bowls, mitts, oven, wife }   at "cut": the pets' food ready on the
//                      counter for a later scene, the tin thrown away, the oven shut, her by
//                      it with the mitts in her hands, ready for him

import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import { shut } from "../house/oven_works.mjs";
import { inHand } from "../props/tin.mjs";
import { toWorld, handsPose, restOf, STANDING_BEND, ELBOWS } from "../actors/wife/hands.mjs";
import { CARRY } from "../actors/wife/handles.mjs";
import { BOWLS, START, TIMER, CAMERA, CLOTH, MITTS } from "./kitchen_marks.mjs";

export function start() {
  const camera = CAMERA(), me = { ...wife.start("by the oven", START.heading), x: START.at[0], z: START.at[1], speed: START.speed, at: null };
  const hand = toWorld(me, CARRY[0]);
  me.pose = { ...me.pose, lean: 0, hip: 52, headTilt: 0.15, ...handsPose(me, [hand, restOf(me, STANDING_BEND)[1]], ELBOWS.down) };
  return {
    door: { angle: 0, omega: 0, push: 0 },
    oven: shut(TIMER),
    steam: [],
    bowls: JSON.parse(JSON.stringify(BOWLS)),
    tin: { at: inHand(hand), tilt: 0, toward: 0, open: false },
    lid: null,
    mitts: MITTS.map((m) => ({ ...m, at: [...m.at] })),
    cloth: { ...CLOTH, at: [...CLOTH.at] },
    food: null,
    speech: null,
    camera,
    crew: { operator: operator.start(camera) },
    actors: { wife: me },
  };
}

export function end(world) {
  const w = world.actors.wife;
  return { bowls: world.bowls, mitts: world.mitts, oven: { door: world.oven.door }, wife: { x: w.x, z: w.z, heading: w.heading } };
}
