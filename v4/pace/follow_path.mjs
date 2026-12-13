// Following a path of points: where to aim and how fast, this frame. Face
// first: a body turns toward where it goes before it walks off; it slows
// for the last point so it stops on it. `pace` is its top speed, `gait`
// its limits (world/body.mjs). Returns { speed, heading, done } and
// advances `mem.leg`.
import { dist, headingTo, wrap } from "../world/ground.mjs";
import { brakingSpeed } from "./braking.mjs";

export function followPath(w, points, mem, pace, gait) {
  mem.leg = mem.leg ?? 0;
  const here = [w.x, w.z];
  while (mem.leg < points.length - 1 && dist(here, points[mem.leg]) < 0.35) mem.leg++;
  const target = points[mem.leg], last = mem.leg === points.length - 1;
  const d = dist(here, target);
  if (last && d < 0.06) return { speed: 0, heading: w.heading, done: Math.abs(w.speed) < 0.03 };
  const heading = last && d < 0.15 ? w.heading : headingTo(here, target);
  const err = Math.abs(wrap(heading - w.heading));
  const facing = err > 1.0 ? 0 : Math.cos(err) ** 2;
  const braking = brakingSpeed(gait.decel, Math.max(0, pathLeft(here, points, mem.leg) - 0.03));
  return { speed: Math.min(pace, braking) * facing, heading, done: false };
}

// How far is left to go: from `here` to point `leg`, then on along the rest.
export function pathLeft(here, points, leg) {
  let rest = dist(here, points[leg]);
  for (let i = leg; i < points.length - 1; i++) rest += dist(points[i], points[i + 1]);
  return rest;
}
