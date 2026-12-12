// Mood sets the tempo (characters.md, "Mood sets his tempo"): an actor's
// walking and acting laws go at the factor of the mood that stood just
// before the event. Each rule is proven by a planted error beside a near
// miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { buildLaw, MOOD_TEMPO_FACTORS } from "../laws.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const solveWith = (change) => () => {
  const story = twoRoomsStory();
  change(story);
  const world = buildStory(story);
  return solveStory(world, story.events, buildFloorPlan(world, story.plan));
};
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} isn't ${expected}`);
const lengthOf = (solved, name) => solved.events.get(name).law.lengthSeconds;
// His walk to the kitchen at the plain gait: from the tree to the hall to the oven.
const plainWalk = buildLaw("walk", { path: [[4.5, 3.7], [7.5, 3], [13.4, 2.8]] }).lengthSeconds;
const hurries = (at) => (s) => { s.events.push({ name: "he hurries", actor: "robot", ...at, moves: ["robot mood: resourceful -> hasty"] }); };

test("his walk goes at his mood's tempo, read at its start", () => {
  // Resourceful: slow and deliberate.
  const solved = solveWith(() => {})();
  assert.equal(solved.events.get("he walks to the kitchen").mood, "resourceful");
  close(lengthOf(solved, "he walks to the kitchen"), plainWalk * MOOD_TEMPO_FACTORS.resourceful);
  // Hasty: quick, once his mood turns before he sets off.
  const hasty = solveWith(hurries({ with: "she calls him" }))();
  close(lengthOf(hasty, "he walks to the kitchen"), plainWalk * MOOD_TEMPO_FACTORS.hasty);
  // So is his swing of the oven door, and its mark.
  close(lengthOf(hasty, "he bangs the oven open"), buildLaw("swing").lengthSeconds * MOOD_TEMPO_FACTORS.hasty);
  close(hasty.events.get("he bangs the oven open").law.marks["#bang"], buildLaw("swing").marks["#bang"] * MOOD_TEMPO_FACTORS.hasty);
});

test("a mood change at the event's own start doesn't set its tempo", () => {
  const atStart = solveWith(hurries({ with: "he walks to the kitchen" }))();
  close(lengthOf(atStart, "he walks to the kitchen"), plainWalk * MOOD_TEMPO_FACTORS.resourceful);
  // ...but it sets the next one's.
  close(lengthOf(atStart, "he bangs the oven open"), buildLaw("swing").lengthSeconds * MOOD_TEMPO_FACTORS.hasty);
});

test("only the actor's own walking and acting laws take a tempo", () => {
  const solved = solveWith(() => {})();
  // The wife has no mood machine; pauses are the director's; neither scales.
  close(lengthOf(solved, "she opens the oven carefully"), buildLaw("swing").lengthSeconds);
  close(lengthOf(solved, "he hangs ornament 1"), buildLaw("pause", { pause: "a beat" }).lengthSeconds);
  // A consequence is physics: a swing caused by his act keeps its own time.
  const consequence = solveWith((s) => { s.events.push({ name: "it swings on", actor: "robot", of: "he bangs the oven open", with: "he bangs the oven open", law: "swing" }); })();
  close(lengthOf(consequence, "it swings on"), buildLaw("swing").lengthSeconds);
});

test("a mood machine that sets the tempo gives every state a factor, one per actor", () => {
  assertWorldError(solveWith((s) => { const m = machineSpec(s, "robot mood"); m.states.push("sheepish"); m.moves.push("hasty -> sheepish"); }), "actors", 'sets the tempo, but "sheepish" has no tempo factor');
  assertWorldError(solveWith((s) => { machineSpec(s, "robot mood").setsTempo = "yes"; }), "actors", "setsTempo is true or left out");
  assertWorldError(solveWith((s) => { machineSpec(s, "oven door").setsTempo = true; }), "set and props", "setsTempo belongs to an actor's mood machine");
  assertWorldError(solveWith((s) => { s.machines.push({ ...machineSpec(s, "robot mood"), name: "robot mood, again" }); }), "actors", 'actor "robot" has two machines that set the tempo');
  // The near miss: a mood machine that doesn't set the tempo may hold any mood.
  solveWith((s) => { const m = machineSpec(s, "robot mood"); delete m.setsTempo; m.states.push("sheepish"); m.moves.push("hasty -> sheepish"); })();
});
