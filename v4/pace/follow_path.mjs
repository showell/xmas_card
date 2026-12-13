// Following a path of points: where to aim and how fast, this frame. Face
// first: a body turns toward where it goes before it walks off; it slows
// for the last point so it stops on it. `w` is a walker (world/body.mjs),
// `points` [x, z] in metres, `pace` its top speed (m/s), `gait` its limits
// (world/body.mjs); `lead`, how many seconds before a corner it leans into
// the next leg, like a runner. It turns for the next leg within 0.35 m of
// a corner whatever its lead. It is done within 6 cm of the last point,
// at under 0.03 m/s.
//
//   followPath(w, points, mem, pace, gait, lead = 0) -> { speed, heading, done }
//     a `walk` decision; it advances `mem.leg`, the point it is heading for
//   pathLeft(here, points, leg) -> metres left along the path
import { dist, headingTo, wrap } from "../world/ground.mjs";
import { brakingSpeed } from "./braking.mjs";
import { faceFirst } from "./turning.mjs";

export function followPath(w, points, mem, pace, gait, lead = 0) {
  mem.leg = mem.leg ?? 0;
  const here = [w.x, w.z];
  while (mem.leg < points.length - 1 && dist(here, points[mem.leg]) < Math.max(0.35, w.speed * lead)) mem.leg++;
  const target = points[mem.leg], last = mem.leg === points.length - 1;
  const d = dist(here, target);
  if (last && d < 0.06) return { speed: 0, heading: w.heading, done: Math.abs(w.speed) < 0.03 };
  const heading = last && d < 0.15 ? w.heading : headingTo(here, target);
  const facing = faceFirst(Math.abs(wrap(heading - w.heading)));
  const braking = brakingSpeed(gait.decel, Math.max(0, pathLeft(here, points, mem.leg) - 0.03));
  return { speed: Math.min(pace, braking) * facing, heading, done: false };
}

// How far is left to go: from `here` to point `leg`, then on along the rest.
export function pathLeft(here, points, leg) {
  let rest = dist(here, points[leg]);
  for (let i = leg; i < points.length - 1; i++) rest += dist(points[i], points[i + 1]);
  return rest;
}
