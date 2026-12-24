// The cat, lying, senses his moment (scene mischief, Steve 12-24): his ears prick up, and his head
// sweeps slowly side to side, scanning, as he lies; nothing else of him moves. Then, very gently, he
// gets up onto all fours where he is ("gets up").
//
//   "scans"    { subject }: his ears up, his head sweeping SWEEP either side of `subject` (a spot or an
//              actor), SWEEPS times, at his neck's leisurely pace (SWEEP_RATE); done when the last
//              sweep is back on it
//   "gets up"  very gently up onto his feet where he is (RISE_RATE), his eyes on what he watches; done
//              when he is up
//
//   scans(me, view, s, mem) -> decision
//   getsUp(me, view, s, mem) -> decision

import { DT } from "../../world/clock.mjs";
import { watches } from "./watches.mjs";
import { poseRates } from "./poses.mjs";

// How far either side his head sweeps (radians), how many times across and back, and how quickly
// (radians of a sweep's phase a second: a sweep across and back takes 2 pi over this).
const SWEEP = 0.55, SWEEPS = 1, SWEEP_RATE = 2.8;
// Getting up, how quickly he rises (poses.mjs `rise`, a second): very gently.
const RISE_RATE = 0.6;

export function scans(me, view, s, mem) {
  me.watching = s.subject;
  mem.phase = (mem.phase ?? 0) + SWEEP_RATE * DT;
  const look = watches(me, view), done = mem.phase >= 2 * Math.PI * SWEEPS;
  const turn = look.turn + (done ? 0 : SWEEP * Math.sin(mem.phase));
  return { walk: { speed: 0, heading: me.heading }, pose: { ...look, flick: 1, turn, rise: 0, leap: 0 }, done, keep: done };
}

export function getsUp(me, view, s, mem) {
  me.alert = true;
  const look = watches(me, view);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...look, flick: 1, rise: 1, leap: 0 }, poseRates: { ...poseRates, rise: RISE_RATE }, done: me.pose.rise > 0.99, keep: true };
}
