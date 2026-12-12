// The cat: told to stay on the sill. He does, alert and natural: his head
// follows the action first and his body turns after it, slowly; his eyes
// are wide but for the odd slow blink; his ears flick at a sound; his tail
// tip twitches.

import { SPOTS } from "../world/places.mjs";
import { headingTo, wrap, dist, clamp } from "../world/body.mjs";

export const name = "cat";
// His body turns slowly on the sill; his head leads it.
export const gait = { accel: 2, decel: 3, yawRate: 0.7, yawAccel: 2 };
export const poseRates = { eye: 5, flick: 2.5, twitch: 6, nod: 1.6, look: 3 };

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, y: 0.9, heading, speed: 0, yaw: 0, odometer: 0, pose: { eye: 1, flick: 0.5, twitch: 0, nod: 0, look: 0 } };
}

export const tasks = {};

// What he watches: whatever moves most among the husband (or his truck),
// the dog and the tree; the husband when nothing does.
function subject(world) {
  const r = world.actors.husband, d = world.actors.dog, t = world.truck;
  const options = [
    { at: r.riding ? [t.x, t.z] : [r.x, r.z], y: r.riding ? 1.2 : 1.4, moving: r.riding ? Math.abs(t.speed) : Math.abs(r.speed) + Math.abs(r.yaw) * 0.3 },
    { at: [d.x, d.z], y: 0.4, moving: Math.abs(d.speed) * 1.2 },
  ];
  return options.reduce((a, b) => (b.moving > a.moving + 0.2 ? b : a));
}

export function standing(me, view) {
  const t = view.t, s = subject(view.world), here = [me.x, me.z];
  const bearing = headingTo(here, s.at), off = wrap(bearing - me.heading);
  // The head leads: it tilts to where the subject is (down to the dog, up
  // to the husband) and, when the body lags, the eyes do the rest.
  const elevation = Math.atan2(s.y - (me.y + 0.25), Math.max(1, dist(here, s.at)));
  const nod = clamp(-elevation * 3 + 0.12 * Math.sin(t * 0.9), -0.5, 0.5);
  const look = clamp(off * 1.5, -1, 1);
  // A slow blink now and then; an ear flick at a sound.
  const cycle = t % 5.3, blink = cycle > 4.6 && cycle < 5.0;
  if (view.heard.length) me.heardAt = t;
  const twitch = me.heardAt !== undefined && t - me.heardAt < 0.5 ? 1 : 0;
  return { walk: { speed: 0, heading: bearing }, pose: { eye: blink ? 0.15 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.7), twitch, nod, look } };
}
