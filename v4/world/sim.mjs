// The frame loop: a scene runs once, frame by frame (DT seconds each,
// clock.mjs), and every frame is stored; the player only reads the stored
// frames. Each frame, in this order:
//
//   1. Free objects move on their momentum from the last frame (the door
//      swinging).
//   2. Carried objects wait for their actor.
//   3. Actors perceive the world (perceive.mjs): the free objects as they
//      now are, the others where they were, the sounds and events of the
//      last frame, and the choices already made this frame.
//   4. Actors choose (directions.mjs), in order: the scene's primary first,
//      then the rest by rank (wife, husband, cat, dog). The primary is
//      always the wife or the husband, so the dog always chooses last and
//      reacts to everyone.
//   5. Actors move (apply.mjs). Then the crew perceive the set and work
//      the camera.
//   6. Carried objects move with their actor (carry.mjs).
//
// Nothing here knows a story time: the scene runs until it says it is
// over, and throws past MAX_SECONDS, or when the world stops being solid
// (solids.mjs), or at a retake (retakes.mjs). The world makes one event of
// its own: "the <name> is out of the cab", the first frame all of him is
// clear of the truck.
//
//   run(scene) -> { frames, dt, seconds, end }
//     scene: { name, start(), primary(world), cast, crew, over(world), endState(world), retakes?,
//              free?, collision? }
//     free: the scene's free objects' steps (step 1), each step(world); the front door's if not given
//     collision(world): the first collision, if not firstCollision's (outdoors)
//     cast[name] and crew[name]: an actor module plus its `steps`
//     frames: a deep copy of the world at each frame, frame 0 at "action"
//   RANK: the actors' names in the order they choose, after the primary

import { DT } from "./clock.mjs";
import { firstCollision, outOfTheCab } from "./solids.mjs";
import { perceive } from "./perceive.mjs";
import { choose } from "./directions.mjs";
import { apply } from "./apply.mjs";
import { carry } from "./carry.mjs";
import { checkRetakes, checkAllHappened } from "./retakes.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import * as tripod from "../crew/tripod.mjs";

export const RANK = ["wife", "husband", "cat", "dog"];
const MAX_SECONDS = 120;

const copy = (o) => JSON.parse(JSON.stringify(o));

export function run(scene) {
  const world = scene.start();
  world.t = 0; world.sounds = []; world.events = [];
  for (const a of [...Object.values(world.actors), ...Object.values(world.crew)]) Object.assign(a, { step: 0, mem: {}, cuedAt: null });
  // Carried things start where their carrier has them.
  carry(world, scene);
  const frames = [copy(world)], happened = new Set();
  for (let n = 1; ; n++) {
    stepWorld(world, scene, n);
    checkRetakes(world, scene, happened);
    // The world is solid: nothing outdoors passes into anything (world/solids.mjs), and
    // indoors, in a scene that says so (its `collision`: world/solids_indoors.mjs).
    const hit = (scene.collision ?? firstCollision)(world);
    if (hit) throw new Error(`[sim] ${scene.name} at ${world.t} s: ${hit}`);
    frames.push(copy(world));
    if (scene.over(world)) break;
    if (world.t > MAX_SECONDS) throw new Error(`[sim] ${scene.name} still running at ${MAX_SECONDS} s: ${JSON.stringify(Object.fromEntries(Object.entries(world.actors).map(([k, a]) => [k, a.step])))}`);
  }
  checkAllHappened(scene, happened);
  return { frames, dt: DT, seconds: world.t, end: scene.endState(world) };
}

// One frame, the n-th, steps 1 to 6.
function stepWorld(world, scene, n) {
  const heard = world.sounds, seen = world.events; world.sounds = []; world.events = [];
  // 1. Free objects.
  if (scene.free) for (const step of scene.free) step(world);
  else if (world.door) stepDoor(world);
  // 3 and 4. Perceive and choose, primary first, then by rank.
  const primary = scene.primary(world);
  const order = [primary, ...RANK.filter((r) => r !== primary)].filter((r) => world.actors[r]);
  const decided = {};
  for (const name of order) {
    const me = world.actors[name];
    const view = perceive(me, world, decided, heard, seen, scene);
    decided[name] = choose(scene.cast[name], me, view);
  }
  // 5. Move.
  for (const name of order) apply(world, world.actors[name], decided[name], scene.cast[name]);
  // The crew watch the set as it now is, and work the camera.
  for (const [name, me] of Object.entries(world.crew)) {
    const view = perceive(me, world, decided, heard, seen, scene);
    // (A cut puts up another camera: a new set-up, at rest.)
    const d = choose(scene.crew[name], me, view);
    if (d.cut) world.camera = d.cut;
    tripod.step(world.camera, d.frame);
  }
  // 6. Carried things follow.
  carry(world, scene);
  for (const name of outOfTheCab(world)) world.events.push({ name: `the ${name} is out of the cab` });
  world.t = Number((n * DT).toFixed(6));
}
