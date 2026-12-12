// The floor plan, places and doors: each rule is proven by a planted error
// beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { buildLaw } from "../laws.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { walkingStory } from "./walking_story.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

// The walking story after `change`, built and solved, as a function.
const walkWith = (change) => () => {
  const story = walkingStory();
  change(story);
  const world = buildStory(story);
  return solveStory(world, story.events, buildFloorPlan(world, story.plan));
};
const named = (story, name) => story.events.find((e) => e.name === name);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} isn't ${expected}`);

test("the walking story solves; a place move lands at its crossing", () => {
  const solved = walkWith(() => {})();
  const walkIn = solved.events.get("he walks in");
  // From the doorstep (5, 9) up through the front door at z 10: 1 m of the walk.
  const perMetre = walkIn.law.lengthSeconds / walkIn.law.path.lengthMetres;
  close(solved.changes.get("robot place")[0].seconds, walkIn.startSeconds + 1 * perMetre);
  // Then 3 m on to (5, 12), and a third of the way to (8, 11) the arch at x 6.
  const toArch = 1 + 2 + Math.hypot(3, 1) / 3;
  close(solved.changes.get("robot place")[1].seconds, walkIn.startSeconds + toArch * perMetre);
  assert.equal(solved.stateAt("robot place", walkIn.endSeconds), "in the living room");
  // The swing flips the door at its end (G7).
  const opens = solved.events.get("she opens the door");
  assert.equal(solved.stateAt("front door", opens.endSeconds - 1e-6), "shut");
  assert.equal(solved.stateAt("front door", opens.endSeconds), "open for the dog");
  close(opens.endSeconds, buildLaw("swing").lengthSeconds);
});

// Building the plan.

test("an unknown floor plan field is refused", () => {
  assertWorldError(walkWith((s) => { s.plan.walls = []; }), "set and props", 'floor plan: unknown field "walls"');
});

test("a room is a fixture, and rooms don't overlap", () => {
  assertWorldError(walkWith((s) => { s.plan.rooms.porch = { x0: 0, x1: 1, z0: 10, z1: 11 }; }), "set and props", 'room "porch" isn\'t a fixture');
  assertWorldError(walkWith((s) => { s.plan.rooms.hall.x1 = 7; }), "set and props", 'rooms "hall" and "living room" overlap');
  walkWith((s) => { s.inventory.fixtures.push("porch"); s.plan.rooms.porch = { x0: 0, x1: 1, z0: 10, z1: 11 }; })();
});

test("every fixture has a place, inside its room", () => {
  assertWorldError(walkWith((s) => { delete s.plan.fixtures.armchair; }), "set and props", 'fixture "armchair" has no place on the floor plan');
  assertWorldError(walkWith((s) => { s.plan.fixtures.armchair.x1 = 13; }), "set and props", 'fixture "armchair" isn\'t inside its room "living room"');
  assertWorldError(walkWith((s) => { s.plan.fixtures["front door"] = { room: "hall", x0: 4, x1: 5, z0: 10, z1: 11 }; }), "set and props", "a prop's place is its machine's");
  walkWith((s) => { s.plan.fixtures.armchair.x1 = 12; })();
});

test("an opening lies on a side two rooms share", () => {
  assertWorldError(walkWith((s) => { s.plan.openings[1].x = 7; }), "set and props", 'opening "arch": lies on a side of no room');
  assertWorldError(walkWith((s) => { s.plan.openings[0].a = 3.5; }), "set and props", 'opening "front door": lies on a side of only lawn');
  walkWith((s) => { s.plan.openings[0].a = 4; })();
});

test("a door is a machine with open states, hung in one opening (G7)", () => {
  assertWorldError(walkWith((s) => { s.plan.openings[1].door = "robot place"; }), "set and props", 'its door "robot place" isn\'t a machine with openStates');
  assertWorldError(walkWith((s) => { delete s.plan.openings[0].door; }), "set and props", "machine front door declares openStates but hangs in no opening or enclosure");
  assertWorldError(walkWith((s) => { machineSpec(s, "front door").openStates = ["open for the dog", "ajar"]; }), "set and props", 'openStates names "ajar"');
  assertWorldError(walkWith((s) => { machineSpec(s, "front door").openStates = machineSpec(s, "front door").states; }), "set and props", "every state is open");
  assertWorldError(walkWith((s) => { machineSpec(s, "dog place").openStates = ["outdoors"]; }), "actors", "openStates belong to a door");
});

test("a mark is a point inside a room, clear of the fixtures, under a name no object has", () => {
  assertWorldError(walkWith((s) => { s.plan.marks.doorstep = [5, 10]; }), "set and props", 'mark "doorstep" at [5,10] isn\'t inside a room');
  assertWorldError(walkWith((s) => { s.plan.marks.doorstep = [5, 20]; }), "set and props", "isn't inside a room");
  assertWorldError(walkWith((s) => { s.plan.marks["by the armchair"] = [10.5, 12.5]; }), "set and props", 'mark "by the armchair" stands inside fixture "armchair"');
  assertWorldError(walkWith((s) => { s.plan.marks.armchair = [9, 12]; }), "set and props", 'mark "armchair" has the name of an object');
  walkWith((s) => { s.plan.marks["by the armchair"] = [10.5, 11.9]; })();
});

test("a place machine gives every place a mark of the plan", () => {
  assertWorldError(walkWith((s) => { delete machineSpec(s, "dog place").places.outdoors; }), "actors", 'place "outdoors" has no mark');
  assertWorldError(walkWith((s) => { machineSpec(s, "dog place").places.outdoors = "the porch"; }), "actors", 'place "outdoors" names mark "the porch", which isn\'t a mark');
  assertWorldError(walkWith((s) => { const door = machineSpec(s, "front door"); door.places = Object.fromEntries(door.states.map((st) => [st, "doorstep"])); }), "set and props", "a door's place is its opening, so it names no places");
  assertWorldError(walkWith((s) => { s.machines.push({ name: "dog spot", owner: "dog", states: ["a", "b"], initial: "a", moves: ["a -> b"], places: { a: "doorstep", b: "doorstep" } }); }), "actors", 'actor "dog" has two place machines');
});

test("a prop's place is a mark or its holder, one place machine per object", () => {
  const twoRoomsWith = (change) => () => { const s = twoRoomsStory(); change(s); const world = buildStory(s); return buildFloorPlan(world, s.plan); };
  const hand = (s) => machineSpec(s, "ornament 1").places;
  assertWorldError(twoRoomsWith((s) => { hand(s)["in his hand"] = { heldBy: "oven door", hands: 1 }; }), "set and props", 'is held by "oven door", which isn\'t an actor; only a character holds a prop');
  assertWorldError(twoRoomsWith((s) => { hand(s)["in his hand"] = { heldBy: "robot", hands: 1, grip: "left" }; }), "set and props", 'unknown field "grip"');
  assertWorldError(twoRoomsWith((s) => { hand(s)["in his hand"] = "the porch"; }), "set and props", 'names mark "the porch", which isn\'t a mark');
  assertWorldError(twoRoomsWith((s) => { machineSpec(s, "robot place").places["in the hall"] = { heldBy: "wife", hands: 1 }; }), "actors", "every place of an actor is a mark");
  assertWorldError(twoRoomsWith((s) => { delete machineSpec(s, "ornament 1").places; }), "set and props", 'prop "ornament 1" has no place on the floor plan');
  assertWorldError(twoRoomsWith((s) => { s.machines.push({ ...machineSpec(s, "ornament 1"), name: "ornament 1, its shine" }); }), "set and props", 'prop "ornament 1" has two place machines');
  // A holder with no place machine would leave the prop nowhere.
  const herHand = (s) => { hand(s)["in his hand"] = { heldBy: "wife", hands: 1 }; machineSpec(s, "ornament 1").movers = ["wife"]; };
  assertWorldError(twoRoomsWith((s) => { herHand(s); delete machineSpec(s, "wife place").places; }), "set and props", "is held by wife, who has no place machine");
  twoRoomsWith(herHand)();
});

test("a story with places or paths needs a floor plan", () => {
  const story = walkingStory();
  assertWorldError(() => solveStory(buildStory(story), story.events), "set and props", "machine robot place has places, so the story needs a floor plan");
  const doorway = doorwayStory();
  assertWorldError(() => solveStory(buildStory(doorway), [{ name: "a walk", actor: "robot", at: 0, law: "walk", args: { to: ["hall"] } }]), "set and props", 'event "a walk" walks a path, so the story needs a floor plan');
});

// Walking.

test("a path names marks of the plan", () => {
  assertWorldError(walkWith((s) => { named(s, "he walks to the door").args.to = ["the porch"]; }), "director", 'its path names "the porch", which isn\'t a mark');
  assertWorldError(walkWith((s) => { named(s, "he walks to the door").args = { path: [[2, 2], [5, 9]] }; }), "director", 'its args: unknown field "path"');
});

test("a place move is made only by walking: nobody teleports", () => {
  assertWorldError(walkWith((s) => { const e = named(s, "he walks in"); delete e.law; delete e.args; }), "director", "robot place: outdoors -> in the hall is a place move, made only by walking a path");
  assertWorldError(walkWith((s) => { named(s, "he walks in").moves[0] = { move: "robot place: outdoors -> in the hall", at: "start" }; }), "director", 'is a place move, timed by its path; it names no "at"');
});

test("every crossing carries a place move, and every place move a crossing", () => {
  assertWorldError(walkWith((s) => { named(s, "he walks in").moves.pop(); }), "director", "its path crosses the arch from the hall into the living room, but robot's place doesn't move with it");
  assertWorldError(walkWith((s) => { named(s, "he walks in").args.to = ["hall middle"]; }), "director", "robot place: in the hall -> in the living room goes from the hall to the living room, but its path's crossings are all used");
  assertWorldError(walkWith((s) => { named(s, "he walks in").moves.reverse(); }), "director", "robot place: in the hall -> in the living room goes from the hall to the living room, but its path's next crossing is from the lawn into the hall");
  // The near miss: a walk inside one room moves no place.
  walkWith((s) => { named(s, "he walks to the door").args.to = ["by the truck", "doorstep"]; })();
});

test("a path crosses no wall", () => {
  // Straight from the doorstep to the rug: through the living room's south wall.
  assertWorldError(walkWith((s) => { const e = named(s, "he walks in"); e.args.to = ["rug"]; e.moves = []; }), "director", "its path crosses the lawn's wall at z 10");
});

test("a path crosses a door's opening only while the door is open (G7)", () => {
  // He walks in before opening the door.
  const early = (s) => { named(s, "he walks in").after = "he walks to the door"; named(s, "he opens the door").after = "he walks in"; };
  assertWorldError(walkWith(early), "director", 'crosses the front door at');
  assertWorldError(walkWith(early), "director", 'while front door is "shut against the snow"');
  // The arch has no door, so it is always open: the near miss is the story.
  walkWith(() => {})();
});

test("an actor walks one path at a time, in the story's order", () => {
  // He starts walking in as he starts walking to the door.
  assertWorldError(walkWith((s) => { const e = named(s, "he walks in"); delete e.after; e.with = "he walks to the door"; }), "director", 'event "he walks in": starts at');
  assertWorldError(walkWith((s) => { const e = named(s, "he walks in"); delete e.after; e.with = "he walks to the door"; }), "director", "an actor walks one path at a time, in the story's order");
});

test("a door moves only by a character's swing, from beside its opening (G7)", () => {
  // With no law her act is instant, so the dog's walk goes with it, not after it.
  const instantOpen = (s) => { delete named(s, "she opens the door").law; const dog = named(s, "the dog goes out"); delete dog.after; dog.with = "she opens the door"; };
  assertWorldError(walkWith(instantOpen), "director", "moves the door front door, which moves only by a character's swing");
  // The wife swings the front door from the living room.
  const fromAfar = (s) => {
    machineSpec(s, "wife place").initial = "in the living room";
  };
  assertWorldError(walkWith(fromAfar), "director", "wife swings front door from the living room, not from beside the front door (the lawn or the hall)");
});
