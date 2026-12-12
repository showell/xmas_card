// An actor's place has one source of truth, and nothing flies (physics.mjs:
// placeRegion, standsOn). Each rule is proven by a planted error beside a
// near miss that passes.

import { test } from "node:test";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { strikeStory } from "./strike_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const story = (make, change) => () => { const s = make(); change(s); return solve(s); };

// The cat comes down from the tree after the strike, to `to`, saying `moves`.
const comesDown = (to, moves) => (s) => s.events.push({ name: "the cat comes down", actor: "cat", after: "ornament 2 tumbles", law: "run", args: { to: [to] }, moves });

test("a place move ends with the body inside its new state's region", () => {
  // Planted: he says "on the armchair" but runs to the middle of the room.
  assertWorldError(story(strikeStory, comesDown("middle of the room", ["cat place: in the tree -> on the armchair"])), "director",
    'cat place: in the tree -> on the armchair, but its path ends at [2.50, 3.50], 1.70 m from "armchair spot", beyond 0.5 m');
  // The near miss: he runs to the armchair.
  story(strikeStory, comesDown("armchair spot", ["cat place: in the tree -> on the armchair"]))();
});

test("the audit holds the place state to the body at every sample", () => {
  // Planted: he runs off with no place move, so his state still says "in the tree".
  assertWorldError(story(strikeStory, comesDown("middle of the room", [])), "director", 'cat is "in the tree" (cat place), but his body at [2.50, 3.50] is 2.94 m from "in the tree", beyond 0.5 m');
  // The near miss: a place in its own room needs no nearer mark (the robot at the box, still "in the living room").
  story(twoRoomsStory, (s) => s.events.splice(s.events.findIndex((e) => e.name === "she calls him"), 0, { name: "he steps to the box", actor: "robot", after: "he hangs ornament 2", law: "walk", args: { to: ["the box"] } }))();
});

test("nothing flies: an actor stands on the floor or a surface the plan gives", () => {
  // Planted: a path to a mark in mid-air.
  const floats = (s) => { s.plan.marks["mid air"] = [12, 1, 1.5]; s.events.push({ name: "he floats", actor: "robot", after: "he bangs the oven open", law: "walk", args: { to: ["mid air"] } }); };
  assertWorldError(story(twoRoomsStory, floats), "director", 'its path walks to "mid air", 1.5 m up, on no surface; nothing flies');
  // Planted: an actor's place at a mark in mid-air.
  assertWorldError(story(strikeStory, (s) => { s.plan.surfaces = {}; }), "set and props", 'mark "in the tree" (cat place: in the tree) is 1.3 m up, on no surface');
  // The near miss: on a surface the plan gives (a shelf).
  story(twoRoomsStory, (s) => { floats(s); s.plan.surfaces = { "a shelf": { room: "kitchen", x0: 11.5, x1: 12.5, z0: 0.5, z1: 1.5, heightMetres: 1.5 } }; })();
});

