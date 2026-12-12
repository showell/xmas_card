// Machines as data, built against the inventory: each rule is proven by a
// planted error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStates } from "../machines.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { assertWorldError, buildStory, machineSpec, moveSpec } from "./helpers.mjs";

// A build of the test story after `change`, as a function for assert.throws.
const storyWith = (change) => {
  const story = doorwayStory();
  change(story);
  return () => buildStory(story);
};

test("the test story builds, every machine in its initial state", () => {
  const world = buildStory(doorwayStory());
  assert.equal(world.machines.size, 11);
  assert.equal(initialStates(world).get("front door"), "shut");
  assert.deepEqual([...world.machines.get("tree").table.get("on the lawn, bagged").keys()], ["open on the lawn"]);
  assert.deepEqual(world.movesForcedBy.get("rope: around the bag -> on the lawn, short"), [{ machine: "tree", from: "on the lawn, bagged", to: "open on the lawn" }]);
  assert.equal(world.movesForcedBy.get("robot place: outdoors -> in the hall"), undefined);
});

// The inventory and the machines (G9).

test("a machine's owner is in the inventory", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").owner = "scissors"; }), "set and props", 'its owner "scissors" isn\'t in the inventory');
  storyWith((s) => { s.inventory.props.push("scissors"); s.machines.push({ ...machineSpec(s, "rope"), name: "scissors", owner: "scissors" }); })();
});

test("a fixture has no machine", () => {
  const scissors = (s) => ({ name: "scissors", owner: "scissors", movers: ["robot"], means: "hands 1", states: ["in the hatch", "on the lawn"], initial: "in the hatch", moves: ["in the hatch -> on the lawn"] });
  assertWorldError(storyWith((s) => { s.inventory.fixtures.push("scissors"); s.machines.push(scissors(s)); }), "set and props", 'its owner "scissors" is a fixture');
  storyWith((s) => { s.inventory.props.push("scissors"); s.machines.push(scissors(s)); })();
});

test("a prop has a machine; one that never moves is a fixture", () => {
  assertWorldError(storyWith((s) => { s.inventory.props.push("jar"); }), "set and props", 'prop "jar" has no machine');
  storyWith((s) => { s.inventory.fixtures.push("jar"); })();
});

test("an actor has a machine", () => {
  assertWorldError(storyWith((s) => { s.inventory.actors.push("cat"); }), "actors", 'actor "cat" has no machine');
  storyWith((s) => { s.inventory.actors.push("cat"); s.machines.push({ name: "cat place", owner: "cat", states: ["on the sill", "floor"], initial: "on the sill", moves: ["on the sill -> floor"] }); })();
});

// A machine's own shape.

test("an unknown machine field is refused", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").by = ["robot"]; }), "set and props", 'machine rope: unknown field "by"');
  assertWorldError(storyWith((s) => { machineSpec(s, "robot place").anyToAny = true; }), "actors", 'machine robot place: unknown field "anyToAny"');
});

test("a machine is declared once", () => {
  assertWorldError(storyWith((s) => { s.machines.push({ ...machineSpec(s, "rope") }); }), "set and props", "machine rope is declared twice");
  storyWith((s) => { const { places, ...rope } = machineSpec(s, "rope"); s.machines.push({ ...rope, name: "rope, its bow" }); })();
});

test("a machine's name holds no colon, bar or arrow", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").name = "rope: length"; }), "set and props", "a machine's name is trimmed");
});

test("the initial state is one of the states", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").initial = "on the floor"; }), "set and props", 'initial "on the floor" isn\'t one of its states');
});

test("a move names only the machine's states", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").moves.push("next to the tree -> on the lawn"); }), "set and props", '"on the lawn" isn\'t one of its states');
});

test("a move is written once", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").moves.push("in his arms -> next to the tree"); }), "set and props", "in his arms -> next to the tree is written twice");
  storyWith((s) => { machineSpec(s, "side table").moves.push("in his arms -> beside the armchair"); })();
});

test("a move leads to another state", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "robot place").moves.push("in the hall -> in the hall"); }), "actors", "a move leads to another state");
});

// Movers (G2, G8, G10).

test("every prop move names its movers", () => {
  assertWorldError(storyWith((s) => { delete moveSpec(s, "front door", "shut -> open for the dog").movers; }), "set and props", "a prop's move names its movers");
  // The near miss: the rope names its mover once, for the machine.
  storyWith(() => {})();
});

test("movers are named on the machine or on the move, not both", () => {
  assertWorldError(storyWith((s) => { moveSpec(s, "rope", "around the bag -> on the lawn, short").movers = ["robot"]; }), "set and props", "name them in one place");
  storyWith((s) => { const rope = machineSpec(s, "rope"); delete rope.movers; moveSpec(s, "rope", "around the bag -> on the lawn, short").movers = ["robot"]; })();
});

test("an actor's machine names no movers: it moves only by the actor's own events", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "dog place").movers = ["dog"]; }), "actors", "an actor's machine names no movers");
  assertWorldError(storyWith((s) => { moveSpec(s, "dog place", "in the hall -> in the living room").movers = ["wife"]; }), "actors", "an actor's machine names no movers");
});

test("a mover is a character", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").movers = ["robot", "tree"]; }), "set and props", 'mover "tree" is one of the props');
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").movers = ["robot", "cat"]; }), "set and props", 'mover "cat" is not in the inventory');
});

test("a mover has the body for the move's means (the dog has no hands)", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").movers = ["robot", "dog"]; }), "set and props", "is by hands 1, but dog has no hands");
  storyWith((s) => { machineSpec(s, "rope").movers = ["robot", "wife"]; })();
});

test("furniture is moved only by an actor strong enough", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").movers = ["wife"]; }), "set and props", '"side table" is furniture, and "wife" isn\'t strong enough');
  // The near miss: the wife moves the rope, which isn't furniture.
  storyWith((s) => { machineSpec(s, "rope").movers = ["robot", "wife"]; })();
});

// Final states (G3).

test("a final state is one of the states, and absorbing", () => {
  assertWorldError(storyWith((s) => { machineSpec(s, "rope").final = "in a bow"; }), "set and props", 'final "in a bow" isn\'t one of its states');
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").final = "in his arms"; }), "set and props", 'final state "in his arms" has a move out');
  // A set of final states: each a state, and the set closed: whatever leaves
  // it can come back (a knocked ornament may be fetched, but only to the tree's foot).
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").final = "beside the armchair | in his arms"; }), "set and props", 'final set "beside the armchair | in his arms" isn\'t closed: from "next to the tree" the story can leave it and never come back');
  storyWith((s) => { machineSpec(s, "side table").final = "next to the tree | in his arms"; })();
  assertWorldError(storyWith((s) => { machineSpec(s, "side table").final = "next to the tree | by the door"; }), "set and props", 'final "by the door" isn\'t one of its states');
  assert.deepEqual(buildStory((() => { const s = doorwayStory(); machineSpec(s, "rope").final = "on the lawn, short"; return s; })()).machines.get("rope").final, ["on the lawn, short"]);
  // The near miss: a machine with no final state (the robot's place) builds.
  assert.equal(buildStory(doorwayStory()).machines.get("robot place").final, null);
});

// Guards (G1, G4, G5, G12).

test("a move's guards are a list", () => {
  assertWorldError(storyWith((s) => { moveSpec(s, "dog place", "in the hall -> outdoors").guards = { when: "front door: open for the dog" }; }), "actors", "guards is a list");
});

test("a guard has exactly one form, and a known one", () => {
  const move = (s) => moveSpec(s, "dog place", "in the hall -> outdoors");
  assertWorldError(storyWith((s) => { move(s).guards = [{ when: "front door: open for the dog", all: "books: on the shelf" }]; }), "actors", "a guard has exactly one form, got when and all");
  assertWorldError(storyWith((s) => { move(s).guards = [{ rule: "at a setback to him" }]; }), "actors", 'unknown guard form "rule"');
  assertWorldError(storyWith((s) => { move(s).guards = [{ seen: "the call" }]; }), "actors", 'unknown guard form "seen"');
  // The near miss: the same two guards as two entries of the list.
  storyWith((s) => { move(s).guards = [{ when: "front door: open for the dog" }, { all: "books: on the shelf" }]; })();
});

test("a when guard names a machine and its states, one or a set (G4)", () => {
  const move = (s) => moveSpec(s, "dog place", "in the living room -> near the tree");
  assertWorldError(storyWith((s) => { move(s).guards = [{ when: "fir: in the stand, leaning" }]; }), "actors", 'names "fir", which isn\'t a machine');
  assertWorldError(storyWith((s) => { move(s).guards = [{ when: "tree: in the stand, leaning | upright" }]; }), "actors", 'names "upright", which isn\'t a state of tree');
  assertWorldError(storyWith((s) => { move(s).guards = [{ when: "tree in the stand" }]; }), "actors", 'a state set is written "name: a | b"');
  assertWorldError(storyWith((s) => { move(s).guards = [{ when: "dog place: in the living room" }]; }), "actors", "reads its own machine");
  storyWith((s) => { move(s).guards = [{ when: "tree: in the stand, propped" }]; })();
});

test("a quantifier names a group and states some member has (G1)", () => {
  const move = (s) => moveSpec(s, "tree", "in the stand, leaning -> in the stand, propped");
  assertWorldError(storyWith((s) => { move(s).guards = [{ all: "volumes: propping the tree" }]; }), "set and props", 'names "volumes", which isn\'t a group');
  assertWorldError(storyWith((s) => { move(s).guards = [{ none: "books: on the shelf | in the box" }]; }), "set and props", 'names "in the box", which is a state of no machine in group "books"');
  storyWith((s) => { move(s).guards = [{ none: "books: on the shelf | in his hands" }]; })();
  storyWith((s) => { move(s).guards = [{ any: "books: propping the tree" }]; })();
});

test("an on or forcedBy guard names a move of another machine (G5)", () => {
  const move = (s) => moveSpec(s, "robot body", "standing -> thrown back");
  assertWorldError(storyWith((s) => { move(s).guards = [{ on: "tree: on the lawn, bagged -> carried in" }]; }), "actors", 'its "on" guard names tree: on the lawn, bagged -> carried in, which isn\'t a move of tree');
  assertWorldError(storyWith((s) => { move(s).guards = [{ forcedBy: "tree: on the lawn, bagged -> carried in" }]; }), "actors", 'its "forcedBy" guard names tree: on the lawn, bagged -> carried in, which isn\'t a move of tree');
  assertWorldError(storyWith((s) => { move(s).guards = [{ forcedBy: "robot body: thrown back -> lying" }]; }), "actors", "reads its own machine");
  assertWorldError(storyWith((s) => { move(s).guards = [{ on: "tree: on the lawn, bagged <-> open on the lawn" }]; }), "actors", 'a move is written "machine: a -> b"');
  assertWorldError(storyWith((s) => { move(s).guards = [{ on: "robot body: thrown back -> lying" }]; }), "actors", "reads its own machine");
  storyWith((s) => { move(s).guards = [{ on: "rope: around the bag -> on the lawn, short" }]; })();
});

// Groups (G1): the script supervisor's declarations.

test("a group lists machines, at least one, each once, under a name no machine has", () => {
  assertWorldError(storyWith((s) => { s.groups.books.push("book 3"); }), "script supervisor", 'group "books": "book 3" isn\'t a machine');
  assertWorldError(storyWith((s) => { s.groups.books.push("book 1"); }), "script supervisor", 'group "books": a machine is listed twice');
  assertWorldError(storyWith((s) => { s.groups.shelf = []; }), "script supervisor", 'group "shelf": a non-empty list');
  assertWorldError(storyWith((s) => { s.groups.rope = ["rope"]; }), "script supervisor", '"rope" is the name of a machine too');
  storyWith((s) => { s.groups["the rope"] = ["rope"]; })();
});
