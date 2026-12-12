// Events move machines: movers, guards and ties checked at each event, and
// final states at the end. Each rule is proven by a planted error beside a
// near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFinalStates, solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, eventsThrough, eventsWithout, inOrder, moveSpec, planOf, replayInOrder } from "./helpers.mjs";

// Replays `events(story)` in the world of the test story after `change`.
const replayWith = (change, events) => {
  const story = doorwayStory();
  change(story);
  const world = buildStory(story);
  return () => replayInOrder(world, events(story));
};
const unchanged = () => {};
const allEvents = (s) => s.events;

test("the test story replays, and ends with every machine in its final state", () => {
  const story = doorwayStory();
  const world = buildStory(story);
  const solved = replayInOrder(world, story.events);
  checkFinalStates(world, solved);
  assert.equal(solved.finalStates.get("tree"), "in the stand, propped");
  assert.equal(solved.finalStates.get("robot place"), "in the living room");
});

// The third snip as one act: his snip, and the sproing and his fall as its
// consequences (physics, never in the act itself).
const snipAct = (actor = "robot") => [
  { name: "the third snip", actor, law: "instant", moves: ["rope: around the bag -> on the lawn, short"] },
  { name: "the sproing", actor, of: "the third snip", with: "the third snip", law: "spring", moves: [{ move: "tree: on the lawn, bagged -> open on the lawn", at: "start" }] },
  { name: "he is thrown back", actor, of: "the third snip", with: "the sproing", law: "fall", moves: [{ move: "robot body: standing -> thrown back", at: "start" }] },
];

test("an event's actor is a character (G8)", () => {
  const snip = (actor) => () => snipAct(actor);
  assertWorldError(replayWith(unchanged, snip("tree")), "director", 'its actor "tree" is one of the props; only a character is an event\'s actor');
  assertWorldError(replayWith(unchanged, snip("snow")), "director", 'its actor "snow" is not in the inventory');
  replayWith(unchanged, snip("robot"))();
});

test("an unknown event field is refused", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "wife", seconds: 2, moves: ["front door: shut -> open for the dog"] }]), "director", 'unknown field "seconds"');
});

test("an event moves only machines, each from the state it is in", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["scissors: in the hatch -> in his hand"] }]), "director", 'names "scissors", which isn\'t a machine');
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: in his arms -> next to the tree"] }]), "director", 'but side table is "beside the armchair"');
  replayWith(unchanged, (s) => eventsThrough(s, "he lifts the side table"))();
});

test("an event makes only moves in the machine's table", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: beside the armchair -> next to the tree"] }]), "director", "isn't a move of side table");
});

test("an event moves a machine once", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["side table: beside the armchair -> in his arms", "side table: in his arms -> next to the tree"] }]), "director", "when another move of it happens too; a machine makes one move at a moment");
});

test("a prop's move is made only by its movers, move by move (G2)", () => {
  // The front door: the wife opens it for the dog, the robot for the tree.
  assertWorldError(replayWith(unchanged, () => [{ actor: "robot", moves: ["front door: shut -> open for the dog"] }]), "director", "is moved only by wife, not robot");
  replayWith(unchanged, () => [{ actor: "wife", moves: ["front door: shut -> open for the dog"] }])();
});

test("an actor's machine moves only by that actor's own events", () => {
  assertWorldError(replayWith(unchanged, () => [{ actor: "wife", law: "walk", args: { to: ["dog in the living room"] }, moves: ["dog place: in the hall -> in the living room"] }]), "director", "made only by dog's events, not wife's");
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
  assertWorldError(replayWith(unchanged, treeAlone), "director", "tree: open on the lawn -> carried in happens only on robot place: outdoors -> in the hall, which its act doesn't make");
  replayWith(unchanged, (s) => eventsThrough(s, "he carries the tree in"))();
});

test("an on guard is one way: the tied move may happen alone", () => {
  // He crosses alone while the tree lies open on the lawn: allowed, and the
  // tree stays out there.
  const crossesAlone = (s) => [...eventsThrough(s, "the dog runs in"), { name: "he crosses alone", actor: "robot", moves: ["robot place: outdoors -> in the hall"] }];
  const world = buildStory(doorwayStory());
  const end = replayInOrder(world, crossesAlone(doorwayStory())).finalStates;
  assert.equal(end.get("tree"), "open on the lawn");
  assert.equal(end.get("robot place"), "in the hall");
});

test("a forcedBy guard: the move happens only with its forcing move (G5, physics)", () => {
  // The tree springs open only on the third snip.
  const springAlone = () => snipAct().map((e) => (e.name === "the third snip" ? { ...e, moves: [] } : e));
  assertWorldError(replayWith(unchanged, springAlone), "director", "tree: on the lawn, bagged -> open on the lawn is forced by rope: around the bag -> on the lawn, short, which its act doesn't make");
  replayWith(unchanged, (s) => eventsThrough(s, "he is thrown back"))();
});

test("a forcedBy guard, the other way: the forcing move can't leave the forced one out", () => {
  // The snip without the sproing, and the sproing without his fall.
  const snipAlone = () => [{ name: "the snip alone", actor: "robot", moves: ["rope: around the bag -> on the lawn, short"] }];
  assertWorldError(replayWith(unchanged, snipAlone), "director", "rope: around the bag -> on the lawn, short forces tree: on the lawn, bagged -> open on the lawn");
  const noFall = () => snipAct().filter((e) => e.name !== "he is thrown back");
  assertWorldError(replayWith(unchanged, noFall), "director", "forces robot body: standing -> thrown back");
});

test("a forcedBy guard binds only a machine standing where its forced move starts", () => {
  // The near miss: with the robot crouched (not standing), the sproing
  // doesn't throw him. Crouching outdoors is allowed here for the test.
  const crouchOutdoors = (s) => { moveSpec(s, "robot body", "standing <-> crouched").guards = []; };
  const crouchedSnip = () => [{ actor: "robot", moves: ["robot body: standing -> crouched"] }, ...snipAct().filter((e) => e.name !== "he is thrown back").map((e) => (e.name === "the third snip" ? { ...e, plus: "a beat" } : e))];
  replayWith(crouchOutdoors, crouchedSnip)();
});

test("a prop move by physics sits in a consequence, never in the act itself", () => {
  // Planted: the sproing written into the snip itself.
  const inTheAct = () => [{ name: "the third snip", actor: "robot", moves: ["rope: around the bag -> on the lawn, short", "tree: on the lawn, bagged -> open on the lawn", "robot body: standing -> thrown back"] }];
  assertWorldError(replayWith(unchanged, inTheAct), "director", 'event "the third snip": tree: on the lawn, bagged -> open on the lawn is by spring, physics, so it sits in a consequence event ("of") of robot\'s act, never in the act itself');
  // The near miss: the same moves, the sproing and his fall as the snip's consequences.
  replayWith(unchanged, () => snipAct())();
});

test("a story ends with every machine in its final state (G3)", () => {
  const story = doorwayStory();
  const world = buildStory(story);
  const short = replayInOrder(world, eventsThrough(story, "he lifts the side table"));
  assertWorldError(() => checkFinalStates(world, short), "director", 'side table ends "in his arms", not its final "next to the tree"');
  checkFinalStates(world, replayInOrder(world, story.events));
  // A set of finals: the story may end in any one of them.
  const either = doorwayStory();
  const table = either.machines.find((m) => m.name === "side table");
  table.states.push("by the door"); table.moves.push("in his arms -> by the door"); table.places["by the door"] = "next to the tree"; table.widths["by the door"] = 0.5; table.final = "next to the tree | by the door";
  const eitherWorld = buildStory(either);
  checkFinalStates(eitherWorld, replayInOrder(eitherWorld, either.events));
  assertWorldError(() => checkFinalStates(eitherWorld, replayInOrder(eitherWorld, eventsWithout(either, "he sets it by the tree"))), "director", 'side table ends "in his arms", not one of its finals "next to the tree | by the door"');
  // A machine with no final state may end anywhere: the robot's place.
  assert.equal(world.machines.get("robot place").final, null);
});

test("a consequence carries only physics", () => {
  const solve = (change) => () => { const s = twoRoomsStory(); change(s); const w = buildStory(s); return solveStory(w, s.events, buildFloorPlan(w, s.plan)); };
  // Planted: his hanging hand passed off as a consequence of picking up.
  assertWorldError(solve((s) => { s.events.find((e) => e.name === "he hangs ornament 2").of = "he picks up ornament 2"; }), "director", 'is by hands 1, an act, but "he hangs ornament 2" is a consequence of "he picks up ornament 2", which carries only physics');
  // The near miss: the same as an act of its own.
  solve(() => {})();
});

test("a consequence cycle is refused", () => {
  const s = doorwayStory();
  const sproing = s.events.find((e) => e.name === "the sproing"), thrown = s.events.find((e) => e.name === "he is thrown back");
  sproing.of = "he is thrown back"; thrown.of = "the sproing";
  assertWorldError(() => replayInOrder(buildStory(s), s.events), "director", "is in a consequence cycle");
  const near = doorwayStory();
  replayInOrder(buildStory(near), near.events);
});

test("after a mark is refused: a mark is a moment, so write with", () => {
  const s = doorwayStory(), world = buildStory(s);
  const events = inOrder(s.events, world);
  const grunt = { name: "a grunt", actor: "robot", after: "he is thrown back#impact", law: "pause", args: { pause: "a beat" } };
  assertWorldError(() => solveStory(world, [...events, grunt], planOf(world)), "director", 'is after a mark ("he is thrown back#impact"); a mark is a moment, so write with');
  const { after, ...withMark } = grunt;
  solveStory(world, [...events, { ...withMark, with: after }], planOf(world));
});
test("simultaneity comes from anchors: moves anchored together are one moment, by name", () => {
  const solve = (change) => () => { const s = twoRoomsStory(); change(s); const w = buildStory(s); return solveStory(w, s.events, buildFloorPlan(w, s.plan)); };
  const solved = solve(() => {})();
  // "he picks up ornament 1" is with her opening's start, plus a beat: its own moment, named for it.
  const byEvent = (name) => solved.moves.find((m) => m.event.name === name);
  assert.equal(byEvent("he picks up ornament 1").moment, "he picks up ornament 1:end");
  // "he hangs ornament 1" ends where the next pick-up's anchor starts: after it, a moment of its own.
  assert.equal(byEvent("he hangs ornament 1").moment, "he hangs ornament 1:end");
  // Planted: she shuts the door at her opening's "#bang", its end: the same moment, by name, as the opening.
  const shut = (plus) => (s) => {
    const e = s.events.find((x) => x.name === "she shuts it again");
    delete e.after; e.with = "she opens the oven carefully#bang"; e.moves = [{ move: "oven door: opened carefully -> shut again", at: "start" }];
    if (plus) e.plus = "a beat";
  };
  assertWorldError(solve(shut(false)), "director", "when another move of it happens too; a machine makes one move at a moment");
  // The near miss: a beat later, a moment of its own.
  const apart = solve(shut(true))();
  assert.notEqual(apart.moves.find((m) => m.event.name === "she shuts it again").moment, apart.moves.find((m) => m.event.name === "she opens the oven carefully").moment);
});
test("an on tie is made in the same event as its tie: a fall never comes before or after the sproing", () => {
  const onSproing = (s) => { moveSpec(s, "robot body", "standing -> thrown back").guards = [{ on: "tree: on the lawn, bagged -> open on the lawn" }]; };
  // Planted: his fall in an event of its own, tied by `on` to the sproing.
  assertWorldError(replayWith(onSproing, () => snipAct()), "director", 'robot body: standing -> thrown back happens only on tree: on the lawn, bagged -> open on the lawn, which "the sproing" makes, not this event');
  // The near miss: his fall made by the sproing's own event.
  const oneEvent = () => snipAct().filter((e) => e.name !== "he is thrown back").map((e) => (e.name === "the sproing" ? { ...e, moves: [...e.moves, { move: "robot body: standing -> thrown back", at: "start" }] } : e));
  replayWith(onSproing, oneEvent)();
});
