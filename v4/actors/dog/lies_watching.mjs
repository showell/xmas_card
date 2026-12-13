// Down, the dog watches: his head and eyes on his owner's face (or, once
// told, on the tree as it goes down). Lying, only his neck turns: his body
// never turns on the ground. Once he stands attention he turns as a dog
// does, rising onto his front paws and stepping round, and, as his owner
// gets far off, standing up (twist.mjs); up, he turns on his feet.
//
// Told to lie down, he stops, turns on his feet to face his owner, and
// lies down facing him.

import { headingTo, dirOf, dist } from "../../world/ground.mjs";
import { gazesAtOwner, gazesOn, ownerOf } from "./neck.mjs";
import { plantPaws, twists, offShoulders, LAZY, SETTLED, FAR } from "./twist.mjs";
import { turnsOnFeet } from "./turns_on_feet.mjs";

// How far ahead (seconds) he predicts where his owner is going.
const LOOKAHEAD = 1.2;

// Where his owner will be LOOKAHEAD seconds on, at his pace and heading.
function predicted(owner) {
  const [dx, dz] = dirOf(owner.heading), ahead = owner.speed * LOOKAHEAD;
  return [owner.x + dx * ahead, owner.z + dz * ahead];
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
  const owner = ownerOf(me, view.world), here = [me.x, me.z], ahead = predicted(owner), toward = headingTo(here, ahead);
  const moving = Math.abs(owner.speed) > 0.05;
  // Up on all fours: he turns on his feet, lazily, when he must.
  if (me.stood) {
    me.paws = null;
    if (me.turning || Math.abs(offShoulders(me, toward)) > (moving ? SETTLED : LAZY)) {
      const turn = turnsOnFeet(me, toward);
      me.turning = !!turn;
      if (turn) return { ...turn, look, pose: { wag: 0.5, down: 0, rise: 0 } };
    }
    return { posture: "stand", look, pose: { wag: 0.5, down: 0, rise: 0 } };
  }
  // At attention: he rises once his owner is headed past a lazy turn of his
  // neck, and stays up; up, he steps round as he needs to, and stands once
  // his owner is getting far off.
  if (!me.paws) plantPaws(me);
  if (!me.risen && Math.abs(offShoulders(me, toward)) > LAZY) me.risen = true;
  const goingFar = moving && dist(here, ahead) > FAR && dist(here, ahead) > dist(here, [owner.x, owner.z]);
  if (me.pawStep || (me.risen && me.pose.rise >= 1)) twists(me, view.t, toward, moving, goingFar);
  const standing = me.pawStep?.stands || me.stood;
  const pose = standing ? { wag: 0.5, down: 0, rise: 0 } : { wag: 0.3, down: 1, rise: me.risen ? 1 : 0 };
  return { posture: standing ? "stand" : me.risen ? "propped" : "lying", look, pose };
}

// The task: he stops where he is, turns on his feet to face his owner, and
// lies down, and stays down: from now on he watches from there (his
// standing orders, `me.down`).
export function liesDown(me, view, s, mem) {
  me.down = true;
  const owner = ownerOf(me, view.world), toOwner = headingTo([me.x, me.z], [owner.x, owner.z]);
  if (!mem.facing) {
    const look = gazesAtOwner(me, view), turn = turnsOnFeet(me, toOwner);
    if (turn) return { ...turn, look, pose: { wag: 0.4, down: 0 } };
    mem.facing = true;
  }
  return { ...liesWatching(me, view), done: true, keep: true };
}
