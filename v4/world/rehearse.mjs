// A rehearsal: an actor runs his next directions forward on a copy of the
// world, frame by frame, through the sim's own frame step (sim.mjs
// stepWorld), he alone acting, everyone else holding still. After every
// frame it asks whether anything outdoors passes into anything
// (solids.mjs) and whether his body does what it may not (`faults`, his
// own). So a choice he rehearses (where to stand, how far to step back)
// is right by construction: it is what will happen. The sim is the same
// every run, so each rehearsal's answer is kept, by when and what was asked.
//
//   rehearse(world, scene, who, steps, faults, frames = 600) -> { ok, why, t }
//     steps: his directions to run (the scene's own, one perhaps with a
//     choice filled in); faults(me, world) -> string | null. ok when they
//     are all done with no fault; else `why`, the first fault (or the error
//     a task threw), and when.

import { stepWorld } from "./sim.mjs";
import { firstCollision } from "./solids.mjs";
import { DT } from "./clock.mjs";

const KEPT = new Map();

export function rehearse(world, scene, who, steps, faults, frames = 600) {
  const key = `${scene.name} ${who} ${world.t} ${JSON.stringify(steps)}`;
  if (KEPT.has(key)) return KEPT.get(key);
  const w = JSON.parse(JSON.stringify(world)), me = w.actors[who], n0 = Math.round(world.t / DT);
  Object.assign(me, { step: 0, mem: {}, cuedAt: null });
  const s = { ...scene, cast: { ...scene.cast, [who]: { ...scene.cast[who], steps } } };
  let out = { ok: false, why: `not done in ${frames} frames`, t: w.t };
  try {
    for (let n = 1; n <= frames; n++) {
      stepWorld(w, s, n0 + n, who);
      const why = firstCollision(w) ?? faults(me, w);
      if (why) { out = { ok: false, why, t: w.t }; break; }
      if (me.step >= steps.length) { out = { ok: true, t: w.t }; break; }
    }
  } catch (e) { out = { ok: false, why: e.message, t: w.t }; }
  KEPT.set(key, out);
  return out;
}
