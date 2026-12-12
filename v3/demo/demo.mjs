// The demo world: a test fixture for layers 2 to 5, not the card's story.
// Written with v3/world's API, abstract beats only: he walks up the lawn to
// the front door with the dog trotting after him, opens it and walks in
// through the hall to the living room, while she stands at the oven in the
// kitchen. Its edit list shows a cut, a hold, a box-in-box of the kitchen
// fading in and growing into the left half of a split, and a fade.
//
//   z 18 +--------+----+-------------+
//        | kitchen k hall a living room|    k: the kitchen doorway, x 9, z 15 to 16
//        |        |    |  [armchair] |    a: the arch, x 11, z 11 to 15
//   z 10 +--------+-d--+-------------+    d: the front door, z 10, x 9.5 to 10.5
//        |            lawn            |
//   z 0  +----------------------------+
//        x 3      x 9  x 11          x 18      (the lawn runs x 0 to 20)
//
//   demoStory() -> { inventory, machines, groups, plan, events }   fresh data each call
//   demoSolved() -> the solved story
//   DEMO_SHOTS, DEMO_EDIT   the crew's shots and the editor's edit list (its tripods
//                           unsettled: the screen settles their holds over their spans)
//   story                   the demo as a story module for the screen: { title, solve, edit }

import { buildInventory } from "../world/inventory.mjs";
import { buildWorld } from "../world/machines.mjs";
import { buildFloorPlan } from "../world/floorplan.mjs";
import { solveStory } from "../world/events.mjs";

export function demoStory() {
  const inventory = {
    actors: ["robot", "wife", "dog"],
    fixtures: ["lawn", "hall", "living room", "kitchen", "armchair", "oven", "counter"],
    props: ["front door"],
    furniture: ["armchair"],
    actorsStrongEnoughForFurniture: ["robot"],
    means: { robot: { hands: 2, foot: true }, wife: { hands: 2, foot: true } },
  };
  const machines = [
    {
      name: "robot place", owner: "robot",
      states: ["outdoors", "in the hall", "in the living room"],
      initial: "outdoors",
      moves: ["outdoors <-> in the hall", "in the hall <-> in the living room"],
      places: { "outdoors": "on the path", "in the hall": "hall middle", "in the living room": "by the armchair" },
    },
    {
      name: "wife place", owner: "wife",
      states: ["in the kitchen", "in the hall"],
      initial: "in the kitchen",
      moves: ["in the kitchen <-> in the hall"],
      places: { "in the kitchen": "at the oven", "in the hall": "hall middle" },
    },
    {
      name: "dog place", owner: "dog",
      states: ["on the lawn", "in the hall"],
      initial: "on the lawn",
      moves: ["on the lawn <-> in the hall"],
      places: { "on the lawn": "on the lawn", "in the hall": "hall middle" },
    },
    {
      name: "front door", owner: "front door",
      states: ["shut", "open"],
      initial: "shut",
      moves: [{ move: "shut -> open", movers: ["robot"], means: "hands 1" }],
      openStates: ["open"],
    },
  ];
  const plan = {
    rooms: {
      "lawn": { x0: 0, x1: 20, z0: 0, z1: 10 },
      "kitchen": { x0: 3, x1: 9, z0: 10, z1: 18 },
      "hall": { x0: 9, x1: 11, z0: 10, z1: 18 },
      "living room": { x0: 11, x1: 18, z0: 10, z1: 18 },
    },
    openings: [
      { name: "front door", z: 10, a: 9.5, b: 10.5, door: "front door" },
      { name: "arch", x: 11, a: 11, b: 15 },
      { name: "kitchen doorway", x: 9, a: 15, b: 16 },
    ],
    fixtures: {
      "armchair": { room: "living room", x0: 15.4, x1: 16.4, z0: 16, z1: 17, heightMetres: 1 },
      "oven": { room: "kitchen", x0: 4.6, x1: 5.4, z0: 17.3, z1: 18, heightMetres: 0.9 },
      "counter": { room: "kitchen", x0: 5.4, x1: 8, z0: 17.3, z1: 18, heightMetres: 0.9 },
    },
    marks: {
      "on the path": [7, 3],
      "doorstep": [10, 9.3],
      "on the lawn": [12.5, 4],
      "beside the step": [11.3, 8.4],
      "hall middle": [10, 13],
      "by the armchair": [14.5, 15],
      "at the oven": [5, 16.6],
    },
  };
  const events = [
    { name: "he walks to the door", actor: "robot", at: 0, law: "walk", args: { to: ["doorstep"] }, gesture: "walking" },
    { name: "the dog trots after him", actor: "dog", with: "he walks to the door", plus: "a beat", law: "walk", args: { to: ["beside the step"] }, gesture: "walking" },
    { name: "he opens the door", actor: "robot", after: "he walks to the door", law: "swing", moves: ["front door: shut -> open"] },
    { name: "he walks in", actor: "robot", after: "he opens the door", law: "walk", args: { to: ["hall middle", "by the armchair"] },
      moves: ["robot place: outdoors -> in the hall", "robot place: in the hall -> in the living room"], gesture: "walking" },
    { name: "she looks to the hall", actor: "wife", with: "he walks in", law: "pause", args: { pause: "a beat" }, facing: "hall middle" },
  ];
  return { inventory, machines, groups: {}, plan, events };
}

export function demoSolved() {
  const s = demoStory();
  const world = buildWorld({ inventory: buildInventory(s.inventory), machines: s.machines, groups: s.groups });
  return solveStory(world, s.events, buildFloorPlan(world, s.plan));
}

// The crew's shots for the demo.
export const DEMO_SHOTS = {
  "lawn wide": { camera: "handheld", subjects: ["robot", "dog", "front door"], framing: "wide" },
  // The dog sits beside the step: he is framed too, never cut off at the edge.
  "at the door": { camera: "handheld", subjects: ["robot", "front door", "dog"], framing: "medium", standDegrees: -20 },
  "living room": { camera: "tripod", room: "living room", subjects: ["robot", "armchair"], framing: "wide" },
  "kitchen": { camera: "tripod", room: "kitchen", subjects: ["wife", "oven"], framing: "medium" },
  // From above every character can be seen: the dog, still outside by the step, is framed too.
  "from above": { camera: "aerial", subjects: ["kitchen", "hall", "living room", "dog"], framing: "wide" },
};

// The editor's edit list for the demo: story seconds follow the solved
// story (he reaches the door near 6.3 s, the arch near 12 s and the armchair near 14.8 s).
export const DEMO_EDIT = {
  shots: DEMO_SHOTS,
  segments: [
    { seconds: 4, clock: { story: 0 }, panes: { full: "lawn wide" } },
    { seconds: 3, panes: { full: "at the door" }, why: "a cut on his last steps to the door" },
    { seconds: 1, clock: { rate: 0 }, panes: { full: "at the door" }, why: "a hold on the opened door" },
    { seconds: 2, clock: { story: 11.5 }, panes: { full: "living room" }, enter: { kind: "fade", seconds: 0.6 } },
    { seconds: 2, panes: { main: "living room", box: "kitchen", corner: "lower left" }, enter: { kind: "reshape", seconds: 0.6 } },
    { seconds: 3, panes: { left: "kitchen", right: "living room" }, enter: { kind: "reshape", seconds: 1.5 } },
    { seconds: 2, panes: { full: "from above" }, enter: { kind: "fade", seconds: 0.8 } },
  ],
};
// The demo as a story module: what the screen imports (v3/screen/screen.mjs).
export const story = { title: "the demo world", solve: demoSolved, edit: DEMO_EDIT };
