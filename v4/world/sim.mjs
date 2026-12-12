// The frame loop: a scene runs once, frame by frame, and is stored; the
// screen only reads the stored frames. Each frame, in this order:
//
//   1. Free objects move on their momentum from the last frame (the door
//      swinging, the tree falling).
//   2. Carried objects wait for their actor.
//   3. Actors perceive the world: the free objects as they now are, the
//      others where they were, the sounds of the last frame, and the
//      choices already made this frame.
//   4. Actors choose, in order: the scene's primary first, then the rest by
//      rank (wife, husband, cat, dog). The dog always reacts.
//   5. Actors move: positions from last frame's velocities, then the new
//      accelerations (body.mjs). A hand on the door pushes it.
//   6. Carried objects move with their actor; a rider with his vehicle.
//
// What actors perceive of each other's doings: sounds (heard by whoever is
// on the same side of the front wall, or by anyone if loud) and events
// (seen by everyone: the dog is out the door). Both are made in one frame
// and perceived in the next. A sound is heard only in the frame after it is
// made; an event, once seen, stays seen (`saw`: every event this actor has
// seen so far), since what it tells has happened.
//
// An actor's choices come from its directions (the call sheet: a list of
// steps, each maybe waiting on a cue it must perceive) and, when it has no
// step under way, its standing orders. Nothing here knows a story time:
// the scene runs until its call sheet is done.

import { DT, stepWalker, easeNumbers } from "./body.mjs";
import { isOutdoors } from "./places.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import { stepTree, carryTree } from "../props/tree.mjs";
import * as truck from "../props/truck.mjs";
import * as tripod from "../crew/tripod.mjs";

export const RANK = ["wife", "husband", "cat", "dog"];
const MAX_SECONDS = 120;

const copy = (o) => JSON.parse(JSON.stringify(o));

// Who hears a sound: anyone on the same side of the front wall, and anyone
// at all if it is loud (the truck door, heard in the kitchen).
function hears(listener, sound) {
  return sound.loud || isOutdoors([listener.x, listener.z]) === isOutdoors(sound.at);
}

export function run(scene) {
  const world = scene.start();
  world.t = 0; world.sounds = []; world.events = [];
  for (const a of [...Object.values(world.actors), ...Object.values(world.crew)]) Object.assign(a, { step: 0, mem: {}, cuedAt: null });
  // Carried things start where their carrier has them.
  carry(world);
  const frames = [copy(world)];
  for (let n = 1; ; n++) {
    const heard = world.sounds, seen = world.events; world.sounds = []; world.events = [];
    // 1. Free objects.
    stepDoor(world);
    stepTree(world);
    // 3 and 4. Perceive and choose, primary first, then by rank.
    const primary = scene.primary(world);
    const order = [primary, ...RANK.filter((r) => r !== primary)].filter((r) => world.actors[r]);
    const decided = {};
    for (const name of order) {
      const me = world.actors[name];
      const view = { t: world.t, world, decided, heard: heard.filter((s) => hears(me, s)).map((s) => s.name), saw: remember(me, seen) };
      decided[name] = choose(scene.cast[name], me, view);
    }
    // 5. Move.
    for (const name of order) apply(world, world.actors[name], decided[name], scene.cast[name]);
    // The crew watch the set as it now is, and work the camera.
    for (const [name, me] of Object.entries(world.crew)) {
      const view = { t: world.t, world, decided, heard: heard.filter((s) => hears(me, s)).map((s) => s.name), saw: remember(me, seen) };
      tripod.step(world.camera, choose(scene.crew[name], me, view).frame);
    }
    // 6. Carried things follow.
    carry(world);
    world.t = Number((n * DT).toFixed(6));
    frames.push(copy(world));
    if (scene.over(world)) break;
    if (world.t > MAX_SECONDS) throw new Error(`[sim] ${scene.name} still running at ${MAX_SECONDS} s: ${JSON.stringify(Object.fromEntries(Object.entries(world.actors).map(([k, a]) => [k, a.step])))}`);
  }
  return { frames, dt: DT, seconds: world.t, end: scene.endState(world) };
}

// What an actor has seen so far: the events he had seen, and this frame's.
function remember(me, seen) {
  me.saw = [...(me.saw ?? []), ...seen.map((e) => e.name).filter((n) => !(me.saw ?? []).includes(n))];
  return me.saw;
}

// One actor's choice this frame: its current step, if its cue has come
// (and its reaction time passed), else its standing orders.
function choose(cast, me, view) {
  const steps = cast.steps;
  while (me.step < steps.length) {
    const s = steps[me.step];
    if (s.cue && me.cuedAt === null) {
      if (!s.cue(view, me)) return cast.standing(me, view);
      me.cuedAt = view.t;
    }
    if (s.cue && view.t - me.cuedAt < (s.react ?? 0)) return cast.standing(me, view);
    const task = cast.tasks[s.do];
    if (!task) throw new Error(`[sim] ${cast.name} has no task "${s.do}"`);
    const out = task(me, view, s, me.mem);
    if (!out.done) return out;
    me.step++; me.mem = {}; me.cuedAt = null;
    if (out.keep) return out;
  }
  return cast.standing(me, view);
}

function apply(world, me, d, cast) {
  if (d.drive) truck.step(world.truck, d.drive);
  if (me.riding) { /* placed with the truck in step 6 */ }
  else stepWalker(me, d.walk ?? { speed: 0, heading: me.heading }, d.gait ?? cast.gait);
  if (d.pose) easeNumbers(me.pose, d.pose, cast.poseRates);
  for (const k of ["look", "mood"]) if (d[k] !== undefined) me[k] = d[k];
  if (d.door) world.door.push = d.door;
  if (d.grip) Object.assign(world.tree, { held: d.grip.by, inBed: false, grip: d.grip.at });
  if (d.gripRates) easeNumbers(world.tree.grip, d.gripRates.target, d.gripRates.rates);
  if (d.release) { world.tree.held = null; world.tree.vy = 0; }
  if (d.dismount) me.riding = false;
  for (const s of d.sounds ?? []) world.sounds.push(s);
  for (const e of d.events ?? []) world.events.push(e);
}

function carry(world) {
  for (const a of Object.values(world.actors)) if (a.riding) truck.carryRider(world.truck, a);
  carryTree(world);
}
