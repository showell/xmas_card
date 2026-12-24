// Scene kitchen's continuity: where everything is when the camera rolls,
// and at "cut", for the next scene. The same time as scene decorating (the
// split screen's other half: Steve 12-23, "While he is in the living room
// decorating, the wife is dealing with the turkey"): the turkey in the hot
// oven, its timer running; the pets' bowls on the counter, the dog's food in
// his already; the oven mitts lying at the counter's end by the oven, a cloth
// by them; she has just taken the cat's food out of the fridge: she stands
// by it at the counter, her left hand on its door's handle, the door ajar,
// the tin in her right hand.
//
//   start() -> world   the world at "action"
//   end(world) -> { bowls, mitts, oven, wife }   at "cut": the pets' food ready on the
//                      counter for a later scene, the tin thrown away, the oven shut, her by
//                      it with the mitts in her hands, ready for him

import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/operator.mjs";
import { shut } from "../house/oven_works.mjs";
import { handsPose } from "../actors/wife/hands.mjs";
import { atTheFridge } from "../actors/wife/feeds_cat.mjs";
import { BOWLS, FEEDING, TIMER, CAMERA, CLOTH, MITTS } from "./kitchen_marks.mjs";

export function start() {
  const camera = CAMERA(), me = { ...wife.start("by the oven", FEEDING.facing), x: FEEDING.stance[0], z: FEEDING.stance[1], speed: 0, at: null };
  const hold = atTheFridge(me, FEEDING);
  me.pose = { ...me.pose, ...hold.bend, headTilt: 0.1, ...handsPose(me, hold.hands, hold.elbows) };
  return {
    door: { angle: 0, omega: 0, push: 0 },
    oven: shut(TIMER),
    steam: [],
    bowls: JSON.parse(JSON.stringify(BOWLS)),
    tin: hold.tin,
    fridge: { door: FEEDING.door.ajar },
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
