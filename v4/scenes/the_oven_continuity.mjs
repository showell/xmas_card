// Scene the-oven's continuity: where everything is when the camera rolls, and at "cut". A fade from
// scene to-the-kitchen (Steve 12-24: "We will do a fade cut, so that we don't need to save the exact
// posture of the husband and wife, but they should be in roughly the same place"; and never back in
// time): he stands squared up to the oven, a step on from where it left him; she stands ready with the mitts, as scene kitchen
// left her, a little to the west (its marks' SHIFT: off the camera's line); the kitchen as it left it (the pets' food in their bowls, the oven shut), but for the
// oven's heat, built up again in the time cut (she had let some out looking in).
//
//   start() -> world   the world at "action"
//   end(world) -> { husband, wife, oven }   at "cut"

import * as husband from "../actors/husband.mjs";
import * as operator from "../crew/operator.mjs";
import { run } from "../world/sim.mjs";
import * as kitchen from "./kitchen.mjs";
import { OPENING, CAMERA, SHIFT } from "./the_oven_marks.mjs";

// A frame's own directions, which the scene's call sheet gives afresh.
const fresh = ({ step, mem, cuedAt, heardSoFar, saw, ...a }) => a;
const copy = (o) => JSON.parse(JSON.stringify(o));

// Scene kitchen's last frame (shot once).
let last;
const kitchenEnd = () => (last = last ?? run(kitchen, { playback: true }).frames.at(-1));

export function start() {
  const k = copy(kitchenEnd()), camera = CAMERA(), first = husband.openingOf(OPENING).at(0);
  // (She and the mitts in her hands, moved together.)
  const moved = (p) => [p[0] + SHIFT[0], p[1], p[2] + SHIFT[1]], w = fresh(k.actors.wife);
  return {
    door: { angle: 0, omega: 0, push: 0 },
    oven: { ...k.oven, heat: 1 }, steam: [], bowls: k.bowls, tin: null, lid: null, mitts: k.mitts.map((m) => ({ ...m, at: moved(m.at) })), cloth: k.cloth, food: null, speech: null,
    camera,
    crew: { operator: operator.start(camera) },
    actors: {
      husband: { ...husband.start([first.body.x, first.body.z, first.body.heading]), riding: false, ...first.body, pose: first.pose },
      wife: { ...w, x: w.x + SHIFT[0], z: w.z + SHIFT[1] },
    },
  };
}

export function end(world) {
  const a = world.actors, pick = (x) => ({ x: x.x, z: x.z, heading: x.heading });
  return { husband: pick(a.husband), wife: pick(a.wife), oven: { door: world.oven.door } };
}
