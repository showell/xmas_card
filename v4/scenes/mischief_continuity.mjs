// Scene mischief's continuity: where everything is when the camera rolls, and at "cut". The living
// room as scene to-the-kitchen left it (twelve balls on the tree, the dog lying off his bed, the cat
// on the armchair's arm), the time since cut: he is in the kitchen. The cat has perked up before the
// camera rolls (Steve 12-24: "The cat should already have perked up BEFORE the camera started
// rolling"): up on his feet on the arm, alert, no longer coy, his eyes on the tree.
//
//   start() -> world   the world at "action"
//   end(world) -> { cat }   at "cut"

import * as operator from "../crew/operator.mjs";
import { run } from "../world/sim.mjs";
import * as toTheKitchen from "./to_the_kitchen.mjs";
import { CAMERA } from "./mischief_marks.mjs";

// A frame's own directions, which the scene's call sheet gives afresh.
const fresh = ({ step, mem, cuedAt, heardSoFar, saw, ...a }) => a;
const copy = (o) => JSON.parse(JSON.stringify(o));

// Scene to-the-kitchen's last frame (shot once).
let last;
const before = () => (last = last ?? run(toTheKitchen, { playback: true }).frames.at(-1));

export function start() {
  const r = copy(before()), camera = CAMERA(), cat = fresh(r.actors.cat);
  return {
    t: r.t,
    tree: r.tree, ornaments: r.ornaments, door: r.door,
    camera,
    crew: { operator: operator.start(camera) },
    actors: {
      cat: { ...cat, alert: true, coy: false, watching: "the stand", pose: { ...cat.pose, rise: 1, turn: 0, nod: 0 } },
      dog: fresh(r.actors.dog),
    },
  };
}

export function end(world) {
  const c = world.actors.cat;
  return { cat: { x: c.x, z: c.z, y: c.y, heading: c.heading } };
}
