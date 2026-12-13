// Down, the dog watches: his head and eyes on his owner's face (or, once
// told, on the tree as it goes down). Lying, only his neck turns: his body
// never turns on the ground. Once he stands attention he turns as a dog
// does, rising onto his front paws and stepping round (twist.mjs).
//
// Told to lie down, he stops, turns on his feet to face his owner, and
// lies down facing him.

import { DT } from "../../world/clock.mjs";
import { headingTo, wrap, dirOf } from "../../world/ground.mjs";
import { TURNING } from "./gaits.mjs";
import { gazesAtOwner, gazesOn, ownerOf } from "./neck.mjs";
import { plantPaws, twists, offShoulders, LAZY } from "./twist.mjs";

// How far ahead (seconds) he predicts where his owner is going.
const LOOKAHEAD = 1.2;
// How far his paws travel for each radian he turns on the spot (metres):
// the treads that move his legs as he turns.
const TREAD = 0.25;

// Where his owner is headed: the heading from him to where his owner will
// be LOOKAHEAD seconds on, at his pace and heading.
function predicted(me, owner) {
  const [dx, dz] = dirOf(owner.heading), ahead = owner.speed * LOOKAHEAD;
  return headingTo([me.x, me.z], [owner.x + dx * ahead, owner.z + dz * ahead]);
}

// What he looks at: his owner's face; or the tree's middle, as it goes down.
function gazes(me, view) {
  if (me.focus !== "tree") return gazesAtOwner(me, view);
  const tr = view.world.tree;
  return gazesOn(me, view, [tr.x, tr.y, tr.z], "the tree");
}

export function liesWatching(me, view) {
  const look = gazes(me, view);
  if (!me.attentive) return { posture: "lying", look, pose: { wag: 0.3, down: 1 } };
  // At attention: he rises once his owner is headed past a lazy turn of his
  // neck, and stays up; up, he steps round as he needs to.
  const owner = ownerOf(me, view.world), toward = predicted(me, owner);
  if (!me.paws) plantPaws(me);
  if (!me.risen && Math.abs(offShoulders(me, toward)) > LAZY) me.risen = true;
  if (me.risen && me.pose.rise >= 1) twists(me, view.t, toward, Math.abs(owner.speed) > 0.05);
  return { posture: me.risen ? "propped" : "lying", look, pose: { wag: 0.3, down: 1, rise: me.risen ? 1 : 0 } };
}

// The task: he stops where he is, turns on his feet to face his owner, and
// lies down, and stays down: from now on he watches from there (his
// standing orders, `me.down`).
export function liesDown(me, view, s, mem) {
  me.down = true;
  const owner = ownerOf(me, view.world), toOwner = headingTo([me.x, me.z], [owner.x, owner.z]);
  if (!mem.facing) {
    const look = gazesAtOwner(me, view);
    const turned = Math.abs(me.speed) < 0.02 && Math.abs(wrap(toOwner - me.heading)) < 0.06 && Math.abs(me.yaw) < 0.1;
    if (!turned) {
      me.treads = (me.treads ?? 0) + Math.abs(me.yaw) * DT * TREAD;
      return { walk: { speed: 0, heading: toOwner }, gait: TURNING, posture: "move", look, pose: { wag: 0.4, down: 0 } };
    }
    // Facing him, he plants himself: no more turn in him as he drops.
    mem.facing = true; me.yaw = 0;
  }
  return { ...liesWatching(me, view), done: true, keep: true };
}
