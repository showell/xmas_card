// The script supervisor's orderings on the shared clock (G14, G15, G16).
// Each rule is proven by a planted error beside a near miss that passes.

import { test } from "node:test";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { checkOrderings } from "../orderings.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory } from "./helpers.mjs";

const solveWith = (change) => {
  const story = twoRoomsStory();
  change(story);
  const world = buildStory(story);
  return solveStory(world, story.events, buildFloorPlan(world, story.plan));
};
const named = (story, name) => story.events.find((e) => e.name === name);
// G15's form: the last high hang before her call, which reads only the kitchen.
const highUpBeforeTheCall = {
  before: "high ones: in his hand -> hung high", after: "wife doing: cooking -> calling him",
  why: "he hangs the last high one, and only then does the call come (R5)",
};

test("the last of a group's moves comes before a move in the other room (G15's form)", () => {
  checkOrderings(solveWith(() => {}), [highUpBeforeTheCall]);
  // Planted: she calls as soon as the oven is shut, while he is still hanging.
  const early = (s) => { named(s, "she calls him").after = "she shuts it again"; };
  assertWorldError(() => checkOrderings(solveWith(early), [highUpBeforeTheCall]), "director", "wife doing: cooking -> calling him at");
  assertWorldError(() => checkOrderings(solveWith(early), [highUpBeforeTheCall]), "director", "comes no later than ornament 2: in his hand -> hung high");
});

test("the after move must come after the window, not inside it or at its end", () => {
  // His second pickup falls between the two hangs.
  assertWorldError(() => checkOrderings(solveWith(() => {}), [{ before: "high ones: in his hand -> hung high", after: "ornament 2: in the box -> in his hand", why: "a test" }]), "director", 'ornament 2: in the box -> in his hand at 1.500 s ("he picks up ornament 2") comes no later than');
  // At the very moment of the last one is not before it.
  const glance = (s) => { s.events.push({ name: "he hurries", actor: "robot", with: "he hangs ornament 1", moves: ["robot mood: resourceful -> hasty"] }); };
  assertWorldError(() => checkOrderings(solveWith(glance), [{ before: "ornament 1: in the box -> in his hand", after: "robot mood: resourceful -> hasty", why: "a test" }]), "director", 'robot mood: resourceful -> hasty at 0.500 s ("he hurries") comes no later than ornament 1: in the box -> in his hand at 0.500 s');
  // Nothing after the window: the oven is shut before her call, never after.
  assertWorldError(() => checkOrderings(solveWith(() => {}), [{ before: "wife doing: cooking -> calling him", after: "oven door: opened carefully -> shut again", why: "a test" }]), "director", "never comes after wife doing: cooking -> calling him");
});

test("an after move before the window doesn't count (G16's form: his walk back, not his first crossing)", () => {
  // His first pickup comes before the window; the second after it.
  checkOrderings(solveWith(() => {}), [{ before: "ornament 1: in his hand -> hung high", after: "high ones: in the box -> in his hand", why: "a test" }]);
});

test("before may list several moves, which make one window", () => {
  const both = { before: ["ornament 1: in his hand -> hung high", "ornament 2: in his hand -> hung high"], after: "wife doing: cooking -> calling him", why: "a test" };
  checkOrderings(solveWith(() => {}), [both]);
  assertWorldError(() => checkOrderings(solveWith((s) => { named(s, "she calls him").after = "he hangs ornament 1"; }), [both]), "director", "comes no later than ornament 2: in his hand -> hung high");
});

test("an ordering names real moves, says why, and the story makes its before", () => {
  const solved = solveWith(() => {});
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, why: "" }]), "script supervisor", "says why");
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, beforeAll: true }]), "script supervisor", 'unknown field "beforeAll"');
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, before: "low ones: in his hand -> hung high" }]), "script supervisor", '"low ones" is neither a machine nor a group');
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, before: "high ones: in his hand -> hung low" }]), "script supervisor", 'is a move of no machine in group "high ones"');
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, after: "wife doing calling him" }]), "script supervisor", 'a move is written "machine: a -> b"');
  assertWorldError(() => checkOrderings(solved, [{ ...highUpBeforeTheCall, before: "robot mood: hasty -> frustrated" }]), "director", "the story never makes robot mood: hasty -> frustrated");
});
