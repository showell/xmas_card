// Physical truth's one home: the predicates every check calls, so no two
// checks can disagree. Pure functions of their arguments, in 2.5D: a point is
// [x, z] on the floor with a height above it, [x, z, height].
//
//   solids         fixtures (from the floor up to their heightMetres, to the
//                  ceiling if none) and furniture props standing at a mark (a
//                  square as wide as the prop, up to its heightMetres, to the
//                  ceiling if none: `topOf`); `solidAt`
//                  (a point, or a footprint's circle) and `segmentSolid`
//                  (a straight piece of a path) read one rule: strictly inside
//                  a box, below its top. Touching an edge or standing on top is
//                  free, so a branch above the tree stand is free.
//   standing       an actor at rest stands on the floor or on a surface the plan
//                  gives as data (a fixture's top, or a named surface such as a
//                  branch): `standsOn`. Nothing flies.
//   place          an actor's place state holds a region: its mark's room, and,
//                  where another state of the same machine has a mark in that
//                  room, within PLACE_REGION_METRES of its own mark
//                  (`placeRegion`, `outsidePlace`). An actor at rest is in its
//                  place's region.
//   reach          one table per body means (REACH), from where its mover
//                  stands to a target (`reachGap`); a door or an enclosure is
//                  reached anywhere up to DOOR_HEIGHT_METRES; nobody reaches
//                  through a shut enclosure door (`reachThroughFails`).
//   capacity       hands and mouths in use (`capacityFails`): what an actor
//                  holds plus what it moves at a moment, at most its hands,
//                  and one prop in a mouth.
//   carrying       what an actor carries through an opening: everything it
//                  holds or wears (`propsCarriedBy`).
//   causes         a physics effect starts where and when its cause touched
//                  (`touchFails`), or, for static, within the charged body's
//                  field (`staticFails`).
//   speed          the fastest a fall can go, from the highest mark of the
//                  plan (`fallSpeedLimit`).
//   riding         where a prop riding on another stands: its carrier's
//                  place, `at` in the carrier's frame, on its top (`ridingAt`).
//
// The construction checks (floorplan.mjs, the event modules) call these for
// an earlier, friendlier message; the physics audit (audit.mjs) calls the
// same ones at every sample.

import { distanceToBox, distanceToSegment } from "./geometry.mjs";
import { GRAVITY_METRES_PER_SECOND2, SWAT_ALONG_METRES_PER_SECOND, SWAT_DOWN_METRES_PER_SECOND } from "./laws.mjs";

// Each body means' reach: along the floor, and the band of heights above
// where its mover stands (the cat's paw reaches a little below him too).
export const REACH = Object.freeze({
  hands: Object.freeze({ metres: 1.0, lowMetres: 0, highMetres: 1.9 }),
  foot: Object.freeze({ metres: 0.9, lowMetres: 0, highMetres: 0.5 }),
  paw: Object.freeze({ metres: 0.5, lowMetres: -0.4, highMetres: 0.6 }),
  mouth: Object.freeze({ metres: 0.3, lowMetres: 0, highMetres: 0.45 }),
});
// A door or an enclosure is reached anywhere from the floor to this height.
export const DOOR_HEIGHT_METRES = 2.0;
// His static charge pulls a prop this far from the middle of his body
// (STATIC_BODY_HEIGHT_METRES above where he stands), and no farther.
export const STATIC_FIELD_METRES = 1.5;
export const STATIC_BODY_HEIGHT_METRES = 1.0;
// A physics effect starts within this of where its cause touched.
export const TOUCH_METRES = 0.3;
// An actor's place, where its room holds another place of the same machine:
// within this of its mark.
export const PLACE_REGION_METRES = 0.5;
// Two moments closer than this are one; two heights closer than this are one.
export const SAME_SECONDS = 1e-9;
const SAME_HEIGHT_METRES = 1e-9;

// How high above where its holder stands a held prop is: in a hand, at arm's
// height; in a mouth, at the dog's.
export const HELD_HEIGHT_METRES = Object.freeze({ hands: 0.9, mouth: 0.3 });

// ---- solids ----

// A fixture's solid: { name, box, topMetres }.
export function fixtureSolids(fixturePlaces) {
  return Object.freeze([...fixturePlaces].map(([name, b]) => Object.freeze({ name, box: Object.freeze({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }), topMetres: b.heightMetres ?? Infinity })));
}

// A prop's footprint radius: half its widest width (0 with no widths).
export function radiusOf(world, prop) {
  const wm = world.widthMachineOf.get(prop);
  return wm ? Math.max(...wm.widths.values()) / 2 : 0;
}

// A furniture prop's top above the floor: its heightMetres, or the ceiling
// (Infinity) if it gives none; Infinity for any other prop.
export function topOf(world, prop) {
  return world.widthMachineOf.get(prop)?.heightMetres ?? Infinity;
}

// Where a prop riding on a carrier stands: `at` [x, z, height] from the
// carrier's position [x, z, height], turned to the carrier's facing (x to
// its right, z ahead; facing 0 is north), and lifted onto the carrier's top
// if it has one (a furniture prop's heightMetres). -> [x, z, height].
export function ridingAt(carrierPosition, facingRadians, at, topMetres) {
  const [x, z, h] = at, s = Math.sin(facingRadians), c = Math.cos(facingRadians);
  const lift = Number.isFinite(topMetres) ? topMetres : 0;
  return [carrierPosition[0] + x * c + z * s, carrierPosition[1] - x * s + z * c, (carrierPosition[2] ?? 0) + lift + h];
}

// The solids standing given each machine's state (`stateOf`): the fixtures,
// and each furniture prop standing at a mark, a square as wide as it is in
// that state, up to its top (topOf). A furniture prop held or worn is its carrier's.
export function solidsAt(world, plan, stateOf) {
  const out = [...plan.solids.boxes];
  for (const prop of world.inventory.furniture) {
    const pm = world.propPlaceMachineOf.get(prop);
    if (!pm || pm.places === null) continue;
    const place = pm.places.get(stateOf(pm.name));
    if (typeof place !== "string") continue;
    const [x, z] = plan.marks.get(place), wm = world.widthMachineOf.get(prop);
    const half = (wm.widths.get(stateOf(wm.name)) ?? Math.max(...wm.widths.values())) / 2;
    out.push({ name: prop, box: { x0: x - half, x1: x + half, z0: z - half, z1: z + half }, topMetres: topOf(world, prop) });
  }
  return { boxes: out, inWall: plan.solids.inWall };
}

// Whether a solid holds a point (strictly inside its box, below its top),
// or, with a radius, meets a circle of it on the floor plan.
function holds(solid, [x, z, height = 0], radius) {
  if (!(height < solid.topMetres)) return false;
  const b = solid.box;
  return radius > 0 ? distanceToBox([x, z], b) < radius : x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
}

// The solid holding a point [x, z, height] (or meeting a circle `radius`
// across it), or null: "wall" for a point in a wall, or the fixture's or
// furniture prop's name; `except` names an object whose own solid doesn't
// count. `solids` is { boxes, inWall? }: the plan's `solids`, or solidsAt's.
export function solidAt(solids, point, { radius = 0, except = null } = {}) {
  if (solids.inWall?.(point)) return "wall";
  for (const s of solids.boxes) if (s.name !== except && holds(s, point, radius)) return s.name;
  return null;
}

// The solid a straight piece A-B ([x, z, height]) enters, or null: the same
// rule as solidAt, for every point between: the open piece inside the open
// box, below its top.
export function segmentSolid(solids, A, B, { except = null } = {}) {
  for (const s of solids.boxes) {
    if (s.name === except) continue;
    let lo = 0, hi = 1;
    const axes = [[A[0], B[0], s.box.x0, s.box.x1], [A[1], B[1], s.box.z0, s.box.z1], [A[2] ?? 0, B[2] ?? 0, -Infinity, s.topMetres]];
    let inside = true;
    for (const [a, b, min, max] of axes) {
      const d = b - a;
      if (d === 0) { if (!(a > min && a < max)) { inside = false; break; } continue; }
      const t1 = (min - a) / d, t2 = (max - a) / d;
      lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
    }
    if (inside && lo < hi) return s.name;
  }
  return null;
}

// The solid a path through `points` enters, or null.
export function pathSolid(solids, points, opts) {
  for (let i = 1; i < points.length; i++) {
    const hit = segmentSolid(solids, points[i - 1], points[i], opts);
    if (hit) return hit;
  }
  return null;
}

// Why a footprint (a circle of `radius` round `spot`, on the floor) isn't clear, or null: it stays inside its room, meets no solid, and
// overlaps no prop on the floor (`props`: [{ name, point, radius }]). The
// dog's lying spot: the query that finds it and the audit that checks it.
export function footprintFails(spot, radius, { room, solids, props }) {
  const [x, z] = spot, at = `[${x.toFixed(2)}, ${z.toFixed(2)}]`;
  if (x - radius < room.x0 || x + radius > room.x1 || z - radius < room.z0 || z + radius > room.z1) return `his footprint at ${at} runs out of his room`;
  const solid = solidAt(solids, [x, z, 0], { radius });
  if (solid) return `his footprint at ${at} lies on the ${solid}`;
  for (const p of props) {
    const d = Math.hypot(x - p.point[0], z - p.point[1]);
    if (d < radius + p.radius) return `his footprint at ${at} lies on ${p.name}, ${d.toFixed(2)} m away; he never lies on a prop`;
  }
  return null;
}

// ---- standing: nothing flies ----

// What a point stands on: "the floor" at height 0, a surface's name where
// the point lies on its top (its box, edges included, at its height), or null.
export function standsOn(plan, [x, z, height = 0]) {
  if (Math.abs(height) <= SAME_HEIGHT_METRES) return "the floor";
  for (const s of plan.surfaces) {
    const b = s.box;
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && Math.abs(height - s.heightMetres) <= SAME_HEIGHT_METRES) return s.name;
  }
  return null;
}

// ---- an actor's place ----

// The region an actor's place state holds: { room, mark, point, radius }.
// Its mark's room; and where another state of the machine has a mark in that
// room, only within PLACE_REGION_METRES of its own mark.
export function placeRegion(plan, machine, state) {
  const mark = machine.places.get(state), point = plan.marks.get(mark), room = plan.roomAt(point);
  const shared = [...machine.places].some(([s, m]) => s !== state && plan.roomAt(plan.marks.get(m)) === room);
  return { state, mark, room, point, radius: shared ? PLACE_REGION_METRES : null };
}

// Why a body at `pose` ({ point, heightMetres }) is outside a place region, or null.
export function outsidePlace(plan, region, pose) {
  const room = plan.roomAt(pose.point);
  if (room !== region.room) return `in the ${room ?? "wall"}, not the ${region.room}`;
  if (region.radius === null) return null;
  const p = region.point, d = Math.hypot(pose.point[0] - p[0], pose.point[1] - p[1], (pose.heightMetres ?? 0) - (p[2] ?? 0));
  return d <= region.radius ? null : `${d.toFixed(2)} m from "${region.mark}", beyond ${PLACE_REGION_METRES} m`;
}

// ---- hands and mouths ----

// What an actor holds, given each machine's state (`stateOf(machine)`):
// [{ prop, hands, mouth }] (hands 0 for a prop in the mouth).
export function propsHeldBy(world, stateOf, actor) {
  const held = [];
  for (const pm of world.propPlaceMachineOf.values()) {
    const place = pm.places?.get(stateOf(pm.name));
    if (place && typeof place === "object" && place.heldBy !== undefined && place.heldBy === actor) held.push({ prop: pm.owner, hands: place.hands ?? 0, mouth: place.mouth === true });
  }
  return held;
}
// What an actor wears: [props].
export function propsWornBy(world, stateOf, actor) {
  const worn = [];
  for (const pm of world.propPlaceMachineOf.values()) if (pm.places?.get(stateOf(pm.name))?.wornBy === actor) worn.push(pm.owner);
  return worn;
}
// Everything an actor carries through an opening: what it holds and wears.
export function propsCarriedBy(world, stateOf, actor) {
  return [...propsHeldBy(world, stateOf, actor).map((h) => h.prop), ...propsWornBy(world, stateOf, actor)];
}

// The moves by hands and by mouth at one moment (moves of one moment, each
// { machine, from, to, key, label, event }), per mover:
// actor -> { using: [{ prop, hands, mouth }], keys, label }.
export function usesAt(world, moment) {
  const out = new Map();
  for (const m of moment) {
    const machine = world.machines.get(m.machine);
    if (machine.ownerKind === "actors") continue;
    const { means } = machine.table.get(m.from).get(m.to);
    if (means.kind !== "hands" && means.kind !== "mouth") continue;
    const ask = out.get(m.event.actor) ?? { using: [], keys: [], label: m.label };
    ask.using.push({ prop: machine.owner, hands: means.hands, mouth: means.kind === "mouth" }); ask.keys.push(m.key);
    out.set(m.event.actor, ask);
  }
  return out;
}

// Why an actor's hands or mouth are over capacity, or null: what it holds
// (given `stateOf`), less the props it moves now, plus what those moves use
// (`using`: [{ prop, hands, mouth }], a move by hands N or by mouth).
export function capacityFails(world, stateOf, actor, using = []) {
  const moving = new Set(using.map((u) => u.prop));
  const held = propsHeldBy(world, stateOf, actor).filter((h) => !moving.has(h.prop));
  const have = world.inventory.meansOf(actor).hands;
  const inHands = [...held.filter((h) => !h.mouth), ...using.filter((u) => u.hands > 0)];
  const hands = inHands.reduce((n, h) => n + h.hands, 0);
  if (hands > have) {
    const asked = using.filter((u) => u.hands > 0);
    const what = asked.length === 0 ? "holds" : `moves ${asked.map((u) => `${u.prop} by ${u.hands}`).join(" and ")} while holding`;
    return `${actor} ${what} ${held.filter((h) => !h.mouth).map((h) => `${h.prop} in ${h.hands}`).join(", ") || "nothing"}: ${hands} hands of ${have}; hands are finite`;
  }
  const mouthful = [...held.filter((h) => h.mouth).map((h) => h.prop), ...using.filter((u) => u.mouth).map((u) => u.prop)];
  if (mouthful.length > 1) return `${actor} has ${mouthful.join(" and ")} in its mouth; a mouth holds one prop`;
  return null;
}

// ---- reach ----

// How far a body ({ point, heightMetres }) is outside a means' reach of a
// target place: { along, height, alongMetres }, 0s within it. A door is its
// opening (a segment) or enclosure (a box), from the floor to
// DOOR_HEIGHT_METRES; a prop inside an enclosure is the box.
export function reachGap(plan, body, kind, target) {
  const r = REACH[kind];
  let along, low, high;
  if (target.opening !== undefined) {
    const o = plan.openings.find((x) => x.name === target.opening);
    along = o.x !== undefined ? distanceToSegment(body.point, [o.x, o.a], [o.x, o.b]) : distanceToSegment(body.point, [o.a, o.z], [o.b, o.z]);
    low = 0; high = DOOR_HEIGHT_METRES;
  } else if (target.enclosure !== undefined || target.inside !== undefined) {
    along = distanceToBox(body.point, plan.fixturePlaces.get(target.enclosure ?? target.inside));
    low = 0; high = DOOR_HEIGHT_METRES;
  } else {
    along = Math.hypot(body.point[0] - target.point[0], body.point[1] - target.point[1]);
    low = high = target.heightMetres;
  }
  const from = body.heightMetres + r.lowMetres, to = body.heightMetres + r.highMetres;
  return { along: Math.max(0, along - r.metres), height: Math.max(0, from - high, low - to), alongMetres: along };
}

// Reach through solids: a move that takes a prop out of an enclosure, or puts
// it in, needs the enclosure's door open (given `stateOf`, the world just
// before). Why not, or null.
export function reachThroughFails(plan, from, to, stateOf) {
  const insideOf = (place) => (place !== null && typeof place === "object" ? place.inside ?? null : null);
  const a = insideOf(from), b = insideOf(to);
  if (a === b) return null;
  for (const fixture of [a, b]) {
    if (fixture === null) continue;
    const door = plan.enclosures.get(fixture).door, state = stateOf(door.name);
    if (!door.openStates.has(state)) return `reaches into the ${fixture}, but ${door.name} is "${state}"; nobody reaches through a shut door`;
  }
  return null;
}

// ---- causes ----

const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));

// Why a physics effect at `position`, starting at `seconds`, has no cause,
// or null: some body in its act touched a prop within TOUCH_METRES of it,
// at that very moment. `touches`: [{ seconds, position }].
export function touchFails(touches, position, seconds) {
  const near = touches.filter((x) => dist3(x.position, position) <= TOUCH_METRES);
  if (near.length === 0) return "nothing in its act touched it there";
  if (!near.some((x) => Math.abs(x.seconds - seconds) <= SAME_SECONDS)) return `its act touched it there at ${near.map((x) => `${x.seconds.toFixed(3)} s`).join(", ")}, not at ${seconds.toFixed(3)} s, when it starts`;
  return null;
}

// Why a static pull on a prop at `position` by a body at `body` fails, or null.
export function staticFails(body, position) {
  const d = dist3([...body.point, body.heightMetres + STATIC_BODY_HEIGHT_METRES], position);
  return d > STATIC_FIELD_METRES ? `is ${d.toFixed(2)} m from the charged body, beyond its field (${STATIC_FIELD_METRES} m)` : null;
}

// ---- speed ----

// The fastest anything falls on this plan: a swat's start from the highest
// mark, sqrt(along^2 + (down^2 + 2 g h)).
export function fallSpeedLimit(plan) {
  const h = Math.max(0, ...[...plan.marks.values()].map((m) => m[2] ?? 0));
  const down = Math.sqrt(SWAT_DOWN_METRES_PER_SECOND ** 2 + 2 * GRAVITY_METRES_PER_SECOND2 * h);
  return Math.hypot(SWAT_ALONG_METRES_PER_SECOND, down);
}
