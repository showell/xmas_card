// Agency is bounded by physics (roles.md, set and props 3): a carried prop
// passes an opening only if it fits, nobody reaches through a shut door,
// and only the holder moves a prop into his own hands. Each rule is proven by a planted error beside a near miss that
// passes.

import { test } from "node:test";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { walkingStory } from "./walking_story.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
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
      places: { "on the lawn": "by the doorstep", "in his arms": { heldBy: "robot", hands: 2 } },
    },
    {
      name: "tree shape", owner: "tree", movers: ["robot"], means: "spring",
      states: ["bagged", "open"], initial: shape, moves: ["bagged -> open"],
      widths: { "bagged": 0.5, "open": 1.4 },
    },
  );
  s.plan.marks["by the doorstep"] = [5.6, 8.6];   // in his reach from the doorstep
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

// The two-rooms story with the turkey inside the oven, lifted out in his
// two mitted hands once he has banged the oven door open.
function liftTheTurkey(change = () => {}) {
  const s = twoRoomsStory();
  s.inventory.props.push("turkey");
  s.machines.push({
    name: "turkey", owner: "turkey", movers: ["robot"], means: "hands 2",
    states: ["in the oven", "in his mitts"], initial: "in the oven", moves: ["in the oven -> in his mitts"],
    places: { "in the oven": { inside: "oven" }, "in his mitts": { heldBy: "robot", hands: 2 } },
  });
  s.events.push({ name: "he lifts the turkey out", actor: "robot", after: "he bangs the oven open", law: "pause", args: { pause: "a beat" }, moves: ["turkey: in the oven -> in his mitts"] });
  change(s);
  return s;
}

test("nobody reaches through a shut oven door; through an open one, yes", () => {
  // Planted: he reaches in as soon as he arrives, before the door is open.
  const early = (s) => { named(s, "he lifts the turkey out").after = "he walks to the kitchen"; };
  assertWorldError(() => solve(liftTheTurkey(early)), "director", 'turkey: in the oven -> in his mitts reaches into the oven, but oven door is "shut again"; nobody reaches through a shut door');
  solve(liftTheTurkey());
});

test("a prop is inside an enclosure: a fixture with a door", () => {
  const inside = (where) => (s) => { machineSpec(s, "turkey").places["in the oven"] = { inside: where }; };
  assertWorldError(() => solve(liftTheTurkey(inside("counter"))), "set and props", 'place "in the oven" is inside "counter", which has no door on the floor plan');
  assertWorldError(() => solve(liftTheTurkey(inside("oven door"))), "set and props", 'is inside "oven door", which isn\'t a fixture');
  assertWorldError(() => solve(liftTheTurkey((s) => { s.plan.fixtures.counter.door = "oven door"; })), "set and props", 'its door "oven door" hangs in another opening or enclosure too');
  assertWorldError(() => solve(liftTheTurkey((s) => { s.plan.fixtures.oven.door = "turkey"; })), "set and props", 'fixture "oven": its door "turkey" isn\'t a machine with openStates');
});

// The two-rooms story with the oven mitts on the counter, moved into his
// two hands by `movers`, by `means`.
function theMitts(movers, means) {
  const s = twoRoomsStory();
  s.inventory.props.push("mitts");
  s.machines.push({
    name: "mitts", owner: "mitts", movers, means,
    states: ["on the counter", "in his hands"], initial: "on the counter", moves: ["on the counter -> in his hands"],
    places: { "on the counter": "at the counter", "in his hands": { heldBy: "robot", hands: 2 } },
  });
  return () => buildStory(s);
}

test("a move into a held place is made by its holder, by as many hands as hold it", () => {
  assertWorldError(theMitts(["wife"], "hands 2"), "set and props", "machine mitts, move on the counter -> in his hands: is into robot's hands, so robot alone makes it, not wife; handing over is two moves");
  assertWorldError(theMitts(["robot", "wife"], "hands 2"), "set and props", "so robot alone makes it, not wife");
  assertWorldError(theMitts(["robot"], "hands 1"), "set and props", "is into robot's 2 hands, so its means is hands 2, not hands 1");
  assertWorldError(theMitts(["robot"], "foot"), "set and props", "so its means is hands 2, not foot");
  theMitts(["robot"], "hands 2")();
});
test("a move out of a held place is its holder's, or physics'", () => {
  // Planted: she takes the ornament straight out of his hand; the cat paws it out.
  const out = (mover, means, to) => () => {
    const s = twoRoomsStory();
    const o = machineSpec(s, "ornament 1"); delete o.movers; delete o.means; delete o.final;
    o.states.push("away"); o.places.away = to; o.widths.away = 0.08;
    o.moves = [{ move: "in the box -> in his hand -> hung high", movers: ["robot"], means: "hands 1" }, { move: "in his hand -> away", movers: [mover], means }];
    if (mover === "cat") { s.inventory.actors.push("cat"); s.inventory.means.cat = { paw: true }; s.machines.push({ name: "cat doing", owner: "cat", states: ["a", "b"], initial: "a", moves: ["a -> b"] }); }
    return buildStory(s);
  };
  assertWorldError(out("wife", "hands 1", "the box"), "set and props", "is out of robot's hands, so robot alone makes it (or physics), not wife");
  assertWorldError(out("cat", "paw", "the box"), "set and props", "so robot alone makes it (or physics), not cat");
  // The near misses: he puts it down himself, or physics (a zap) takes it.
  out("robot", "hands 1", "the box")();
  out("wife", "static", "the box")();
});
test("nobody puts a prop into a shut oven; into an open one, yes", () => {
  const putIn = (anchor) => () => {
    const s = twoRoomsStory();
    s.inventory.props.push("pie");
    s.machines.push({ name: "pie", owner: "pie", movers: ["wife"], means: "hands 1", states: ["in her hand", "in the oven"], initial: "in her hand", moves: ["in her hand -> in the oven"], places: { "in her hand": { heldBy: "wife", hands: 1 }, "in the oven": { inside: "oven" } } });
    s.events.push({ name: "she puts the pie in", actor: "wife", ...anchor, law: "pause", args: { pause: "a beat" }, moves: [{ move: "pie: in her hand -> in the oven", at: "start" }] });
    return solve(s);
  };
  // Planted: as she starts to open it, the door is still shut.
  assertWorldError(putIn({ with: "she opens the oven carefully" }), "director", 'pie: in her hand -> in the oven reaches into the oven, but oven door is "shut"; nobody reaches through a shut door');
  // Planted: the very moment it opens is still the moment it was shut (guards read just before).
  assertWorldError(putIn({ after: "she opens the oven carefully" }), "director", 'but oven door is "shut"');
  // The near miss: a beat after it is open.
  putIn({ after: "she opens the oven carefully", plus: "a beat" })();
});
