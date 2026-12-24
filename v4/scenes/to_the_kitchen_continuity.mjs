// Scene to-the-kitchen's continuity: where everything is when the camera rolls, and at "cut". A
// straight cut from scene decorating (Steve 12-24: "the first scene where we don't have a fade"): it
// starts exactly where decorating is cut, on its clock, and the kitchen as it is in the split
// screen's left half at that frame. The living room's camera, the split over, shows its whole frame
// again: as wide, the same up and down, so the cat on the armchair's arm and the chair come back
// into the picture.
//
//   atTheCut() -> { room, kitchen }   decorating's last frame, and the kitchen's beside it, on the
//                                     same clock (shot once)
//   start() -> world   the world at "action"
//   end(world) -> { husband, wife, mitts }   at "cut"
//
// At "action": twelve balls on the tree; he stands back from his work, turned toward the arch,
// having heard her call; the dog lying by his bed, his eyes on him; the cat on the armchair's arm.
// In the kitchen she has just called him, by the oven; the mitts lie at the counter's end, and the
// pets' food is ready in their bowls. She, the dog and the cat go on with their directions where
// they were (their scenes' call sheets: to_the_kitchen.mjs); he has new ones.

import * as operator from "../crew/operator.mjs";
import { run, shoot } from "../world/sim.mjs";
import { DT } from "../world/clock.mjs";
import { ASPECT, aspectOf, HANDHELD } from "../crew/tripod.mjs";
import * as decorating from "./decorating.mjs";
import * as kitchen from "./kitchen.mjs";

const RAD = Math.PI / 180;
// A frame's own directions, which the scene's call sheet gives afresh.
const fresh = ({ step, mem, cuedAt, heardSoFar, saw, ...a }) => a;
const copy = (o) => JSON.parse(JSON.stringify(o));

// Scene decorating's last frame, and the kitchen's beside it (world/next_room.mjs: from the frame
// after the split's cue, a kitchen frame for each), the kitchen shot on decorating's clock so the
// two rooms keep one time across the cut.
let cut;
export function atTheCut() {
  if (cut) return cut;
  const D = run(decorating, { playback: true }).frames, cue = D.findIndex((f) => (f.events ?? []).some((e) => e.name === decorating.SPLIT));
  // (Its clock at action is decorating's there, as decorating's own clock has it, unrounded: started at
  // the frame's rounded time, the two clocks' rounding to the microsecond could part.)
  const room = D[D.length - 1], n = D.length - 1 - cue - 1, K = shoot(kitchen, { playback: true, t0: D[0].t + (cue + 1) * DT });
  while (K.frames.length <= n) if (!K.next()) throw new Error("[to-the-kitchen] the kitchen is cut before decorating is");
  if (K.frames[n].t !== room.t) throw new Error(`[to-the-kitchen] the kitchen's clock is ${K.frames[n].t}, decorating's ${room.t}`);
  return (cut = { room, kitchen: K.frames[n] });
}

export function start() {
  const { room, kitchen: k } = copy(atTheCut());
  // The whole frame: as tall, twice as wide (the half's 9/8 to the screen's 9/16).
  const { aspect, ...head } = room.camera, tall = Math.tan((head.fov * RAD) / 2) * aspectOf(room.camera);
  // (He heard her too, and works the head as quickly as he will in his hands: tripod.mjs HANDHELD.)
  const camera = { ...head, fov: (2 * Math.atan(tall / ASPECT)) / RAD, fovRate: 0, limits: HANDHELD };
  return {
    t: room.t,
    tree: room.tree, ornaments: room.ornaments, door: room.door,
    oven: k.oven, steam: k.steam, bowls: k.bowls, tin: k.tin, lid: k.lid, mitts: k.mitts, cloth: k.cloth, food: k.food, speech: k.speech,
    camera,
    crew: { operator: operator.start(camera) },
    actors: { husband: fresh(room.actors.husband), dog: room.actors.dog, cat: room.actors.cat, wife: k.actors.wife },
  };
}

export function end(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return { husband: pick(a.husband), wife: pick(a.wife), mitts: world.mitts };
}
