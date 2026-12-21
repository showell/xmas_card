// Following a call sheet: an actor's choice each frame comes from its
// directions (a list of steps `{ do, cue, react, ... }`, each perhaps
// waiting on a cue it must perceive) and, when it has no step under way,
// its standing orders.
//
//   choose(cast, me, view) -> decision
//     cast: the actor's module plus its `steps`; me: its state (`step`,
//     `mem`, `cuedAt`, which this writes); view: what it perceives
//     (perceive.mjs)
//
// Its current step runs if its cue has come (and its `react` seconds have
// passed since), else its standing orders do. A step that reports `done`
// ends, and the next step is tried in the same frame; if the finished step
// also says `keep`, its own decision is this frame's instead.

export function choose(cast, me, view) {
  const steps = cast.steps;
  while (me.step < steps.length) {
    const s = steps[me.step];
    if (s.cue && me.cuedAt === null) {
      if (!s.cue(view, me)) return cast.standing(me, view);
      me.cuedAt = view.t;
    }
    if (s.cue && view.t - me.cuedAt < (s.react ?? 0)) return cast.standing(me, view);
    const task = cast.tasks[s.do];
    if (!task) throw new Error(`[sim] ${cast.name} has no task "${s.do}"`);
    const out = task(me, view, s, me.mem);
    if (!out.done) return out;
    me.step++; me.mem = {}; me.cuedAt = null;
    if (out.keep) return out;
  }
  return cast.standing(me, view);
}
