// A scene playing beside this one, in the same house at the same time (a
// split screen's partner: a scene's `split`, crew/editor.mjs): from the frame
// after this scene makes the split's cue, the partner's take runs in step
// with this one, a frame each, as the editor shows them side by side, and
// what is said or made loud there is heard here (perceive.mjs: a loud sound
// is heard all through the house). Scene decorating hears her call from the
// kitchen so. The partner is shot again here, not borrowed from the editor:
// a scene runs the same every time.
//
//   nextRoom(partner, cue) -> { step(world), events(world) }   the scene's free step (step 1,
//     sounding the partner's frame) and its `events` hook (which notices the cue)

import { shoot } from "./sim.mjs";

// Each take's partner, by its world (the world object a take keeps from frame to frame).
const TAKES = new WeakMap();

export function nextRoom(partner, cue) {
  return {
    step(world) {
      const p = TAKES.get(world);
      if (!p) return;
      const f = p.started ? p.take.next() : p.take.frames[0];
      p.started = true;
      for (const s of f?.sounds ?? []) if (s.loud) world.sounds.push({ ...s });
    },
    events(world) {
      if (!TAKES.has(world) && world.events.some((e) => e.name === cue)) TAKES.set(world, { take: shoot(partner, { playback: true }), started: false });
      return [];
    },
  };
}
