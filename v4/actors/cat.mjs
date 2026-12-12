// The cat: told to stay on the sill. He does, alert and natural. He lies
// there, facing along the sill; his alertness (standing orders): he watches
// one subject with his head and eyes (his body stays as it lies); his eyes
// are wide but for the odd slow blink; his ears flick at a sound; his tail
// tip twitches.
//
// What he watches changes only when he notices something: the call sheet
// cues it ("the dog is out the door"), and "notices" brings him up onto his
// feet, his back a little arched, his head turning down to it, his ears
// flicking. He starts out watching the husband (his truck, while he drives).
//
// He can jump down off the sill into the room, as a cat does: once he is up
// and has had his look, he gathers and springs, twisting in toward the room
// as he pushes off and in the air (a cat turns in the air; he never spins
// round on the sill). He falls behind the wall below the window, lands, and
// on the floor he idles.

import { SPOTS } from "../world/places.mjs";
import { headingTo, wrap, dist, clamp, leap } from "../world/body.mjs";

export const name = "cat";
// On the sill his body stays as it lies; his head does the watching.
export const gait = { accel: 2, decel: 3, yawRate: 0.7, yawAccel: 2 };
// Leaping, he twists his body round: from the push, and on in the air.
const TWIST = { accel: 2, decel: 3, yawRate: 3, yawAccel: 15 };
// His head turns quickly (nod: radians, chin down). `rise`: 0 lying, 1 up
// and arched. `leap`: the leap's phase (0 gathering .. 0.4 the push .. 1
// landed; the art's keyed leap), quick.
export const poseRates = { eye: 5, flick: 2.5, twitch: 6, nod: 4, look: 4, rise: 5, leap: 3 };
// How long he looks at what he noticed before he jumps down (seconds): a
// glance, he's quick; how hard he springs up as he leaves the sill (m/s);
// the leap's phases.
const LOOK = 0.35, SPRING = 1.2, PUSH = 0.4, AIR = 0.85, LANDED = 1;

export function start(spot, heading) {
  const [x, z] = SPOTS[spot];
  return { x, z, y: 0.9, heading, speed: 0, yaw: 0, odometer: 0, watching: "husband", alert: false, pose: { eye: 1, flick: 0.5, twitch: 0, nod: 0, look: 0, rise: 0, leap: 0 } };
}

export const tasks = {
  // He notices `subject`: he gets up, his back a little arched, his head
  // turns to it, his ears flick.
  "notices"(me, view, s) {
    me.watching = s.subject; me.noticedAt = view.t; me.alert = true;
    return { ...standing(me, view), done: true, keep: true };
  },
  // He jumps down to `to`, a spot on the floor: when he is up and has
  // looked a moment, he gathers, and at the push springs off toward it,
  // twisting to face it. Done when he lands.
  "jumps down"(me, view, s, mem) {
    if (me.y === 0 && !me.flight) return { ...idle(me), done: true, keep: true };
    const to = SPOTS[s.to], here = [me.x, me.z];
    mem.heading = mem.heading ?? headingTo(here, to);
    const inward = { walk: { speed: 0, heading: mem.heading }, gait: TWIST };
    if (me.flight) return { ...idle(me), ...inward };
    const look = standing(me, view);
    if (!mem.gathering && (me.pose.rise < 0.98 || view.t - me.noticedAt < LOOK)) return look;
    // He gathers (his head and body turning in toward the room), and at the push, he's off.
    mem.gathering = true;
    const pose = { ...look.pose, nod: 0, look: 0, leap: PUSH };
    if (me.pose.leap < PUSH - 1e-9) return { ...inward, pose };
    return { ...inward, pose: { ...pose, leap: AIR }, leap: leap(here, me.y, to, SPRING) };
  },
};

// Idle: in the air, stretched out for the landing; on the floor, out of
// sight, landed and still.
function idle(me) {
  return { walk: { speed: 0, heading: me.heading }, pose: { eye: 1, flick: 0.5, twitch: 0, nod: 0, look: 0, leap: me.flight ? AIR : LANDED } };
}

// Where his subject is, and how high to look: the husband (or his truck,
// while he rides), or the dog.
function subject(world, who) {
  const a = world.actors[who], t = world.truck;
  if (who === "husband" && a.riding) return { at: [t.x, t.z], y: 1.2 };
  return { at: [a.x, a.z], y: who === "dog" ? 0.4 : 1.4 };
}

export function standing(me, view) {
  if (me.y === 0 || me.flight) return idle(me);
  const t = view.t, s = subject(view.world, me.watching), here = [me.x, me.z];
  const bearing = headingTo(here, s.at), off = wrap(bearing - me.heading);
  // The head points where the subject is, down at the dog just below the
  // window or level at the husband across the lawn (the drawing is side on,
  // so pointing is turning the head down or up), and the eyes do the rest.
  const elevation = Math.atan2(s.y - (me.y + 0.25), Math.max(0.5, dist(here, s.at)));
  const nod = clamp(-elevation * 2.5 + 0.08 * Math.sin(t * 0.9), -0.4, 1.0);
  const look = clamp(off * 1.5, -1, 1);
  // A slow blink now and then; an ear flick at a sound or when he notices something.
  const cycle = t % 5.3, blink = cycle > 4.6 && cycle < 5.0;
  // A sound that starts (not one going on, like an engine) flicks his ears.
  if (view.heard.some((n) => !(me.lastHeard ?? []).includes(n))) me.heardAt = t;
  me.lastHeard = view.heard;
  const since = Math.min(t - (me.heardAt ?? -9), t - (me.noticedAt ?? -9));
  const twitch = since < 0.5 ? 1 : 0;
  return { walk: { speed: 0, heading: me.heading }, pose: { eye: blink ? 0.15 : 1, flick: 0.5 + 0.5 * Math.sin(t * 1.7), twitch, nod, look, rise: me.alert ? 1 : 0, leap: 0 } };
}
