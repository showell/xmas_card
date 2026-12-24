// The cat, lying, senses his moment (scene mischief, Steve 12-24): his ears prick up, and his eyes go
// from one thing to the next, his head turning to each, as he lies ("scanning between the opening, the
// dog, and the tree"); nothing else of him moves. Then, very gently, he gets up onto all fours where he
// is ("gets up").
//
//   "scans"    { looks }: his ears up, he looks at each of `looks` in turn (subjects: an actor's or a
//              spot's name, or a point [x, y, z]) for GLANCE seconds; done after the last
//   "gets up"  very gently up onto his feet where he is (RISE_RATE), his eyes on what he watches; done
//              when he is up
//
//   scans(me, view, s, mem) -> decision
//   getsUp(me, view, s, mem) -> decision

import { DT } from "../../world/clock.mjs";
import { watches } from "./watches.mjs";
import { poseRates } from "./poses.mjs";

// How long each glance holds, seconds (his head turns to it quickly: poses.mjs `turn`).
export const GLANCE = 0.8;
// Getting up, how quickly he rises (poses.mjs `rise`, a second): very gently.
const RISE_RATE = 0.6;

export function scans(me, view, s, mem) {
  mem.t = (mem.t ?? 0) + DT;
  const k = Math.min(s.looks.length - 1, Math.floor(mem.t / GLANCE)), done = mem.t >= s.looks.length * GLANCE;
  me.watching = s.looks[k];
  return { walk: { speed: 0, heading: me.heading }, pose: { ...watches(me, view), flick: 1, rise: 0, leap: 0 }, done, keep: done };
}

export function getsUp(me, view, s, mem) {
  me.alert = true;
  const look = watches(me, view);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...look, flick: 1, rise: 1, leap: 0 }, poseRates: { ...poseRates, rise: RISE_RATE }, done: me.pose.rise > 0.99, keep: true };
}
