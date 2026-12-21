// What an actor (or a member of the crew) perceives of the others' doings:
// sounds, heard by whoever is on the same side of the front wall, or by
// anyone if loud; and events (the dog is out the door), seen by everyone.
// Both are made in one frame and perceived in the next. A sound is heard
// only in the frame after it is made (`heard`); but both, once perceived,
// are remembered (`heardSoFar`, `saw`: everything this actor has heard or
// seen so far), since what they tell has happened.
//
//   perceive(me, world, decided, sounds, events, scene) -> view
//     view: { t, world, scene, decided, heard, heardSoFar, saw }
//     writes `me.heardSoFar` and `me.saw`

import { isOutdoors } from "./places.mjs";

// Who hears a sound: anyone on the same side of the front wall, and anyone
// at all if it is loud (the truck's engine cutting, heard in the house).
function hears(listener, sound) {
  return sound.loud || isOutdoors([listener.x, listener.z]) === isOutdoors(sound.at);
}

// What an actor perceives this frame: the sounds he hears now, and
// everything he has heard and seen so far.
export function perceive(me, world, decided, sounds, events, scene) {
  const now = sounds.filter((s) => hears(me, s)).map((s) => s.name);
  const add = (had, names) => [...had, ...names.filter((n) => !had.includes(n))];
  me.heardSoFar = add(me.heardSoFar ?? [], now);
  me.saw = add(me.saw ?? [], events.map((e) => e.name));
  return { t: world.t, world, scene, decided, heard: now, heardSoFar: me.heardSoFar, saw: me.saw };
}
