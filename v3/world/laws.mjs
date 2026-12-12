// The laws of motion, in closed form (cribbed from v2/engine/laws.js). Every
// law is `law(args) -> { lengthSeconds, marks, at(u) }`: `lengthSeconds` in
// story seconds, `marks` the named moments it publishes (seconds from its
// start, "#bang"), and `at(u)` the motion at u from 0 to 1, a formula of u
// alone, so any moment can be computed on its own.
//
// Every length is a law's: an event never writes seconds. A pause between
// events is named (`plus: "a beat"`), and its length is here, once.

import { isPoint, path as makePath, pointAlong } from "./geometry.mjs";

// A character's beat to switch gears before acting on a sound it heard
// (characters.md, "Between the two rooms": the sound arrives at once, but
// even the hasty robot pauses a beat after the call). One length for every
// character: the docs give no reason for the beats to differ.
export const REACTION_BEAT_SECONDS = 0.5;

// The named pauses an event's `plus` may give, in seconds. "A while" is
// the dog's: the smell takes a while to waft to him.
export const PAUSE_SECONDS = { "a beat": 0.5, "a reaction beat": REACTION_BEAT_SECONDS, "a while": 3 };

// A smell drifts from room to room at one speed, the only constant of its
// waft: the waft time is the distance between the rooms' centres over it.
export const SMELL_DRIFT_METRES_PER_SECOND = 4;
export function waftSeconds(metres) {
  return metres / SMELL_DRIFT_METRES_PER_SECOND;
}

// Base speeds of the path laws, metres per story second.
const GAIT_METRES_PER_SECOND = { walk: 1.1, run: 2.6, carry: 1.0 };
// A door's swing, from its stop to its stop.
const SWING_SECONDS = 0.6;
// The tree springing open: 1 - e^(-k u) cos(w u), settled within 2%.
const SPRING_SECONDS = 0.9, SPRING_K = 6, SPRING_W = 3 * Math.PI;
// A body tipping over about its feet; the impact at IMPACT_SHARE of it.
const FALL_SECONDS = 0.6, IMPACT_SHARE = 0.55;

const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);

function noArgs(name, args) {
  if (Object.keys(args).length > 0) throw new Error(`the ${name} law takes no args, got ${Object.keys(args).join(", ")}`);
}

// No time at all: the move is the act.
function instant(args) {
  noArgs("instant", args);
  return { lengthSeconds: 0, marks: {}, at: () => ({}) };
}

// A named pause in which nothing moves on the floor: { pause: "a beat" }.
function pause(args) {
  const { pause: name, ...rest } = args;
  noArgs("pause", rest);
  if (!(name in PAUSE_SECONDS)) throw new Error(`the pause law names a pause (${Object.keys(PAUSE_SECONDS).join(", ")}), got ${JSON.stringify(name)}`);
  return { lengthSeconds: PAUSE_SECONDS[name], marks: {}, at: (u) => ({ share: clamp01(u) }) };
}

// A door swinging on its hinges, its angle a share of the way open; "#bang"
// as it hits its stop.
function swing(args) {
  noArgs("swing", args);
  return { lengthSeconds: SWING_SECONDS, marks: { "#bang": SWING_SECONDS }, at: (u) => ({ swingShare: smooth(clamp01(u)) }) };
}

function spring(args) {
  noArgs("spring", args);
  return {
    lengthSeconds: SPRING_SECONDS, marks: {},
    at: (u) => { const v = clamp01(u); return { openShare: 1 - Math.exp(-SPRING_K * v) * Math.cos(SPRING_W * v) }; },
  };
}

// The tip angle (0 upright, pi/2 flat) eases in to the impact.
function fall(args) {
  noArgs("fall", args);
  return {
    lengthSeconds: FALL_SECONDS, marks: { "#impact": FALL_SECONDS * IMPACT_SHARE },
    at: (u) => { const v = clamp01(u); return { tipRadians: (Math.PI / 2) * Math.min(v / IMPACT_SHARE, 1) ** 2 }; },
  };
}

// A point moving at the gait's speed along { path: [[x, z], ...] }.
function pathLaw(gait) {
  return (args) => {
    const { path: points, ...rest } = args;
    noArgs(gait, rest);
    const p = makePath(points);
    const lengthSeconds = p.lengthMetres / GAIT_METRES_PER_SECOND[gait];
    return {
      lengthSeconds, marks: {}, path: p,
      at: (u) => { const { point, facingRadians } = pointAlong(p, clamp01(u) * p.lengthMetres); return { point, facingRadians, metres: clamp01(u) * p.lengthMetres }; },
    };
  };
}

// A knocked ornament (roles.md, set and props 8: ornaments never break, and
// their physics is the most realistic after the tree's). It falls from its
// branch under gravity, bounces off the floor a few times, each bounce
// keeping a share of its speed (the coefficient of restitution), and rolls
// to rest under rolling friction exactly at its rest spot. Its speed along
// the floor is solved backward from the rest spot: carried at a constant
// speed v through the fall and the bounces (time T), then slowing at
// a = friction * g, it covers v T + v^2 / 2a, which must be the distance.
export const GRAVITY_METRES_PER_SECOND2 = 9.81;
export const ORNAMENT_RESTITUTION = 0.35;
export const ORNAMENT_BOUNCES = 2;
export const ORNAMENT_ROLLING_FRICTION = 0.05;
// The most speed a paw's knock gives an ornament along the floor.
export const KNOCK_MAX_METRES_PER_SECOND = 1.5;
// The heights of the branches, named once.
export const BRANCH_HEIGHT_METRES = { "high branches": 1.6, "low branches": 0.7 };

// { from: [x, z], heightMetres, to: [x, z] } -> its motion; "#cling" at the
// first floor contact, "#rest" when it stops.
function knock(args) {
  const { from, heightMetres: h, to, ...rest } = args;
  noArgs("knock", rest);
  for (const p of [from, to]) if (!isPoint(p)) throw new Error(`the knock law's from and to are [x, z] in metres, got ${JSON.stringify(p)}`);
  if (typeof h !== "number" || !(h > 0)) throw new Error(`the knock law falls from a height above the floor, got ${JSON.stringify(h)}`);
  const g = GRAVITY_METRES_PER_SECOND2, e = ORNAMENT_RESTITUTION, a = ORNAMENT_ROLLING_FRICTION * g;
  const fallSeconds = Math.sqrt((2 * h) / g), impact = g * fallSeconds;
  const bounces = [];                       // each { start, up }: its start and its upward speed
  let t = fallSeconds;
  for (let i = 1; i <= ORNAMENT_BOUNCES; i++) { const up = impact * e ** i; bounces.push({ start: t, up }); t += (2 * up) / g; }
  const airSeconds = t;
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const speed = a * (-airSeconds + Math.sqrt(airSeconds ** 2 + (2 * distance) / a));
  if (speed > KNOCK_MAX_METRES_PER_SECOND) throw new Error(`the knock law can't reach its rest spot ${distance.toFixed(3)} m away: it needs ${speed.toFixed(3)} m/s along the floor, more than a knock gives (${KNOCK_MAX_METRES_PER_SECOND} m/s)`);
  const rollSeconds = speed / a, lengthSeconds = airSeconds + rollSeconds;
  const ux = distance > 0 ? (to[0] - from[0]) / distance : 0, uz = distance > 0 ? (to[1] - from[1]) / distance : 0;
  return {
    lengthSeconds, marks: { "#cling": fallSeconds, "#rest": lengthSeconds }, speedMetresPerSecond: speed,
    at: (u) => {
      const s = clamp01(u) * lengthSeconds;
      let height = 0;
      if (s < fallSeconds) height = h - (g * s * s) / 2;
      else for (const b of bounces) if (s >= b.start && s < b.start + (2 * b.up) / g) { const r = s - b.start; height = b.up * r - (g * r * r) / 2; }
      const roll = Math.min(Math.max(s - airSeconds, 0), rollSeconds);
      const along = s < airSeconds ? speed * s : speed * airSeconds + speed * roll - (a * roll * roll) / 2;
      return { point: [from[0] + ux * along, from[1] + uz * along], heightMetres: height };
    },
  };
}

export const LAWS = { instant, pause, swing, spring, fall, knock, walk: pathLaw("walk"), run: pathLaw("run"), carry: pathLaw("carry") };
export const PATH_LAWS = ["walk", "run", "carry"];

// Mood sets the tempo (characters.md, "Mood sets his tempo"): hasty is
// quick, frustrated slow and heavy, resourceful slow and deliberate. Each
// mood's factor multiplies the length of the actor's own acting and walking
// laws (TEMPO_LAWS), read from the mood at the event's start. Physics (the
// spring, a fall) and the director's named pauses keep their own time.
export const MOOD_TEMPO_FACTORS = { hasty: 0.75, frustrated: 1.5, resourceful: 1.25 };
export const TEMPO_LAWS = ["walk", "run", "carry", "swing"];

// A built law at a tempo: its length and its marks times `factor`; its
// motion, a formula of u from 0 to 1, is the same.
export function withTempo(law, factor) {
  if (factor === 1) return law;
  const marks = Object.fromEntries(Object.entries(law.marks).map(([k, s]) => [k, s * factor]));
  return { ...law, lengthSeconds: law.lengthSeconds * factor, marks };
}

// The built law for an event's `law` and `args`; throws a plain Error the
// caller wraps with the event and its role.
export function buildLaw(name, args = {}) {
  if (!(name in LAWS)) throw new Error(`unknown law "${name}"; the laws: ${Object.keys(LAWS).join(", ")}`);
  if (args === null || typeof args !== "object" || Array.isArray(args)) throw new Error(`a law's args are an object, got ${JSON.stringify(args)}`);
  return LAWS[name](args);
}
