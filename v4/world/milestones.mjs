// Moving through milestones (any actor): each milestone is a pose of a few
// pivots, and between milestones every pivot goes straight from where it
// was to where it is going, easing in and out (EASE). A milestone's target
// is made when it begins, from the world as it is then (`make`), so it can
// aim at where things really are; its length is what his slowest pivot
// needs at his limits (`secs`).
//
//   milestone: { name, make(world, me) -> target, then?(world, me) -> decision extras }
//   play(mem, milestones, world, me, now, from(me, world) -> pivots, secs(from, to) -> seconds)
//     -> { at: { pivots, between }, done, last }   `pivots` this frame; `last` a
//     milestone's final frame (apply its `then`); `done` all of them are
//   lerp(a, b, u)   numbers or lists of numbers, straight from a to b
//   EASE(u)          0 to 1, slow at both ends (smoothstep)

import { smoothstep } from "./numbers.mjs";

export const EASE = smoothstep;

export function lerp(a, b, u) {
  if (typeof a === "number") return a + (b - a) * u;
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], u));
  const out = {};
  for (const k of Object.keys(b)) out[k] = a?.[k] === undefined || b[k] === null || a[k] === null ? b[k] : lerp(a[k], b[k], u);
  return out;
}

export function play(mem, milestones, world, me, now, from, secs) {
  mem.i = mem.i ?? 0;
  if (mem.i >= milestones.length) return { done: true };
  const m = milestones[mem.i];
  if (!mem.start) {
    mem.start = now; mem.from = from(me, world); mem.to = m.make(world, me);
    mem.secs = Math.max(1e-6, secs(mem.from, mem.to));
  }
  const raw = Math.min(1, (now - mem.start) / mem.secs), pivots = lerp(mem.from, mem.to, EASE(raw)), last = raw >= 1;
  const out = { at: pivots, last, milestone: m, done: false };
  if (last) { mem.i++; mem.start = null; }
  return out;
}
