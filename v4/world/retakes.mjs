// Retakes: at each event or sound, some things should already have
// happened naturally. The scene's `retakes` lists them by the event's name,
// each `{ expect, holds(world) }` in the director's words; they are
// checked the frame the event is made, and one that fails stops the take:
// "Cut! Re-take!", naming the event, the time and what was expected. An
// event with retakes that never happens stops it too.
//
//   checkRetakes(world, scene, happened)   this frame's events and sounds;
//                                          `happened` (a Set) remembers every name made so far
//   checkAllHappened(scene, happened)      at cut: every event with retakes was made

export function checkRetakes(world, scene, happened) {
  for (const name of [...world.events, ...world.sounds].map((e) => e.name)) {
    happened.add(name);
    for (const r of scene.retakes?.[name] ?? []) if (!r.holds(world)) throw new Error(`[sim] ${scene.name}: Cut! Re-take: at "${name}" (${world.t} s), ${r.expect}`);
  }
}

export function checkAllHappened(scene, happened) {
  for (const name of Object.keys(scene.retakes ?? {})) if (!happened.has(name)) throw new Error(`[sim] ${scene.name}: Cut! Re-take: "${name}" never happened`);
}
