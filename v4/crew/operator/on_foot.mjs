// The operator on foot (scene to-the-kitchen, Steve 12-24: "as he walks past the cameraman, he gets
// ahead of the cameraman, and the cameraman kind of follows him through the hall into the kitchen"):
// he lifts the camera off its tripod and, once his subject has gone by him, goes after him along the
// very way he went, keeping a little behind; by hand, the camera shakes with his steps and his hands,
// more as he hurries ("all of a sudden seem a little more shaky and urgent").
//
//   onFoot(me, view, s, mem) -> { frame: { yaw, tilt, fov, position, shake, limits }, done }
//     s, the direction:
//       after     an actor's name: whom he goes after
//       aside     [x, z], if given: where he steps to first, out of his subject's way, as he comes
//       behind    metres he keeps back, along the way his subject went
//       pace      his top speed, m/s
//       height    the camera's height in his hands, metres (it comes down to it off the tripod)
//       aim       a mark (subjects.mjs): the points he keeps the lens on, and fits the lens to
//       fov       the tightest lens he'll take, degrees (default 40); the widest is WIDEST
//       until     done when until(view) holds
//   He writes where he is on me (x, z: where he hears from).

import { DT } from "../../world/clock.mjs";
import { aim as aimFrom } from "../../look/aim.mjs";
import { dist, wrap } from "../../world/ground.mjs";
import { pointsOf } from "./subjects.mjs";
import { crossesWall } from "../../world/places.mjs";
import { aspectOf, HANDHELD } from "../tripod.mjs";

const RAD = Math.PI / 180;
// His walking: how hard he speeds up and slows down (m/s each second), and how strongly he closes
// on his distance (each metre short or over, a metre a second more or less).
const ACCEL = 3, DECEL = 4, CLOSING = 1.5;
// Joining the way his subject went: each metre to walk to it is worth this many along it.
const SHORTCUT = 2;
// Stepping aside, his top speed, m/s.
const STEP_ASIDE = 1.2;
// The camera comes off the tripod and down to his hands in this long, seconds.
const LIFT = 0.6;
// The widest lens he'll take, degrees; the margin round what he keeps (a share of its span).
const WIDEST = 85, MARGIN = 1.2;
// The shake: a step every STEP metres he walks; the sway (once in two steps) and the bob (each step),
// at full urgency, degrees and metres; his hands' tremble, degrees, at three frequencies (Hz) no step
// keeps time with. Urgency is a third standing with it in his hands, all of it walking at WALK m/s.
const STEP = 0.7, SWAY = 0.55, NOD = 0.4, BOB = 0.02, TREMBLE = 0.3, HZ = [1.7, 2.9, 4.6], STILL = 0.35, WALK = 1.5;

export function onFoot(me, view, s, mem) {
  const world = view.world, cam = world.camera, a = world.actors[s.after], here = [a.x, a.z];
  if (!mem.from) Object.assign(mem, { from: [cam.position[0], cam.position[2]], y0: cam.position[1], trail: [here], along: 0, v: 0, odometer: 0, t: 0 });
  // Out of his way first, if told where: a step or two, at a walk.
  if (s.aside && mem.join === undefined) {
    const d = dist(mem.from, s.aside), want = Math.min(STEP_ASIDE, Math.sqrt(2 * DECEL * d));
    mem.v = want > mem.v ? Math.min(want, mem.v + ACCEL * DT) : Math.max(want, mem.v - DECEL * DT);
    const k = d > 1e-9 ? Math.min(1, (mem.v * DT) / d) : 0;
    mem.from = [mem.from[0] + (s.aside[0] - mem.from[0]) * k, mem.from[1] + (s.aside[1] - mem.from[1]) * k];
    mem.odometer += mem.v * DT;
  }
  mem.t += DT;
  const trail = mem.trail;
  if (dist(trail[trail.length - 1], here) > 0.05) trail.push(here);
  // He sets off once his subject has gone by him and is `behind` away, going away: from where he
  // stands to the nearest point of the way his subject went, and on along it.
  const gone = dist(mem.from, here), going = mem.gone !== undefined && gone > mem.gone;
  mem.gone = gone;
  if (mem.join === undefined && going && gone > s.behind) {
    mem.v = 0;
    // (Where he joins it: as far along it as he can, for the least walk to it, not through a wall.)
    let j = 0, best = -Infinity, along = 0;
    trail.forEach((p, i) => {
      if (i > 0) along += dist(trail[i - 1], p);
      const gain = along - SHORTCUT * dist(mem.from, p);
      if (gain > best && !crossesWall(mem.from, p, world.door?.angle ?? 0)) { best = gain; j = i; }
    });
    mem.join = j;
  }
  let at = mem.from;
  if (mem.join !== undefined) {
    const path = [mem.from, ...trail.slice(mem.join), here], lengths = path.slice(1).map((p, i) => dist(path[i], p)), total = lengths.reduce((x, y) => x + y, 0);
    const want = Math.max(0, Math.min(s.pace, a.speed + CLOSING * (total - mem.along - s.behind)));
    mem.v = want > mem.v ? Math.min(want, mem.v + ACCEL * DT) : Math.max(want, mem.v - DECEL * DT);
    mem.along = Math.min(total - 0.6, mem.along + mem.v * DT);
    mem.odometer += mem.v * DT;
    at = pointAt(path, lengths, Math.max(0, mem.along));
  }
  me.x = at[0]; me.z = at[1];
  const lift = Math.min(1, mem.t / LIFT), up = lift * lift * (3 - 2 * lift), y = mem.y0 + (s.height - mem.y0) * up;
  const position = [at[0], y, at[1]];
  // The lens on what he keeps: the middle of its spread, as he sees it, wide enough for all of it.
  const pts = pointsOf(world, s.aim), turns = pts.map((p) => aimFrom(position, p)), base = cam.yaw;
  const yaws = turns.map((q) => base + wrap(q.heading - base)), pitches = turns.map((q) => q.pitch);
  const [y0, y1] = [Math.min(...yaws), Math.max(...yaws)], [p0, p1] = [Math.min(...pitches), Math.max(...pitches)];
  const k = aspectOf(cam), across = (y1 - y0) * MARGIN, upDown = 2 * Math.atan(Math.tan(((p1 - p0) * MARGIN) / 2) / k);
  const fov = Math.min(WIDEST, Math.max(s.fov ?? 40, Math.max(across, upDown) / RAD));
  // The shake: none on the tripod; in his hands, a third of it standing, all of it walking quickly.
  const u = up * (STILL + (1 - STILL) * Math.min(1, mem.v / WALK)), phase = (mem.odometer / STEP) * Math.PI, t = mem.t;
  const tremble = (k0) => HZ.reduce((sum, hz, i) => sum + Math.sin(2 * Math.PI * hz * t + k0 + i * 2.1), 0) / HZ.length;
  const shake = { yaw: u * (SWAY * Math.sin(phase) + TREMBLE * tremble(0)) * RAD, tilt: u * (NOD * Math.sin(2 * phase + 0.5) + TREMBLE * tremble(1.3)) * RAD, y: -u * BOB * Math.abs(Math.sin(phase)) };
  return { frame: { yaw: (y0 + y1) / 2, tilt: (p0 + p1) / 2, fov, position, shake, limits: HANDHELD }, done: s.until ? s.until(view) : false };
}

// The point `along` metres along a path of points (its legs' lengths given).
function pointAt(path, lengths, along) {
  for (let i = 0; i < lengths.length; i++) {
    if (along <= lengths[i] || i === lengths.length - 1) { const k = lengths[i] ? Math.min(1, along / lengths[i]) : 0; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; }
    along -= lengths[i];
  }
  return path[path.length - 1];
}
