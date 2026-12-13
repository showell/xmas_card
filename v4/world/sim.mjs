// The frame loop: a scene runs once, frame by frame (DT seconds each,
// clock.mjs), and every frame is stored; the player only reads the stored
// frames. Each frame, in this order:
//
//   1. Free objects move on their momentum from the last frame (the door
//      swinging, the tree falling).
//   2. Carried objects wait for their actor.
//   3. Actors perceive the world: the free objects as they now are, the
//      others where they were, the sounds and events of the last frame,
//      and the choices already made this frame.
//   4. Actors choose, in order: the scene's primary first, then the rest by
//      rank (wife, husband, cat, dog). The primary is always the wife or
//      the husband, so the dog always chooses last and reacts to everyone.
//   5. Actors move: positions from last frame's velocities, then the new
//      accelerations (body.mjs); a body that moves by its limbs (a dog
//      stepping round) moves by them (`movesLimbs`). A hand on the door
//      pushes it. Then the crew perceive the set and work the camera.
//   6. Carried objects move with their actor; a rider with his vehicle; a
//      carrier's hands go where the tree he holds now is.
//
// What actors perceive of each other's doings: sounds (heard by whoever is
// on the same side of the front wall, or by anyone if loud) and events
// (seen by everyone: the dog is out the door). Both are made in one frame
// and perceived in the next. A sound is heard only in the frame after it is
// made (`heard`); but both, once perceived, are remembered (`heardSoFar`,
// `saw`: everything this actor has heard or seen so far), since what they
// tell has happened.
//
// An actor's choices come from its directions (its call sheet: a list of
// steps `{ do, cue, react, ... }`, each perhaps waiting on a cue it must
// perceive) and, when it has no step under way, its standing orders.
// Nothing here knows a story time: the scene runs until it says it is
// over, and throws past MAX_SECONDS, or if a body on foot moves further
// into the truck (it is solid: truck.CLEAR; only getting out of the cab is
// a body inside it).
//
//   run(scene) -> { frames, dt, seconds, end }
//     scene: { name, start(), primary(world), cast, crew, over(world), endState(world) }
//     cast[name] and crew[name]: an actor module plus its `steps`
//     frames: a deep copy of the world at each frame, frame 0 at "action"
//   RANK: the actors' names in the order they choose, after the primary

import { DT } from "./clock.mjs";
import { stepFlight } from "./flight.mjs";
import { easeNumbers } from "./ease.mjs";
import { stepWalker } from "./body.mjs";
import { isOutdoors } from "./places.mjs";
import { clearance } from "./ways.mjs";
import { firstCollision, outOfTheCab } from "./solids.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import { stepTree } from "../props/tree.mjs";
import { carryTree, applyHold } from "../props/tree_carry.mjs";
import { stepParcels, applyParcel, carryParcels } from "../props/parcels.mjs";
import { rig } from "../draw/robot/rig.mjs";
import { robotPose } from "../draw/figures.mjs";
import * as truck from "../props/truck.mjs";
import * as tripod from "../crew/tripod.mjs";

export const RANK = ["wife", "husband", "cat", "dog"];
const MAX_SECONDS = 120;

const copy = (o) => JSON.parse(JSON.stringify(o));

// Who hears a sound: anyone on the same side of the front wall, and anyone
// at all if it is loud (the truck's engine cutting, heard in the house).
function hears(listener, sound) {
  return sound.loud || isOutdoors([listener.x, listener.z]) === isOutdoors(sound.at);
}

export function run(scene) {
  const world = scene.start();
  world.t = 0; world.sounds = []; world.events = [];
  for (const a of [...Object.values(world.actors), ...Object.values(world.crew)]) Object.assign(a, { step: 0, mem: {}, cuedAt: null });
  // Carried things start where their carrier has them.
  carry(world, scene);
  const frames = [copy(world)];
  for (let n = 1; ; n++) {
    stepWorld(world, scene, n);
    // The world is solid: nothing outdoors passes into anything (world/solids.mjs).
    const hit = firstCollision(world);
    if (hit) throw new Error(`[sim] ${scene.name} at ${world.t} s: ${hit}`);
    frames.push(copy(world));
    if (scene.over(world)) break;
    if (world.t > MAX_SECONDS) throw new Error(`[sim] ${scene.name} still running at ${MAX_SECONDS} s: ${JSON.stringify(Object.fromEntries(Object.entries(world.actors).map(([k, a]) => [k, a.step])))}`);
  }
  return { frames, dt: DT, seconds: world.t, end: scene.endState(world) };
}

// One frame, the n-th, steps 1 to 6. With `only` (an actor's name), only he
// chooses and moves, and the crew rest: a rehearsal (world/rehearse.mjs).
export function stepWorld(world, scene, n, only) {
  const heard = world.sounds, seen = world.events; world.sounds = []; world.events = [];
  // 1. Free objects.
  stepDoor(world);
  if (world.tree) stepTree(world);
  stepParcels(world);
  // 3 and 4. Perceive and choose, primary first, then by rank.
  const primary = only ?? scene.primary(world);
  const order = only ? [only] : [primary, ...RANK.filter((r) => r !== primary)].filter((r) => world.actors[r]);
  const decided = {};
  for (const name of order) {
    const me = world.actors[name];
    const view = perceive(me, world, decided, heard, seen, scene);
    decided[name] = choose(scene.cast[name], me, view);
  }
  // 5. Move.
  for (const name of order) apply(world, world.actors[name], decided[name], scene.cast[name]);
  // The crew watch the set as it now is, and work the camera.
  if (!only) for (const [name, me] of Object.entries(world.crew)) {
    const view = perceive(me, world, decided, heard, seen, scene);
    tripod.step(world.camera, choose(scene.crew[name], me, view).frame);
  }
  // 6. Carried things follow.
  carry(world, scene);
  outOfTheCab(world);
  world.t = Number((n * DT).toFixed(6));
}

// What an actor perceives this frame: the sounds he hears now, and
// everything he has heard and seen so far.
function perceive(me, world, decided, sounds, events, scene) {
  const now = sounds.filter((s) => hears(me, s)).map((s) => s.name);
  const add = (had, names) => [...had, ...names.filter((n) => !had.includes(n))];
  me.heardSoFar = add(me.heardSoFar ?? [], now);
  me.saw = add(me.saw ?? [], events.map((e) => e.name));
  return { t: world.t, world, scene, decided, heard: now, heardSoFar: me.heardSoFar, saw: me.saw };
}

// One actor's choice this frame: its current step, if its cue has come
// (and its `react` seconds have passed since), else its standing orders.
// A step that reports `done` ends, and the next step is tried in the same
// frame; if the finished step also says `keep`, its own decision is this
// frame's instead.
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

// Step 5 for one actor: his decision `d` applied to his body and to the
// world (the truck he drives, the door he pushes, the tree he grips or
// lets go), and his sounds and events made, for the next frame.
function apply(world, me, d, cast) {
  if (d.drive) truck.step(world.truck, d.drive);
  if (me.riding) { /* placed with the truck in step 6 */ }
  // In the air a body flies on, but can still twist (a cat does).
  else if (me.flight) { stepFlight(me); stepWalker(me, { speed: 0, heading: d.walk?.heading ?? me.heading }, d.gait ?? cast.gait); }
  else {
    // The truck is solid (world/solids.mjs checks every body each frame);
    // getting out of its cab, the one time a body is inside it, he only
    // moves out. One that moves further in is a bug in its choice, and the
    // scene stops there.
    const solid = { box: truck.footprint(world.truck), clear: truck.CLEAR }, was = clearance([me.x, me.z], solid);
    stepWalker(me, d.walk ?? { speed: 0, heading: me.heading }, d.gait ?? cast.gait);
    const now = clearance([me.x, me.z], solid);
    if (me.gettingOut && now < 0 && now < was - 1e-9) throw new Error(`[sim] ${cast.name} moves further into the truck getting out of it, at ${world.t} s (${me.x.toFixed(2)}, ${me.z.toFixed(2)})`);
  }
  // A leap starts now: the body leaves the ground in the next frame.
  if (d.leap) { me.flight = { ...d.leap }; me.speed = 0; me.yaw = 0; }
  // A decision may bring its own limits (`gait`, `poseRates`), quicker or slower than his usual.
  if (d.pose) easeNumbers(me.pose, d.pose, d.poseRates ?? cast.poseRates);
  // A body that moves by its limbs (a dog stepping round) moves now too.
  if (cast.movesLimbs) cast.movesLimbs(me, world.t);
  for (const k of ["look", "posture"]) if (d[k] !== undefined) me[k] = d[k];
  if (d.door) world.door.push = d.door;
  if (world.tree) applyHold(world, me, d);
  applyParcel(world, cast.name, d);
  if (d.dismount) { me.riding = false; me.gettingOut = true; }
  for (const s of d.sounds ?? []) world.sounds.push(s);
  for (const e of d.events ?? []) world.events.push(e);
}

// Step 6: riders with their vehicle, the tree with its carrier, and then
// the carrier's hands on the tree (his cast's `holdsTree`), so hands and
// tree agree every frame.
function carry(world, scene) {
  for (const a of Object.values(world.actors)) if (a.riding) truck.carryRider(world.truck, a);
  if (world.tree) {
    carryTree(world);
    const by = world.tree.held;
    if (by && scene.cast[by].holdsTree) Object.assign(world.actors[by].pose, scene.cast[by].holdsTree(world.actors[by], world.tree));
  }
  // A parcel in a robot's strong hand hangs from it, where the rig has it.
  carryParcels(world, (who) => strongHand(world.actors[who], scene.cast[who]));
}
// A robot's strong hand, as his rig draws it (draw/robot/rig.mjs), the right one unless the cast says left.
function strongHand(me, cast) {
  const k = cast.SCALE ?? 1, arms = rig(me, robotPose(cast.name, me, k), k).arms;
  return arms[(cast.STRONG ?? 1) > 0 ? 1 : 0].hand;
}
