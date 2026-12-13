// Down, the dog watches (watches.mjs). Lying, only his neck turns: his body
// never turns on the ground. Once he stands attention he turns as a dog
// does (twist.mjs): rising onto his front paws, stepping round, and, as
// his owner gets far off, standing up; up, he turns on his feet
// (stands_watching.mjs).
//
// Told to lie down, he stops, turns on his feet to face his owner, and
// lies down facing him.

import { headingTo, dist } from "../../world/ground.mjs";
import { whereHeaded } from "../../look/predict.mjs";
import { gazesAtOwner, ownerOf } from "./neck.mjs";
import { watches } from "./watches.mjs";
import { twists, offShoulders, LAZY, FAR } from "./twist.mjs";
import { plantPaws } from "./paw_step.mjs";
import { standsWatching } from "./stands_watching.mjs";
import { turnsOnFeet } from "./turns_on_feet.mjs";

// How far ahead (seconds) he predicts where his owner is going.
const LOOKAHEAD = 1.2;

export function liesWatching(me, view) {
  const look = watches(me, view);
  if (!me.attentive) return { posture: "lying", look, pose: { wag: 0.3, down: 1 } };
  const owner = ownerOf(me, view.world), here = [me.x, me.z], ahead = whereHeaded(owner, LOOKAHEAD), toward = headingTo(here, ahead);
  const moving = Math.abs(owner.speed) > 0.05;
  if (me.stood) return standsWatching(me, toward, moving, look);
  // At attention: he rises once his owner is headed past a lazy turn of his
  // neck, and stays up; up, he steps round as he needs to, and stands once
  // his owner is getting far off. A step under way always runs to its end.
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
