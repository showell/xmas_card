// The floor plan: one 2D plan for everything (roles.md, set and props 1;
// cribbed from v2/engine/floorplan.js). Points are [x, z] in metres.
//
//   buildFloorPlan(world, {
//     rooms:    { "hall": { x0, x1, z0, z1 }, ... },   each room a fixture
//     openings: [{ name, x | z, a, b, door? }],        on a side two rooms share
//     fixtures: { "armchair": { room, x0, x1, z0, z1 }, ... }   every other fixture's place
//     marks:    { "doorstep": [x, z], ... } })          named points, each inside one room
//
// An opening with a `door` names the door's machine, a prop's machine that
// declares its `openStates` (G7); a path crosses that opening only while
// the door is in one of them. An opening with no door is always open.
// Walls are the rooms' sides less the openings; no path crosses a wall.
//
// A place machine (`places: { state: mark }`, an actor's) gives every place
// state a mark, and so a room: the mark's room.

import { fail, refuseUnknownFields } from "./errors.mjs";
import { boxHolds, isPoint, lineCrossings } from "./geometry.mjs";

const ROLE = "set and props";
const PLAN_FIELDS = ["rooms", "openings", "fixtures", "marks"];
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
    rooms.set(name, box);
  }
  if (rooms.size === 0) fail(ROLE, "floor plan: at least one room");

  const fixturePlaces = new Map();
  for (const [name, place] of Object.entries(spec.fixtures ?? {})) {
    if (inventory.kindOf(name) !== "fixtures") fail(ROLE, `floor plan: "${name}" has a fixture's place but isn't a fixture; a prop's place is its machine's`);
    if (rooms.has(name)) fail(ROLE, `floor plan: "${name}" is a room and has a fixture's place too`);
    checkBox(`fixture "${name}"`, place, ["room"]);
    const room = rooms.get(place.room);
    if (!room) fail(ROLE, `fixture "${name}": its room "${place.room}" isn't a room of the plan`);
    if (!(place.x0 >= room.x0 && place.x1 <= room.x1 && place.z0 >= room.z0 && place.z1 <= room.z1)) fail(ROLE, `fixture "${name}" isn't inside its room "${place.room}"`);
    fixturePlaces.set(name, place);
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
  for (const m of doorMachines) if (!openings.some((o) => o.door === m)) fail(ROLE, `machine ${m.name} declares openStates but hangs in no opening`);

  // Walls: every room side, less its openings.
  const walls = [];
  for (const [room, box] of rooms) for (const side of sidesOf(box)) {
    const holes = openings.filter((o) => sameLine(side, o) && o.a < side.b && o.b > side.a).sort((p, q) => p.a - q.a);
    let a = side.a;
    for (const h of holes) { if (h.a > a) walls.push({ ...side, a, b: h.a, room }); a = Math.max(a, h.b); }
    if (a < side.b) walls.push({ ...side, a, b: side.b, room });
  }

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
    for (const [fixture, place] of fixturePlaces) if (boxHolds(place, point) && !(point[0] === place.x0 || point[0] === place.x1 || point[1] === place.z0 || point[1] === place.z1)) {
      fail(ROLE, `mark "${name}" stands inside fixture "${fixture}"`);
    }
    marks.set(name, point);
  }

  // Every place machine's marks are marks of the plan.
  for (const m of world.machines.values()) if (m.places !== null) {
    for (const [state, mark] of m.places) if (!marks.has(mark)) fail(m.role, `machine ${m.name}: place "${state}" names mark "${mark}", which isn't a mark of the floor plan`);
  }

  // Each opening a path crosses, with the distance along it, in order.
  const openingCrossings = (path) => openings.flatMap((o) => lineCrossings(path, o).map((metres) => ({ opening: o, metres }))).sort((p, q) => p.metres - q.metres);
  // The walls a path crosses or touches.
  const wallsCrossed = (path) => walls.filter((w) => lineCrossings(path, w).length > 0 || runsAlong(path, w));

  return Object.freeze({ rooms, openings, walls, marks, fixturePlaces, roomAt, openingCrossings, wallsCrossed,
    // The room of a place machine's state: its mark's room.
    roomOfPlace: (machine, state) => roomAt(marks.get(machine.places.get(state))) });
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
