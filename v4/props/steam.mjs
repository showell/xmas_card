// Steam from the hot oven: while its door is open, puffs come out of its
// mouth, the more the wider it is open and the hotter the oven still is
// (`heat`, which the steam carries off); and a door yanked open quicker than a
// careful hand draws it (CAREFUL) pulls a gush out with it, big puffs jetting
// up and out of the gap, the faster the narrower it is (scene the-oven: "With a
// narrower opening angle, the steam should come out even more aggressively"). A puff starts small at the top of
// the mouth, rises on its warmth, drifts out into the room, grows and thins
// till it is gone. A free object: the sim steps it (step 1). Its scatter is
// seeded (world/random.mjs): the same every run. Metres and seconds.
//
//   steam: [{ x, y, z, r, age, vx, vy, vz, seed, big? }]   (big: a gush's, that many times the size)
//   LIFE                     how long a puff lasts, seconds
//   CAREFUL                  a careful hand's pace on the door, radians a second: no gush
//   alphaOf(puff) -> 0 .. 1  how thick it still is
//   step(world)              one frame: new puffs from the open mouth, every puff on
//   hull(puff) -> box        for the painter's order
//   paint(ctx, cam, steam)

import { DT } from "../world/clock.mjs";
import { random } from "../world/random.mjs";
import { mouth } from "../furniture/oven.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { box } from "../world/boxes.mjs";

export const LIFE = 1.6;
// Puffs a second from the mouth wide open and at full heat; the heat each puff carries off.
// (A burst as the door opens, dwindling as the oven's heat goes with it: by the time she closes it,
// a wisp.)
const RATE = 40, CARRIES = 0.028;
// A puff's start and end radius, its rise (m/s, slowing), and how fast it drifts out into the room.
const R0 = 0.05, R1 = 0.18, RISE = 0.7, OUT = 0.3, DRAG = 1.2;
// A puff starts this far out in front of the oven's face, clear of it and of the worktops beside it.
const AHEAD = 0.1;

// The gush: puffs for each radian the door swings past a careful hand's pace, each this many times
// as big, jetting this many times as fast as a puff rises and drifts (more, the narrower the gap:
// over the gap's sine, at most NARROWEST times), carrying off this share of a puff's heat. (Her
// careful 0.4 rad a second makes none: scene kitchen.)
export const CAREFUL = 0.6;
const GUSH = 120, BIG = 1.8, JET = 1.6, NARROWEST = 3, GUSH_CARRIES = 0.25;

export const alphaOf = (p) => Math.max(0, 0.55 * (1 - p.age / LIFE));

export function step(world) {
  const o = world.oven;
  if (!o) return;
  const out = [];
  for (const p of world.steam ?? []) {
    const age = Number((p.age + DT).toFixed(6));
    if (age >= LIFE) continue;
    const k = Math.exp(-DRAG * DT);
    out.push({ ...p, age, x: p.x + p.vx * DT, y: p.y + p.vy * DT, z: p.z + p.vz * DT, vx: p.vx * k, vy: p.vy * k + 0.25 * DT, vz: p.vz * k, r: (R0 + (R1 - R0) * Math.sqrt(age / LIFE)) * (p.big ?? 1) });
  }
  // New puffs: as many this frame as the opening and the heat give (a running share, so a slow
  // trickle still comes out whole puffs).
  const open = Math.sin(Math.min(o.door, Math.PI / 2));
  o.puffs = (o.puffs ?? 0) + RATE * DT * open * o.heat;
  const [, , c, d] = mouth(OVEN), f = [Math.sin(OVEN.heading), Math.cos(OVEN.heading)];
  while (o.puffs >= 1 && o.heat > 0) {
    o.puffs -= 1;
    const n = (o.made = (o.made ?? 0) + 1), s = random(7, n), w = random(11, n);
    // Along the mouth's top edge, a little in from its ends, just out in front of it.
    const k = 0.1 + 0.8 * s, at = [d[0] + (c[0] - d[0]) * k + f[0] * AHEAD, d[1] - 0.03, d[2] + (c[2] - d[2]) * k + f[1] * AHEAD];
    out.push({ x: at[0], y: at[1], z: at[2], r: R0, age: 0, vx: f[0] * OUT * open * (0.6 + 0.4 * w), vy: RISE * (0.8 + 0.4 * w), vz: f[1] * OUT * open * (0.6 + 0.4 * w), seed: n });
    o.heat = Math.max(0, o.heat - CARRIES);
  }
  // The gush, as the door swings open past a careful pace.
  const swing = o.door - (o.was ?? o.door);
  o.was = o.door;
  o.gush = (o.gush ?? 0) + GUSH * Math.max(0, swing - CAREFUL * DT) * o.heat;
  while (o.gush >= 1 && o.heat > 0) {
    o.gush -= 1;
    const n = (o.made = (o.made ?? 0) + 1), s = random(7, n), w = random(11, n);
    const k = 0.1 + 0.8 * s, at = [d[0] + (c[0] - d[0]) * k + f[0] * AHEAD, d[1] - 0.03 - 0.1 * w, d[2] + (c[2] - d[2]) * k + f[1] * AHEAD];
    const jet = JET * Math.min(NARROWEST, 1 / Math.max(open, 1 / NARROWEST));
    out.push({ x: at[0], y: at[1], z: at[2], r: R0 * BIG, big: BIG, age: 0, vx: f[0] * OUT * jet * (0.6 + 0.4 * w), vy: RISE * jet * (0.7 + 0.3 * s), vz: f[1] * OUT * jet * (0.6 + 0.4 * w), seed: n });
    o.heat = Math.max(0, o.heat - CARRIES * GUSH_CARRIES);
  }
  world.steam = out;
}

export const hull = (p) => box([p.x, p.y, p.z], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [p.r, p.r, p.r]);

// The puffs, far to near, each a soft white disc as thick as it still is.
export function paint(ctx, cam, steam) {
  const shown = steam.map((p) => ({ p, d: cam.depth([p.x, p.y, p.z]) })).sort((a, b) => b.d - a.d);
  for (const { p } of shown) {
    const q = cam.project([p.x, p.y, p.z]);
    if (!q) continue;
    const r = (cam.F * p.r) / cam.view([p.x, p.y, p.z])[2];
    ctx.fillStyle = `rgba(255,255,255,${alphaOf(p).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill();
  }
}
