// The oven at work, in the world: the kitchen's oven (house/kitchen.mjs),
// its door's state and its timer. The timer was set before the scene, and
// counts down; at zero it buzzes ("the oven timer buzzes", an event as it
// starts, and a sound each frame) till a hand presses its button
// (`silenced`). Its door is wherever a hand puts it (world/
// effects.mjs oven): an oven door, sprung on its hinge, stays where it is
// left. Seconds and radians.
//
//   OVEN                     the oven's piece (furniture/oven.mjs takes it)
//   oven: { door (radians open), timer (seconds left), buzzing, buzzedFor (seconds), silenced, heat }
//     heat: how much steam the hot oven still holds, 1 shut since long ago .. 0 (props/steam.mjs)
//   shut(timer) -> oven      shut and hot, the timer reading `timer`
//   step(world)              one frame of its timer: "the oven timer buzzes", heard near it

import { DT } from "../world/clock.mjs";
import { PLAN } from "../world/plan.mjs";
import { displayAt } from "../furniture/oven.mjs";

export const OVEN = PLAN.fixtures.find((p) => p.kind === "oven");
export const shut = (timer) => ({ door: 0, timer, buzzing: false, buzzedFor: 0, silenced: false, heat: 1 });

export function step(world) {
  const o = world.oven;
  if (!o) return;
  o.timer = Math.max(0, Number((o.timer - DT).toFixed(6)));
  o.buzzing = o.timer === 0 && !o.silenced;
  if (!o.buzzing) return;
  if (o.buzzedFor === 0) world.events.push({ name: "the oven timer buzzes" });
  o.buzzedFor = Number((o.buzzedFor + DT).toFixed(6));
  const d = displayAt(OVEN);
  world.sounds.push({ name: "the oven timer buzzes", at: [d[0], d[2]], loud: false });
}
