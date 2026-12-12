// Events move machines: movers, guards and ties checked at each event, and
// final states at the end. Each rule is proven by a planted error beside a
// near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { applyEvent, checkFinalStates, replay } from "../events.mjs";
import { initialStates } from "../machines.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { assertWorldError, buildStory, eventsThrough, eventsWithout, moveSpec } from "./helpers.mjs";

// Replays `events(story)` in the world of the test story after `change`.
const replayWith = (change, events) => {
  const story = doorwayStory();
  change(story);
  const world = buildStory(story);
  return () => replay(world, events(story));
};
const unchanged = () => {};
const allEvents = (s) => s.events;

test("the test story replays, and ends with every machine in its final state", () => {
  const story = doorwayStory();
  const world = buildStory(story);
  const end = replay(world, story.events);
  checkFinalStates(world, end);
  assert.equal(end.get("tree"), "in the stand, propped");
  assert.equal(end.get("robot place"), "in the living room");
});

test("an event's actor is a character (G8)", () => {
  const snip = (actor) => (s) => [{ name: "the sproing", actor, moves: ["rope: around the bag -> on the lawn, short", "tree: on the lawn, bagged -> open on the lawn", "robot body: standing -> thrown back"] }];
  assertWorldError(replayWith(unchanged, snip("tree")), "director", 'its actor "tree" is one of the props; only a character is an event\'s actor');
  assertWorldError(replayWith(unchanged, snip("snow")), "director", 'its actor "snow" is not in the inventory');
  replayWith(unchanged, snip("robot"))();
});

test("an unknown event field is refused", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "wife", at: 2, moves: ["front door: shut -> open for the dog"] }]), "director", 'unknown field "at"');
});

test("an event moves only machines, each from the state it is in", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["scissors: in the hatch -> in his hand"] }]), "director", 'names "scissors", which isn\'t a machine');
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: in his arms -> next to the tree"] }]), "director", 'but side table is "beside the armchair"');
  replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: beside the armchair -> in his arms"] }])();
});

test("an event makes only moves in the machine's table", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: beside the armchair -> next to the tree"] }]), "director", "isn't a move of side table");
});

test("an event moves a machine once", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: beside the armchair -> in his arms", "side table: in his arms -> next to the tree"] }]), "director", "moves side table twice");
});

test("a prop's move is made only by its movers, move by move (G2)", () => {
  // The front door: the wife opens it for the dog, the robot for the tree.
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["front door: shut -> open for the dog"] }]), "director", "is moved only by wife, not robot");
  replayWith(unchanged, () => [{ actor: "wife", moves: ["front door: shut -> open for the dog"] }])();
});

test("an actor's machine moves only by that actor's own events", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "wife", moves: ["dog place: in the hall -> in the living room"] }]), "director", "made only by dog's events, not wife's");
  replayWith(unchanged, () => [{ actor: "dog", moves: ["dog place: in the hall -> in the living room"] }])();
});

test("a when guard holds for one of a set of states (G4)", () => {
  // The dog lies near the tree once it is in the stand, leaning or propped.
  const lie = (s) => [...eventsThrough(s, "the dog walks in"), s.events.find((e) => e.name === "the dog lies near the tree")];
  assertWorldError(replayWith(unchanged, lie), "director", 'needs tree in in the stand, leaning | in the stand, propped, but it is "carried in"');
  const leaning = (s) => [...eventsThrough(s, "the tree in the stand"), s.events.find((e) => e.name === "the dog lies near the tree")];
  replayWith(unchanged, leaning)();
  replayWith(unchanged, allEvents)();
});

test("several guards on one move must all hold (G12)", () => {
  const twoGuards = (s) => { moveSpec(s, "robot place", "outdoors -> in the hall").guards.push({ when: "wife doing: cooking" }); };
  assertWorldError(replayWith(twoGuards, (s) => eventsWithout(s, "she starts cooking")), "director", 'robot place: outdoors -> in the hall needs wife doing in cooking, but it is "at the door"');
  replayWith(twoGuards, allEvents)();
});

test("all, none and any read a group (G1)", () => {
  const propped = (form) => (s) => { moveSpec(s, "tree", "in the stand, leaning -> in the stand, propped").guards = [form]; };
  const oneBookIn = (s) => [...eventsThrough(s, "book 1 under the tree"), s.events.find((e) => e.name === "the tree stands straight")];
  assertWorldError(replayWith(propped({ all: "books: propping the tree" }), oneBookIn), "director", "needs all of books in propping the tree, but book 2 isn't");
  assertWorldError(replayWith(propped({ none: "books: on the shelf" }), oneBookIn), "director", "needs none of books in on the shelf, but book 2 is");
  replayWith(propped({ any: "books: propping the tree" }), oneBookIn)();
  const noBookIn = (s) => [...eventsThrough(s, "the tree in the stand"), s.events.find((e) => e.name === "the tree stands straight")];
  assertWorldError(replayWith(propped({ any: "books: propping the tree" }), noBookIn), "director", "needs any of books in propping the tree, but none is");
  replayWith(propped({ all: "books: propping the tree" }), allEvents)();
  replayWith(propped({ none: "books: on the shelf | in his hands" }), allEvents)();
});

test("guards read the world as it stood before the event", () => {
  // Both books go under the tree in the event that props it: the books are
  // still in his hands before it, so the tree's guard doesn't hold.
  const together = (s) => [...eventsThrough(s, "book 2 off the shelf"), { name: "book and tree at once", actor: "robot", moves: ["book 2: in his hands -> propping the tree", "tree: in the stand, leaning -> in the stand, propped"] }];
  assertWorldError(replayWith(unchanged, together), "director", "needs all of books in propping the tree, but book 2 isn't");
  replayWith(unchanged, (s) => eventsThrough(s, "the tree stands straight"))();
});

test("an on guard: the move happens only in an event that makes its tied move (G5, one way)", () => {
  // The tree is carried in only on his crossing.
  const treeAlone = (s) => [...eventsThrough(s, "the dog runs in"), { name: "the tree goes in alone", actor: "robot", moves: ["tree: open on the lawn -> carried in"] }];
  assertWorldError(replayWith(unchanged, treeAlone), "director", "tree: open on the lawn -> carried in happens only on robot place: outdoors -> in the hall, which this event doesn't make");
  replayWith(unchanged, (s) => eventsThrough(s, "he carries the tree in"))();
});

test("an on guard is one way: the tied move may happen alone", () => {
  // He crosses alone while the tree lies open on the lawn: allowed, and the
  // tree stays out there.
  const crossesAlone = (s) => [...eventsThrough(s, "the dog runs in"), { name: "he crosses alone", actor: "robot", moves: ["robot place: outdoors -> in the hall"] }];
  const world = buildStory(doorwayStory());
  const end = replay(world, crossesAlone(doorwayStory()));
  assert.equal(end.get("tree"), "open on the lawn");
  assert.equal(end.get("robot place"), "in the hall");
});

test("a forcedBy guard: the move happens only with its forcing move (G5, physics)", () => {
  // The tree springs open only on the third snip.
  const springAlone = () => [{ name: "the tree springs alone", actor: "robot", moves: ["tree: on the lawn, bagged -> open on the lawn", "robot body: standing -> thrown back"] }];
  assertWorldError(replayWith(unchanged, springAlone), "director", "tree: on the lawn, bagged -> open on the lawn is forced by rope: around the bag -> on the lawn, short, which this event doesn't make");
  replayWith(unchanged, (s) => eventsThrough(s, "the third snip"))();
});

test("a forcedBy guard, the other way: the forcing move can't leave the forced one out", () => {
  // The snip without the sproing, and the sproing without his fall.
  const snipAlone = () => [{ name: "the snip alone", actor: "robot", moves: ["rope: around the bag -> on the lawn, short"] }];
  assertWorldError(replayWith(unchanged, snipAlone), "director", "rope: around the bag -> on the lawn, short forces tree: on the lawn, bagged -> open on the lawn");
  const noFall = () => [{ name: "no fall", actor: "robot", moves: ["rope: around the bag -> on the lawn, short", "tree: on the lawn, bagged -> open on the lawn"] }];
  assertWorldError(replayWith(unchanged, noFall), "director", "forces robot body: standing -> thrown back");
});

test("a forcedBy guard binds only a machine standing where its forced move starts", () => {
  // The near miss: with the robot crouched (not standing), the sproing
  // doesn't throw him. Crouching outdoors is allowed here for the test.
  const crouchOutdoors = (s) => { moveSpec(s, "robot body", "standing <-> crouched").guards = []; };
  const crouchedSnip = () => [
    { actor: "robot", moves: ["robot body: standing -> crouched"] },
    { actor: "robot", moves: ["rope: around the bag -> on the lawn, short", "tree: on the lawn, bagged -> open on the lawn"] },
  ];
  replayWith(crouchOutdoors, crouchedSnip)();
});

test("a story ends with every machine in its final state (G3)", () => {
  const story = doorwayStory();
  const world = buildStory(story);
  const short = replay(world, eventsThrough(story, "he lifts the side table"));
  assertWorldError(() => checkFinalStates(world, short), "director", 'side table ends "in his arms", not its final "next to the tree"');
  checkFinalStates(world, replay(world, story.events));
  // A machine with no final state may end anywhere: the robot's place.
  assert.equal(world.machines.get("robot place").final, null);
});

test("applyEvent leaves the states it is given unchanged", () => {
  const story = doorwayStory();
  const world = buildStory(story);
  const before = initialStates(world);
  const after = applyEvent(world, before, story.events[0]);
  assert.equal(before.get("front door"), "shut");
  assert.equal(after.get("front door"), "open for the dog");
});
