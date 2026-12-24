// The frame loop: a scene runs once, frame by frame (DT seconds each,
// clock.mjs), and every frame is stored; the player only reads the stored
// frames. Each frame, in this order:
//
//   1. The scene's free objects move on their momentum from the last frame
//      (the door swinging).
//   2. Carried objects wait for their actor.
//   3. Actors perceive the world (perceive.mjs): the free objects as they
//      now are, the others where they were, the sounds and events of the
//      last frame, and the choices already made this frame.
//   4. Actors choose (directions.mjs), in order: the scene's primary first,
//      then the rest by rank (wife, husband, cat, dog). The primary is
//      always the wife or the husband, so the dog always chooses last and
//      reacts to everyone.
//   5. Actors move, and their decisions act on the scene's objects
//      (apply.mjs, by the scene's effects). Then the crew perceive the set
//      and work the camera.
//   6. Carried objects move with their actor (carry.mjs).
//
// Nothing here knows a story time: the scene runs until the director
// calls cut, when the scene has stayed settled (its `settled`) for its
// `hold` seconds, else HOLD (a settled scene that stirs again starts the count over), and
// throws past MAX_SECONDS, or when the world stops being solid
// (the scene's `collision`), or at a retake (retakes.mjs). The loop names
// no object: the scene gives its free objects, their effects, its
// collision check and the events its world makes of its own.
//
//   run(scene, { playback, t0 }?) -> { frames, dt, seconds, end }   the whole take (its world's clock
//     starts at t0, else its continuity's `t`, else 0: seconds is the take's length either way)
//   shoot(scene, { playback, t0 }?) -> take: { frames, dt, next(), done, cutFrame, seconds, end }
//     the take a frame at a time, as the card plays: next() runs one frame more and returns
//     it (frames' last), or null once cut; cutFrame is the frame the director will call cut
//     on, once the scene has settled (undefined before, or if it stirs again); seconds and
//     end once done
//     t0: the clock at "action", if not the continuity's (a scene shot to stand beside another, on
//     its clock: scene to-the-kitchen's continuity)
//     playback: the card playing for its audience (play.html): the costly check, the world's
//     solidity (`collision`), is skipped (Steve 12-23: it runs in the tests and tools, which
//     check every take before it deploys); the cheap ones, the retakes, still stop a bad take
//     scene: { name, continuity: { start(), end(world) }, primary(world), cast, crew,
//              settled(world), hold?, retakes?, free?, collision? }
//     hold: seconds the director lets a settled scene run before he calls cut, if not HOLD
//     end: { scene: its name, ...its continuity's end at "cut" }
//     free: the scene's free objects' steps (step 1), each step(world); none if not given
//     effects, vehicle: what decisions do to its objects (apply.mjs)
//     collision(world): the first collision, or null; none checked if not given
//     events(world) -> [event]: events the world makes of its own this frame (after step 6)
//     cast[name] and crew[name]: an actor module plus its `steps`
//     frames: a deep copy of the world at each frame, frame 0 at "action"
//   RANK: the card's four actors in the order they choose, after the primary

import { DT } from "./clock.mjs";
import { perceive } from "./perceive.mjs";
import { choose } from "./directions.mjs";
import { apply } from "./apply.mjs";
import { carry } from "./carry.mjs";
import { checkRetakes, checkAllHappened } from "./retakes.mjs";
import * as tripod from "../crew/tripod.mjs";

export const RANK = ["wife", "husband", "cat", "dog"];
const MAX_SECONDS = 120;
// Settled, the director lets it run a second more, and calls cut.
const HOLD = 1.0;

const copy = (o) => JSON.parse(JSON.stringify(o));

export function run(scene, opts) {
  const take = shoot(scene, opts);
  while (take.next());
  return { frames: take.frames, dt: DT, seconds: take.seconds, end: take.end };
}

export function shoot(scene, { playback = false, t0: clock } = {}) {
  const world = scene.continuity.start();
  // (A scene cut straight in from a scene playing beside another keeps that other's clock, and an
  // actor carried over from it keeps her directions where they were: continuity's `t`, her step.)
  const t0 = clock ?? world.t ?? 0;
  world.t = t0; world.sounds = []; world.events = [];
  for (const a of [...Object.values(world.actors), ...Object.values(world.crew)]) Object.assign(a, { step: a.step ?? 0, mem: a.mem ?? {}, cuedAt: a.cuedAt ?? null });
  // Carried things start where their carrier has them.
  carry(world, scene);
  const frames = [copy(world)], happened = new Set();
  let cutAt, n = 0;
  const take = { frames, dt: DT, done: false, cutFrame: undefined, seconds: undefined, end: undefined };
  take.next = () => {
    if (take.done) return null;
    n += 1;
    stepWorld(world, scene, n, t0);
    checkRetakes(world, scene, happened);
    // The world is solid, as the scene checks it (outdoors world/solids.mjs,
    // indoors world/solids_indoors.mjs).
    const hit = playback ? null : scene.collision?.(world) ?? null;
    if (hit) throw new Error(`[sim] ${scene.name} at ${world.t} s: ${hit}`);
    const frame = copy(world);
    frames.push(frame);
    if (!scene.settled(world)) { cutAt = undefined; take.cutFrame = undefined; }
    else if (cutAt === undefined) { cutAt = world.t + (scene.hold ?? HOLD); take.cutFrame = frameAt(n, cutAt, t0); }
    if (cutAt !== undefined && world.t >= cutAt) {
      checkAllHappened(scene, happened);
      Object.assign(take, { done: true, seconds: Number((world.t - t0).toFixed(6)), end: { scene: scene.name, ...scene.continuity.end(world) } });
    } else if (world.t - t0 > MAX_SECONDS) throw new Error(`[sim] ${scene.name} still running at ${MAX_SECONDS} s: ${JSON.stringify(Object.fromEntries(Object.entries(world.actors).map(([k, a]) => [k, a.step])))}`);
    return frame;
  };
  return take;
}

// The first frame from the n-th whose second (as the loop counts them) reaches t.
function frameAt(n, t, t0) {
  while (Number((t0 + n * DT).toFixed(6)) < t) n++;
  return n;
}

// One frame, the n-th, steps 1 to 6.
function stepWorld(world, scene, n, t0) {
  const heard = world.sounds, seen = world.events; world.sounds = []; world.events = [];
  // 1. Free objects.
  for (const step of scene.free ?? []) step(world);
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
  for (const name of order) apply(world, world.actors[name], decided[name], scene.cast[name], scene);
  // The crew watch the set as it now is, and work the camera.
  for (const [name, me] of Object.entries(world.crew)) {
    const view = perceive(me, world, decided, heard, seen, scene);
    const d = choose(scene.crew[name], me, view);
    tripod.step(world.camera, d.frame);
  }
  // 6. Carried things follow.
  carry(world, scene);
  for (const e of scene.events?.(world) ?? []) world.events.push(e);
  world.t = Number((t0 + n * DT).toFixed(6));
}
