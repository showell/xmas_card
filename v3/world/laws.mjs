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

// A drive (the truck pulling in): a vehicle's own pace, not a gait, eased
// in and out (smoothstep along the path), so it pulls away and parks
// gently; its average speed is DRIVE_METRES_PER_SECOND and its top speed,
// mid-way, half again as fast (`topSpeed`, the audit's limit for its
// driver). Mood never scales it (not in TEMPO_LAWS): the truck keeps its
// pace whatever his. { path: [[x, z], ...] }.
export const DRIVE_METRES_PER_SECOND = 3.5;
function drive(args) {
  const { path: points, ...rest } = args;
  noArgs("drive", rest);
  const p = makePath(points);
  const lengthSeconds = p.lengthMetres / DRIVE_METRES_PER_SECOND;
  return {
    lengthSeconds, marks: {}, path: p, topSpeed: 1.5 * DRIVE_METRES_PER_SECOND,
    at: (u) => { const metres = smooth(clamp01(u)) * p.lengthMetres; const { point, heightMetres, facingRadians } = pointAlong(p, metres); return { point, heightMetres, facingRadians, metres }; },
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
      at: (u) => { const { point, heightMetres, facingRadians } = pointAlong(p, clamp01(u) * p.lengthMetres); return { point, heightMetres, facingRadians, metres: clamp01(u) * p.lengthMetres }; },
    };
  };
}

// A knocked ornament (roles.md, set and props 8: ornaments never break, and
// their physics is the most realistic after the tree's). The cat's swat
// gives it its start: a speed along the floor toward a mark (the middle of
// the room) and a speed downward. Physics carries it forward from there: it
// falls under gravity, bounces off the floor a few times, each bounce
// keeping a share of its speed (the coefficient of restitution), and rolls
// under rolling friction until it stops, wherever that is. Nothing aims it
// at a rest spot.
export const GRAVITY_METRES_PER_SECOND2 = 9.81;
export const ORNAMENT_RESTITUTION = 0.35;
export const ORNAMENT_BOUNCES = 2;
export const ORNAMENT_ROLLING_FRICTION = 0.12;
// The swat's start: along the floor toward its mark, and down.
export const SWAT_ALONG_METRES_PER_SECOND = 1.2;
export const SWAT_DOWN_METRES_PER_SECOND = 1.0;
// { from: [x, z], heightMetres, toward: [x, z] } -> its motion; "#cling" at
// the first floor contact, "#rest" when it stops, and `restPoint`. It falls
// from where it hung: events.mjs gives `from` and `heightMetres` from the
// mark of the state its move leaves (a branch's height is its mark's).
//
// the first floor contact, "#rest" when it stops, and `restPoint`.
function tumble(args) {
  const { from, heightMetres: h, toward, ...rest } = args;
  noArgs("tumble", rest);
  for (const p of [from, toward]) if (!isPoint(p)) throw new Error(`the tumble law's from and toward are [x, z] in metres, got ${JSON.stringify(p)}`);
  if (typeof h !== "number" || !(h > 0)) throw new Error(`the tumble law falls from a height above the floor, got ${JSON.stringify(h)}`);
  const aim = Math.hypot(toward[0] - from[0], toward[1] - from[1]);
  if (aim === 0) throw new Error("the tumble law's toward is a mark away from where it hung");
  const g = GRAVITY_METRES_PER_SECOND2, e = ORNAMENT_RESTITUTION, a = ORNAMENT_ROLLING_FRICTION * g;
  const v = SWAT_ALONG_METRES_PER_SECOND, down = SWAT_DOWN_METRES_PER_SECOND;
  // The first floor contact: h - down t - g t^2 / 2 = 0.
  const clingSeconds = (-down + Math.sqrt(down * down + 2 * g * h)) / g;
  const impact = down + g * clingSeconds;
  const bounces = [];                       // each { start, up }
  let t = clingSeconds;
  for (let i = 1; i <= ORNAMENT_BOUNCES; i++) { const up = impact * e ** i; bounces.push({ start: t, up }); t += (2 * up) / g; }
  const airSeconds = t, rollSeconds = v / a, lengthSeconds = airSeconds + rollSeconds;
  const ux = (toward[0] - from[0]) / aim, uz = (toward[1] - from[1]) / aim;
  const alongAt = (s) => {
    if (s < airSeconds) return v * s;
    const r = Math.min(s - airSeconds, rollSeconds);
    return v * airSeconds + v * r - (a * r * r) / 2;
  };
  const pointAt = (s) => { const d = alongAt(s); return [from[0] + ux * d, from[1] + uz * d]; };
  return {
    lengthSeconds, marks: { "#cling": clingSeconds, "#rest": lengthSeconds }, restPoint: pointAt(lengthSeconds),
    at: (u) => {
      const s = clamp01(u) * lengthSeconds;
      let height = 0;
      if (s < clingSeconds) height = h - down * s - (g * s * s) / 2;
      else for (const b of bounces) if (s >= b.start && s < b.start + (2 * b.up) / g) { const r = s - b.start; height = b.up * r - (g * r * r) / 2; }
      return { point: pointAt(s), heightMetres: height };
    },
  };
}

// A prop flung by a spring or knocked loose under gravity, along a law's path
// (the bag the sproing throws off the tree, onto him or onto the ground): a
// ballistic arc under gravity from where it was to where it lands, its top
// FLING_APEX_METRES above the higher end (to tune when drawn). { from: [x, z,
// height], to: [x, z, height] }, resolved by tumbles.mjs from where the prop
// is and where its move puts it; "#land" when it lands; `topSpeed`, its
// fastest, for the audit.
export const FLING_APEX_METRES = 0.3;
function fling(args) {
  const { from, to, ...rest } = args;
  noArgs("fling", rest);
  for (const p of [from, to]) if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) throw new Error(`the fling law's from and to are [x, z, height] in metres, got ${JSON.stringify(p)}`);
  const g = GRAVITY_METRES_PER_SECOND2, top = Math.max(from[2], to[2]) + FLING_APEX_METRES;
  const upSeconds = Math.sqrt((2 * (top - from[2])) / g), downSeconds = Math.sqrt((2 * (top - to[2])) / g), lengthSeconds = upSeconds + downSeconds;
  const across = Math.hypot(to[0] - from[0], to[1] - from[1]) / lengthSeconds;
  return {
    lengthSeconds, marks: { "#land": lengthSeconds }, topSpeed: Math.hypot(across, g * Math.max(upSeconds, downSeconds)),
    at: (u) => {
      const s = clamp01(u) * lengthSeconds, share = s / lengthSeconds;
      const height = s < upSeconds ? from[2] + g * upSeconds * s - (g * s * s) / 2 : top - (g * (s - upSeconds) ** 2) / 2;
      return { point: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share], heightMetres: height };
    },
  };
}

// The dog shying away from the ornaments during the strike (characters.md,
// the dog 4: he flinches and scoots back a little, then watches, stunned).
// His motion is not closed form: it depends on where the ornaments were, so
// reactions.mjs simulates it once when the story is solved. He stops
// retreating when the last ornament of the group comes to rest (the dog 5),
// so its length is resolved from the tumbles (events.mjs), never written:
// { awayFrom: group }, plus the resolved `untilSeconds`.
function shy(args) {
  const { awayFrom, untilSeconds, ...rest } = args;
  noArgs("shy", rest);
  if (typeof awayFrom !== "string") throw new Error(`the shy law's args are { awayFrom: group }, got ${JSON.stringify(awayFrom)}`);
  if (typeof untilSeconds !== "number" || !(untilSeconds > 0)) throw new Error(`the shy lasts until the last of "${awayFrom}" comes to rest, after it starts, got ${JSON.stringify(untilSeconds)} s`);
  return { lengthSeconds: untilSeconds, marks: {}, at: (u) => ({ share: clamp01(u) }) };
}

// The dog's good deed (characters.md, the dog 5). He walks to the ornament
// the query chose (queries.mjs) and takes it in his mouth ("#take"), then
// walks back to the tree's foot: { path: [where he stands, the ornament,
// the tree's foot] }, resolved, at his walk.
function fetch(args) {
  const { path: points, ...rest } = args;
  noArgs("fetch", rest);
  if (!Array.isArray(points) || points.length !== 3) throw new Error(`the fetch law's path is [where he stands, the ornament, the tree's foot], got ${JSON.stringify(points)}`);
  const law = pathLaw("walk")({ path: points });
  const there = law.path.distances[1] / GAIT_METRES_PER_SECOND.walk;
  return { ...law, marks: { "#take": there } };
}
// He sets it down gently with his mouth: a short lowering of the head, in
// place.
export const SET_DOWN_SECONDS = 0.8;
function setDown(args) {
  noArgs("set down", args);
  return { lengthSeconds: SET_DOWN_SECONDS, marks: {}, at: (u) => ({ share: smooth(clamp01(u)) }) };
}
// He walks to the spot the query chose (queries.mjs) and lies down there,
// resigned: { path: [where he stands, the spot] }, resolved; "#lying" when he
// is down.
export const LIE_DOWN_SECONDS = 1.2;
function lieDown(args) {
  const { path: points, ...rest } = args;
  noArgs("lie down", rest);
  const walk = pathLaw("walk")({ path: points });
  const lengthSeconds = walk.lengthSeconds + LIE_DOWN_SECONDS;
  return {
    lengthSeconds, marks: { "#lying": lengthSeconds }, path: walk.path,
    at: (u) => walk.at(walk.lengthSeconds > 0 ? Math.min(1, (clamp01(u) * lengthSeconds) / walk.lengthSeconds) : 1),
  };
}

export const LAWS = { instant, pause, swing, spring, fall, tumble, fling, shy, walk: pathLaw("walk"), run: pathLaw("run"), carry: pathLaw("carry"), drive, fetch, "set down": setDown, "lie down": lieDown };
// The laws that walk a path on the floor. The first four go through marks
// (`{ to: [marks] }`); fetch and lie down walk where a query sends them.
export const PATH_LAWS = ["walk", "run", "carry", "drive", "fetch", "lie down"];
export const MARK_PATH_LAWS = ["walk", "run", "carry", "drive"];
// The laws that carry a prop along their path: physics, in a consequence.
export const CARRYING_LAWS = ["tumble", "fling"];

// Mood sets the tempo (characters.md, "Mood sets his tempo"): hasty is
// quick, frustrated slow and heavy, resourceful slow and deliberate. Each
// mood's factor multiplies the length of exactly the laws in TEMPO_LAWS (his
// gaits and his swing), read from the mood at the event's start. Nothing
// else is scaled: a consequence keeps physics' own time whatever its law
// (the spring, a fall, a tumble), and the director's named pauses keep theirs.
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
