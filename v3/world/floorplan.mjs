// The floor plan: one 2D plan for everything (roles.md, set and props 1;
// cribbed from v2/engine/floorplan.js). Points are [x, z] in metres.
//
//   buildFloorPlan(world, {
//     rooms:    { "hall": { x0, x1, z0, z1 }, ... },   each room a fixture
//     openings: [{ name, x | z, a, b, door? }],        on a side two rooms share
//     fixtures: { "armchair": { room, x0, x1, z0, z1, door?, heightMetres? }, ... }   every other fixture's place
//     marks:    { "doorstep": [x, z], "high on the tree": [x, z, height], ... },   named points, each inside one room
//     surfaces: { "the branches": { room, x0, x1, z0, z1, heightMetres } },   places to stand above the floor that are no fixture's top
//     soundReaches: { "kitchen": ["hall", "living room"] },   the rooms a sound from a room reaches
//     smellReaches: { "kitchen": ["hall", "living room"] },   the same for a smell
//     outOfSight:   [["kitchen", "living room"]] })          pairs of rooms that can't see each other
//
// An opening with a `door` names the door's machine, a prop's machine that
// declares its `openStates` (G7); a path crosses that opening only while
// the door is in one of them. An opening with no door is always open.
//
// An enclosure is a fixture with a `door` (the oven): a door machine with
// `openStates` that shuts it. A prop placed `{ inside: fixture }` is in it,
// and is reached (taken out or put in) only while that door is open
// (events.mjs): nobody reaches through a solid. Every door hangs in exactly
// one opening or enclosure.
// Walls are the rooms' sides less the openings; no path crosses a wall.
//
// A place machine (`places: { state: mark }`, an actor's) gives every place
// state a mark, and so a room: the mark's room. A prop's place machine
// gives a mark, `{ heldBy: actor, hands }` or `{ heldBy: actor, mouth: true }`
// (the holder's place, so the holder has a place machine), `{ on: prop }`
// (its carrier's place), `{ inside:
// fixture }` (an enclosure) or `{ resting: true }` (where its tumble
// stopped). Every prop has a place: a place machine, or the opening or
// enclosure its door hangs in. Every actor has a place machine, so every
// character stands somewhere and the sight rule always applies.
//
// Heights (a 2.5D world: architecture.md). A mark may give its height above
// the floor (a branch, the cat's perch in the tree); [x, z] is on the floor.
// A fixture is a solid box from the floor up to its `heightMetres` (to the
// ceiling if it gives none); a mark may stand on top of it (the turkey on the
// counter), never inside it. Solidity is physics.mjs's (`solids`, the
// fixtures' boxes and the walls, read by `solidAt` and `segmentSolid` there).
//
// Nothing flies: an actor stands on the floor or on a surface: a fixture's
// top (with its heightMetres), or a named `surface` (a branch of the tree, as
// data). Every mark an actor's place names is one it can stand on
// (physics.mjs `standsOn`).
//
// Sound and smell (G13). A sound or smell reaches its own room and the
// rooms listed for it; nothing else carries it. Between two rooms out of
// sight, a character sees nothing: only sound and smell cross.

import { fail, refuseUnknownFields } from "./errors.mjs";
import { frozenMap } from "./frozen.mjs";
import { isPoint, lineCrossings } from "./geometry.mjs";
import { fixtureSolids, solidAt, standsOn } from "./physics.mjs";

const ROLE = "set and props";
const PLAN_FIELDS = ["rooms", "openings", "fixtures", "marks", "surfaces", "soundReaches", "smellReaches", "outOfSight"];
const BOX = ["x0", "x1", "z0", "z1"];

function checkBox(where, box, extra = []) {
  if (box === null || typeof box !== "object") fail(ROLE, `${where}: a box is { x0, x1, z0, z1 } in metres`);
  refuseUnknownFields(ROLE, where, box, [...BOX, ...extra]);
  for (const k of BOX) if (typeof box[k] !== "number" || !Number.isFinite(box[k])) fail(ROLE, `${where}: ${k} is metres, got ${JSON.stringify(box[k])}`);
  if (!(box.x0 < box.x1 && box.z0 < box.z1)) fail(ROLE, `${where}: x0 < x1 and z0 < z1, got ${JSON.stringify(box)}`);
}

// Whether the inside of two boxes overlaps (touching edges don't).
const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

// The sides of a room: { x | z, a, b }.
function sidesOf(box) {
  return [{ z: box.z0, a: box.x0, b: box.x1 }, { z: box.z1, a: box.x0, b: box.x1 }, { x: box.x0, a: box.z0, b: box.z1 }, { x: box.x1, a: box.z0, b: box.z1 }];
}
const sameLine = (s, o) => (s.x !== undefined ? o.x === s.x : o.z !== undefined && o.z === s.z);

export function buildFloorPlan(world, spec) {
  const { inventory } = world;
  refuseUnknownFields(ROLE, "floor plan", spec, PLAN_FIELDS);

  const rooms = new Map();
  for (const [name, box] of Object.entries(spec.rooms ?? {})) {
    if (inventory.kindOf(name) !== "fixtures") fail(ROLE, `floor plan: room "${name}" isn't a fixture in the inventory`);
    checkBox(`room "${name}"`, box);
    for (const [other, b] of rooms) if (overlaps(box, b)) fail(ROLE, `floor plan: rooms "${other}" and "${name}" overlap`);
    rooms.set(name, Object.freeze({ ...box }));
  }
  if (rooms.size === 0) fail(ROLE, "floor plan: at least one room");

  const fixturePlaces = new Map();
  for (const [name, place] of Object.entries(spec.fixtures ?? {})) {
    if (inventory.kindOf(name) !== "fixtures") fail(ROLE, `floor plan: "${name}" has a fixture's place but isn't a fixture; a prop's place is its machine's`);
    if (rooms.has(name)) fail(ROLE, `floor plan: "${name}" is a room and has a fixture's place too`);
    checkBox(`fixture "${name}"`, place, ["room", "door", "heightMetres"]);
    if ("heightMetres" in place && !(typeof place.heightMetres === "number" && place.heightMetres > 0)) fail(ROLE, `fixture "${name}": its heightMetres is its top above the floor, more than 0, got ${JSON.stringify(place.heightMetres)}`);
    const room = rooms.get(place.room);
    if (!room) fail(ROLE, `fixture "${name}": its room "${place.room}" isn't a room of the plan`);
    if (!(place.x0 >= room.x0 && place.x1 <= room.x1 && place.z0 >= room.z0 && place.z1 <= room.z1)) fail(ROLE, `fixture "${name}" isn't inside its room "${place.room}"`);
    fixturePlaces.set(name, Object.freeze({ ...place }));
  }
  for (const f of inventory.fixtures) if (!rooms.has(f) && !fixturePlaces.has(f)) fail(ROLE, `fixture "${f}" has no place on the floor plan`);

  // Openings: on a side two rooms share, within both sides' spans.
  const doorMachines = [...world.machines.values()].filter((m) => m.openStates !== null);
  const openings = [];
  for (const [i, o] of (spec.openings ?? []).entries()) {
    const where = `opening ${typeof o?.name === "string" ? `"${o.name}"` : i + 1}`;
    refuseUnknownFields(ROLE, where, o, ["name", "x", "z", "a", "b", "door"]);
    if (typeof o.name !== "string" || !o.name.trim()) fail(ROLE, `${where}: its name is non-empty text`);
    if (openings.some((p) => p.name === o.name)) fail(ROLE, `${where} is named twice`);
    if ((o.x === undefined) === (o.z === undefined)) fail(ROLE, `${where}: lies on exactly one line, x or z`);
    if (!(o.a < o.b)) fail(ROLE, `${where}: spans a < b, got ${o.a} and ${o.b}`);
    const joins = [...rooms].filter(([, box]) => sidesOf(box).some((s) => sameLine(s, o) && o.a >= s.a && o.b <= s.b)).map(([n]) => n);
    if (joins.length !== 2) fail(ROLE, `${where}: lies on a side of ${joins.length === 0 ? "no room" : `only ${joins.join(", ")}`}; an opening joins two rooms`);
    let door = null;
    if (o.door !== undefined) {
      door = world.machines.get(o.door);
      if (!door || door.openStates === null) fail(ROLE, `${where}: its door "${o.door}" isn't a machine with openStates`);
      if (openings.some((p) => p.door === door)) fail(ROLE, `${where}: its door "${o.door}" hangs in another opening too`);
    }
    openings.push(Object.freeze({ name: o.name, x: o.x, z: o.z, a: o.a, b: o.b, rooms: joins, door }));
  }
  // Enclosures: fixtures with a door.
  const enclosures = new Map();
  for (const [name, place] of fixturePlaces) {
    if (place.door === undefined) continue;
    const door = world.machines.get(place.door);
    if (!door || door.openStates === null) fail(ROLE, `fixture "${name}": its door ${JSON.stringify(place.door)} isn't a machine with openStates`);
    if (openings.some((o) => o.door === door) || [...enclosures.values()].some((e) => e.door === door)) fail(ROLE, `fixture "${name}": its door "${place.door}" hangs in another opening or enclosure too`);
    enclosures.set(name, Object.freeze({ fixture: name, room: place.room, door, point: [(place.x0 + place.x1) / 2, (place.z0 + place.z1) / 2] }));
  }
  for (const m of doorMachines) if (!openings.some((o) => o.door === m) && ![...enclosures.values()].some((e) => e.door === m)) fail(ROLE, `machine ${m.name} declares openStates but hangs in no opening or enclosure`);

  // Walls: every room side, less its openings.
  const walls = [];
  for (const [room, box] of rooms) for (const side of sidesOf(box)) {
    const holes = openings.filter((o) => sameLine(side, o) && o.a < side.b && o.b > side.a).sort((p, q) => p.a - q.a);
    let a = side.a;
    for (const h of holes) { if (h.a > a) walls.push({ ...side, a, b: h.a, room }); a = Math.max(a, h.b); }
    if (a < side.b) walls.push({ ...side, a, b: side.b, room });
  }

  const boxes = fixtureSolids(fixturePlaces);
  // The room strictly holding a point, or null (on a side or outside).
  const roomAt = (p) => {
    for (const [name, box] of rooms) if (p[0] > box.x0 && p[0] < box.x1 && p[1] > box.z0 && p[1] < box.z1) return name;
    return null;
  };

  const marks = new Map();
  for (const [name, point] of Object.entries(spec.marks ?? {})) {
    if (inventory.kindOf(name) !== undefined) fail(ROLE, `mark "${name}" has the name of an object in the inventory; one name, one meaning`);
    if (!isPoint(point)) fail(ROLE, `mark "${name}" is [x, z] in metres, got ${JSON.stringify(point)}`);
    if (roomAt(point) === null) fail(ROLE, `mark "${name}" at ${JSON.stringify(point)} isn't inside a room`);
    if (point.length === 3 && !(point[2] >= 0)) fail(ROLE, `mark "${name}" is at a height of 0 or more, got ${point[2]}`);
    const solid = solidAt({ boxes }, point);
    if (solid) fail(ROLE, `mark "${name}" stands inside fixture "${solid}"`);
    marks.set(name, Object.freeze([...point]));
  }

  // The surfaces to stand on: every fixture's top that has a height, and the
  // named surfaces (a branch).
  const surfaces = [];
  for (const [name, place] of fixturePlaces) if (place.heightMetres !== undefined) surfaces.push(Object.freeze({ name: `the ${name}'s top`, box: Object.freeze({ x0: place.x0, x1: place.x1, z0: place.z0, z1: place.z1 }), heightMetres: place.heightMetres }));
  const surfaceSpec = spec.surfaces ?? {};
  if (surfaceSpec === null || typeof surfaceSpec !== "object" || Array.isArray(surfaceSpec)) fail(ROLE, "floor plan: surfaces is an object from name to { room, x0, x1, z0, z1, heightMetres }");
  for (const [name, s] of Object.entries(surfaceSpec)) {
    if (inventory.kindOf(name) !== undefined || marks.has(name)) fail(ROLE, `surface "${name}" has the name of an object or a mark; one name, one meaning`);
    checkBox(`surface "${name}"`, s, ["room", "heightMetres"]);
    if (!(typeof s.heightMetres === "number" && s.heightMetres > 0)) fail(ROLE, `surface "${name}": its heightMetres is its height above the floor, more than 0, got ${JSON.stringify(s.heightMetres)}`);
    const room = rooms.get(s.room);
    if (!room) fail(ROLE, `surface "${name}": its room "${s.room}" isn't a room of the plan`);
    if (!(s.x0 >= room.x0 && s.x1 <= room.x1 && s.z0 >= room.z0 && s.z1 <= room.z1)) fail(ROLE, `surface "${name}" isn't inside its room "${s.room}"`);
    surfaces.push(Object.freeze({ name, box: Object.freeze({ x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 }), heightMetres: s.heightMetres }));
  }
  Object.freeze(surfaces);

  // Nothing flies: every mark an actor's place names is one it stands on.
  for (const actor of inventory.actors) {
    const pm = world.placeMachineOf.get(actor);
    for (const [state, mark] of pm?.places ?? []) {
      const point = marks.get(mark);
      if (point && standsOn({ surfaces }, point) === null) fail(ROLE, `mark "${mark}" (${pm.name}: ${state}) is ${point[2]} m up, on no surface; nothing flies: an actor stands on the floor, a fixture's top or a surface the plan gives`);
    }
  }

  // Every place machine's marks are marks of the plan; a holder has a place.
  for (const m of world.machines.values()) if (m.places !== null) {
    for (const [state, place] of m.places) {
      if (typeof place === "string") {
        if (!marks.has(place)) fail(m.role, `machine ${m.name}: place "${state}" names mark "${place}", which isn't a mark of the floor plan`);
      } else if (place.inside !== undefined) {
        if (!enclosures.has(place.inside)) fail(m.role, `machine ${m.name}: place "${state}" is inside "${place.inside}", which has no door on the floor plan; an enclosure is a fixture with a door`);
      } else if (place.on !== undefined) {
        // Riding: where its carrier is (machines.mjs checked the carrier has a place).
      } else if (place.wornBy !== undefined) {
        if (!world.placeMachineOf.has(place.wornBy)) fail(m.role, `machine ${m.name}: place "${state}" is worn by ${place.wornBy}, who has no place machine, so the prop would have no place`);
      } else if (!place.resting && !world.placeMachineOf.has(place.heldBy)) {
        fail(m.role, `machine ${m.name}: place "${state}" is held by ${place.heldBy}, who has no place machine, so the prop would have no place`);
      }
    }
  }
  for (const actor of inventory.actors) if (!world.placeMachineOf.has(actor)) fail("actors", `actor "${actor}" has no place machine; on a floor plan every character stands somewhere, so the sight rule applies to all`);
  for (const prop of inventory.props) if (!world.propPlaceMachineOf.has(prop)) fail(ROLE, `prop "${prop}" has no place on the floor plan: give its machine places (a mark or { heldBy } per state), or openStates for a door`);
  // A furniture prop is solid where it stands (physics.mjs solidsAt): a square as wide as it is.
  for (const prop of inventory.furniture) if (inventory.kindOf(prop) === "props" && !world.widthMachineOf.has(prop)) fail(ROLE, `furniture "${prop}" is solid where it stands, so it has a width: give one of its machines widths`);

  // How far a sound and a smell carry, and which rooms can't see each other.
  const reachOf = (field) => {
    const reach = new Map([...rooms.keys()].map((r) => [r, new Set([r])]));
    const spec_ = spec[field] ?? {};
    if (spec_ === null || typeof spec_ !== "object" || Array.isArray(spec_)) fail(ROLE, `floor plan: ${field} is an object from room to the rooms it reaches`);
    for (const [from, tos] of Object.entries(spec_)) {
      if (!rooms.has(from)) fail(ROLE, `floor plan: ${field} names "${from}", which isn't a room`);
      if (!Array.isArray(tos)) fail(ROLE, `floor plan: ${field} "${from}" is a list of rooms`);
      for (const to of tos) {
        if (!rooms.has(to)) fail(ROLE, `floor plan: ${field} "${from}" names "${to}", which isn't a room`);
        if (to === from) fail(ROLE, `floor plan: ${field} "${from}" names its own room; a room always reaches itself`);
        reach.get(from).add(to);
      }
    }
    return reach;
  };
  const soundReach = reachOf("soundReaches"), smellReach = reachOf("smellReaches");
  const outOfSight = new Set();
  if (spec.outOfSight !== undefined && !Array.isArray(spec.outOfSight)) fail(ROLE, "floor plan: outOfSight is a list of pairs of rooms");
  for (const pair of spec.outOfSight ?? []) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] || !pair.every((r) => rooms.has(r))) fail(ROLE, `floor plan: outOfSight holds ${JSON.stringify(pair)}; each entry is two different rooms`);
    outOfSight.add(`${pair[0]}|${pair[1]}`).add(`${pair[1]}|${pair[0]}`);
  }
  const centreOf = (room) => { const b = rooms.get(room); return [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; };

  // Each opening a path crosses, with the distance along it, in order.
  const openingCrossings = (path) => openings.flatMap((o) => lineCrossings(path, o).map((metres) => ({ opening: o, metres }))).sort((p, q) => p.metres - q.metres);
  // The walls a path crosses or touches.
  const wallsCrossed = (path) => walls.filter((w) => lineCrossings(path, w).length > 0 || runsAlong(path, w));
  // Whether a floor point is in a wall: in no room, and on no opening's span.
  const inWall = (p) => roomAt(p) === null && !openings.some((o) => (o.x !== undefined ? p[0] === o.x && p[1] >= o.a && p[1] <= o.b : p[1] === o.z && p[0] >= o.a && p[0] <= o.b));
  // The plan's solids for physics.mjs: the fixtures' boxes and the walls.
  const solids = Object.freeze({ boxes, inWall });

  return Object.freeze({ rooms: frozenMap(rooms), openings: Object.freeze(openings), enclosures: frozenMap(enclosures), walls: Object.freeze(walls), marks: frozenMap(marks), fixturePlaces: frozenMap(fixturePlaces), solids, surfaces,
    roomAt, openingCrossings, wallsCrossed, centreOf,
    // A mark's height above the floor (0 for [x, z]).
    heightOf: (mark) => marks.get(mark)[2] ?? 0,
    // Where a door hangs: { opening } or { enclosure }.
    doorPlace: (machine) => {
      const opening = openings.find((o) => o.door === machine);
      return opening ? { opening } : { enclosure: [...enclosures.values()].find((e) => e.door === machine) };
    },
    // The room of an actor's place machine's state: its mark's room.
    roomOfPlace: (machine, state) => roomAt(marks.get(machine.places.get(state))),
    // Whether a sound (kind "sound") or smell ("smell") from one room reaches another.
    reaches: (kind, from, to) => (kind === "sound" ? soundReach : smellReach).get(from).has(to),
    // Whether a character in one room can see into another.
    inSight: (a, b) => !outOfSight.has(`${a}|${b}`) });
}

// Whether a piece of the path runs along a wall's line within its span.
function runsAlong(path, wall) {
  const axis = wall.x !== undefined ? 0 : 1, at = wall.x !== undefined ? wall.x : wall.z;
  for (let i = 1; i < path.points.length; i++) {
    const A = path.points[i - 1], B = path.points[i];
    if (A[axis] !== at || B[axis] !== at) continue;
    const lo = Math.min(A[1 - axis], B[1 - axis]), hi = Math.max(A[1 - axis], B[1 - axis]);
    if (hi >= wall.a && lo <= wall.b) return true;
  }
  return false;
}
