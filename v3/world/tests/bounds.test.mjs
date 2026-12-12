// Agency is bounded by physics (roles.md, set and props 3): a carried prop
// passes an opening only if it fits. Each rule is proven by a planted error
// beside a near miss that passes.

import { test } from "node:test";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { walkingStory } from "./walking_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const solve = (story) => { const world = buildStory(story); return solveStory(world, story.events, buildFloorPlan(world, story.plan)); };
const named = (story, name) => story.events.find((e) => e.name === name);

// The walking story with the tree, bagged or open (its shape, `shape`), that
// he lifts in both arms and carries through the front door, 1 m wide.
function carryTheTree(shape, change = () => {}) {
  const s = walkingStory();
  s.inventory.props.push("tree");
  s.machines.push(
    {
      name: "tree", owner: "tree", movers: ["robot"], means: "hands 2",
      states: ["on the lawn", "in his arms"], initial: "on the lawn", moves: ["on the lawn -> in his arms"],
      places: { "on the lawn": "by the truck", "in his arms": { heldBy: "robot", hands: 2 } },
    },
    {
      name: "tree shape", owner: "tree", movers: ["robot"], means: "spring",
      states: ["bagged", "open"], initial: shape, moves: ["bagged -> open"],
      widths: { "bagged": 0.5, "open": 1.4 },
    },
  );
  const walkIn = named(s, "he walks in");
  walkIn.after = "he lifts the tree"; walkIn.args.to = ["hall middle"]; walkIn.moves = ["robot place: outdoors -> in the hall"];
  s.events.push({ name: "he lifts the tree", actor: "robot", after: "he opens the door", law: "pause", args: { pause: "a beat" }, moves: ["tree: on the lawn -> in his arms"] });
  change(s);
  return s;
}

test("the opened tree is wider than the door, so it jams; the bagged tree passes", () => {
  assertWorldError(() => solve(carryTheTree("open")), "director", "robot carries tree through the front door at");
  assertWorldError(() => solve(carryTheTree("open")), "director", "but tree is 1.4 m wide (tree shape: open) and the front door is 1 m wide; it jams");
  solve(carryTheTree("bagged"));
});

test("a prop carried through an opening has a width", () => {
  assertWorldError(() => solve(carryTheTree("bagged", (s) => { delete machineSpec(s, "tree shape").widths; })), "set and props", "robot carries tree through the front door, but tree has no width");
  // The near miss: the same tree, never lifted, needs none.
  solve(carryTheTree("bagged", (s) => {
    delete machineSpec(s, "tree shape").widths;
    s.events = s.events.filter((e) => e.name !== "he lifts the tree");
    named(s, "he walks in").after = "he opens the door";
  }));
});

test("widths are a prop's, every state's, in one machine", () => {
  const build = (change) => () => { const s = carryTheTree("bagged"); change(s); return buildStory(s); };
  assertWorldError(build((s) => { delete machineSpec(s, "tree shape").widths.open; }), "set and props", 'machine tree shape: state "open" has a width in metres, more than 0, got undefined');
  assertWorldError(build((s) => { machineSpec(s, "tree shape").widths.open = 0; }), "set and props", "more than 0, got 0");
  assertWorldError(build((s) => { machineSpec(s, "tree shape").widths.wide = 2; }), "set and props", 'widths names "wide", which isn\'t one of its states');
  assertWorldError(build((s) => { machineSpec(s, "tree").widths = { "on the lawn": 1, "in his arms": 1 }; }), "set and props", 'prop "tree" has two machines with widths, tree and tree shape');
  assertWorldError(build((s) => { machineSpec(s, "robot place").widths = {}; }), "actors", "widths belong to a prop's machine");
  build(() => {})();
});
