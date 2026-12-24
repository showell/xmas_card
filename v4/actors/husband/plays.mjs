// The husband playing his routine for the tree (tree_routine.mjs) as his
// directions: a task per phase or run of phases. The routine is made once
// from where the truck stands and where his call sheet has him drag it (its
// "drags it" direction's `toward` and `till`), the same for every phase.
//
//   routineFor(view) -> routine          his routine, for the truck and his call sheet
//   playsFrom(routineOf) -> plays        the same for another routine (routineOf(view) -> routine):
//                                        scene entering-house's (bring_in/plays.mjs)
//   plays(first, last, { first: event }?) -> task
//     A task playing his routine's phases `first` through `last` (PHASES), from the frame he
//     starts it, at the direction's quickness (limits.mjs; but while the tree tips on its own,
//     let go, at its physics' pace): his body, pose and the tree as the routine has them, his
//     head his own (the direction's `glances`, and `looking`: what his eyes are on between
//     them: glances.mjs, and where they rest once it is played, `me.eyes`); `event`, made the moment it starts. What the routine's frame does to
//     the world comes with it: a push on the door, the tree let spring, the bow, its events.

import { DT } from "../../world/clock.mjs";
import { looks, eyesOn } from "./glances.mjs";
import { routine } from "./tree_routine.mjs";
import { quickness } from "./limits.mjs";

const ROUTINES = new Map();
export function routineFor(view) {
  const t = view.world.truck, d = view.scene.cast.husband.steps.find((s) => s.do === "drags it"), key = JSON.stringify([t.x, t.z, t.heading, d.toward, String(d.till)]);
  if (!ROUTINES.has(key)) ROUTINES.set(key, routine(t, d.toward, d.till));
  return ROUTINES.get(key);
}

export const plays = playsFrom(routineFor);

export function playsFrom(routineOf) {
  return (first, last, { first: event } = {}) => (me, view, s, mem) => {
    const r = routineOf(view), from = r.phases[first][0], end = r.phases[last][1];
    const t = (mem.t = mem.t ?? from);
    if (t >= end - 1e-9) return { done: true };
    const q = r.falls && t >= r.falls[0] && t < r.falls[1] ? 1 : quickness(s);
    mem.t = t + DT * q;
    const f = r.at(t), share = (t - from) / (end - from);
    let why = null;
    for (const [w, at] of Object.entries(s.glances ?? {})) if (share >= at && !mem[w]) { mem[w] = true; why = w; }
    const head = s.looking && !why && !(me.glance && view.t < me.glance.until && me.glance.at !== s.looking) ? eyesOn(me, view, s.looking) : looks(me, view, why, false);
    // (Where his eyes rest once it is played: husband.mjs standing.)
    me.eyes = s.looking ?? null;
    const started = event && !mem.started ? ((mem.started = true), [{ name: event }]) : [];
    return { placed: { body: { ...f.body, speed: f.body.speed * q }, pose: f.pose }, tree: f.tree, sounds: f.sounds, pose: { headTurn: head.headTurn ?? 0, headTilt: head.headTilt ?? f.pose.headTilt },
      events: f.events?.length ? [...started, ...f.events] : started, springs: f.springs, bow: f.bow };
  };
}
