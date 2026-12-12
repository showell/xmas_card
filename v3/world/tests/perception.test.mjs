// Perception across rooms (G13): sound and smell are the only links
// between rooms out of sight. Each rule is proven by a planted error beside
// a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { REACTION_BEAT_SECONDS, waftSeconds } from "../laws.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec, moveSpec } from "./helpers.mjs";

// The two-rooms story after `change`, built and solved, as a function.
const solveWith = (change) => () => {
  const story = twoRoomsStory();
  change(story);
  const world = buildStory(story);
  return solveStory(world, story.events, buildFloorPlan(world, story.plan));
};
const named = (story, name) => story.events.find((e) => e.name === name);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} isn't ${expected}`);

test("the two-rooms story solves: he walks a reaction beat after the call, the dog sniffs after the waft", () => {
  const solved = solveWith(() => {})();
  const call = solved.events.get("she calls him"), walk = solved.events.get("he walks to the kitchen");
  close(walk.startSeconds, call.endSeconds + REACTION_BEAT_SECONDS);
  assert.deepEqual(solved.emissions.map((x) => `${x.kind} ${x.name}`), ["sound the call", "sound the commotion", "smell the turkey"]);
  assert.equal(solved.finalStates.get("dog doing"), "sniffing toward the kitchen");
  assert.equal(solved.finalStates.get("robot place"), "in the kitchen");
});

test("an event's emits is a sound, a smell or both, by name", () => {
  assertWorldError(solveWith((s) => { named(s, "she calls him").emits = { noise: "the call" }; }), "director", 'its emits: unknown field "noise"');
  assertWorldError(solveWith((s) => { named(s, "she calls him").emits = {}; }), "director", "emits a sound, a smell or both");
  assertWorldError(solveWith((s) => { named(s, "she calls him").emits = { sound: 3 }; }), "director", "its sound is a name");
  assertWorldError(solveWith((s) => { named(s, "she calls him").emits.at = "#bang"; }), "director", 'emits at "#bang"');
  solveWith((s) => { named(s, "she calls him").emits.at = "start"; named(s, "he walks to the kitchen").plus = "a beat"; })();
});

test("a guard names a sound or smell; perception needs a floor plan", () => {
  assertWorldError(solveWith((s) => { moveSpec(s, "robot place", "in the hall -> in the kitchen").guards = [{ heard: "" }]; }), "actors", 'its "heard" guard names a sound');
  const story = twoRoomsStory();
  const world = buildStory(story);
  assertWorldError(() => solveStory(world, story.events), "set and props", 'has a "heard" guard, so the story needs a floor plan');
});

test("heard: the sound must have been made, and reach the hearer's room", () => {
  assertWorldError(solveWith((s) => { delete named(s, "she calls him").emits; }), "director", 'needs heard "the call", but robot heard no "the call" before it');
  // The kitchen's sounds don't carry to the living room.
  assertWorldError(solveWith((s) => { s.plan.soundReaches.kitchen = ["hall"]; }), "director", 'heard no "the call" before it (it was made in the kitchen, out of robot\'s hearing)');
  // The near miss: the call carries to the hall and the living room.
  solveWith((s) => { s.plan.soundReaches.kitchen = ["living room", "hall"]; })();
});

test("heard: the move's event starts a reaction beat after the sound, never at once", () => {
  assertWorldError(solveWith((s) => { delete named(s, "he walks to the kitchen").plus; }), "director", 'takes a reaction beat (0.5 s) to switch gears before acting on a sound; anchor it plus "a reaction beat"');
  // The near miss: the same walk a beat later.
  solveWith((s) => { named(s, "he walks to the kitchen").plus = "a beat"; })();
});

test("smelled: only after the waft time, from the one drift speed", () => {
  // A beat after his opening is too soon: the kitchen's centre is 9 m from the living room's.
  const soon = (s) => { named(s, "the dog sniffs").plus = "a beat"; };
  assertWorldError(solveWith(soon), "director", `before it wafts from the kitchen to the living room (${waftSeconds(9).toFixed(3)} s at the drift speed)`);
  // The near miss: a while after it.
  solveWith(() => {})();
  assert.ok(waftSeconds(9) < 3, "a while (3 s) outlasts the waft");
});

test("smelled: the smell must reach the smeller's room", () => {
  assertWorldError(solveWith((s) => { s.plan.smellReaches.kitchen = ["hall"]; }), "director", 'needs smelled "the turkey", but no "the turkey" reaches dog in the living room');
  assertWorldError(solveWith((s) => { delete named(s, "he bangs the oven open").emits.smell; }), "director", 'no "the turkey" reaches dog');
});

test("a when or a quantifier never reads across rooms out of sight; only perception crosses", () => {
  // Her call reading the ornaments in the living room (machines.md Q18).
  const readsTree = (guard) => (s) => { moveSpec(s, "wife doing", "cooking -> calling him").guards.push(guard); };
  assertWorldError(solveWith(readsTree({ when: "ornament 2: hung high" })), "director", "reads ornament 2, but ornament 2 is in the living room, out of sight of wife in the kitchen; between rooms out of sight only sound and smell cross");
  assertWorldError(solveWith(readsTree({ all: "high ones: hung high" })), "director", "reads ornament 1, but ornament 1 is in the living room");
  // His place, read from the kitchen while he stands in the living room.
  assertWorldError(solveWith(readsTree({ when: "robot place: in the living room" })), "director", "reads robot place, but robot is in the living room, out of sight of wife in the kitchen");
  // The near miss: with the rooms in sight of each other, the same read passes.
  solveWith((s) => { readsTree({ all: "high ones: hung high" })(s); s.plan.outOfSight = []; })();
  // A held prop is where its holder is: in his hand, in the living room.
  const heldRead = (s) => {
    readsTree({ when: "ornament 2: in his hand" })(s);
    named(s, "she calls him").after = "he picks up ornament 2";
    s.events = s.events.filter((e) => e.name !== "he hangs ornament 2");
  };
  assertWorldError(solveWith(heldRead), "director", "reads ornament 2, but ornament 2 is in the living room, out of sight of wife in the kitchen");
});

test("the floor plan's reach and sight name its rooms", () => {
  assertWorldError(solveWith((s) => { s.plan.soundReaches.porch = ["hall"]; }), "set and props", 'soundReaches names "porch", which isn\'t a room');
  assertWorldError(solveWith((s) => { s.plan.smellReaches.kitchen = ["kitchen"]; }), "set and props", "names its own room; a room always reaches itself");
  assertWorldError(solveWith((s) => { s.plan.outOfSight = [["kitchen", "kitchen"]]; }), "set and props", "each entry is two different rooms");
});
test("on a floor plan every actor stands somewhere", () => {
  const ghost = (place) => () => {
    const s = twoRoomsStory();
    s.inventory.actors.push("ghost");
    s.machines.push({ name: "ghost doing", owner: "ghost", states: ["idle", "knows"], initial: "idle", moves: [{ move: "idle -> knows", guards: [{ when: "oven door: shut again" }] }] });
    if (place) s.machines.push({ name: "ghost place", owner: "ghost", states: ["in the kitchen", "in the hall"], initial: "in the kitchen", moves: ["in the kitchen -> in the hall"], places: { "in the kitchen": "at the counter", "in the hall": "hall middle" } });
    s.events.push({ name: "ghost knows", actor: "ghost", after: "she shuts it again", law: "pause", args: { pause: "a beat" }, moves: ["ghost doing: idle -> knows"] });
    const w = buildStory(s);
    return solveStory(w, s.events, buildFloorPlan(w, s.plan));
  };
  // Planted: an actor with no place machine, reading the kitchen from nowhere.
  assertWorldError(ghost(false), "actors", 'actor "ghost" has no place machine; on a floor plan every character stands somewhere');
  // The near miss: it stands in the kitchen, in sight of the oven.
  ghost(true)();
});
