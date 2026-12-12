// A fling (laws.mjs, tumbles.mjs): physics by spring or gravity carries a
// prop along a law's path, onto a body or the ground, from where it is to
// where its move puts it. Only static puts a prop on a body with no path.
// Each rule is proven by a planted error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { worldAt } from "../snapshot.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const beat = { law: "pause", args: { pause: "a beat" } };

// The second sproing, abstractly: he tugs the bag back over the tree, and the
// spring flings it off: onto his head, or onto the floor (`lands`).
function bagStory(lands, fling = { law: "fling" }) {
  const s = twoRoomsStory();
  s.inventory.props.push("bag");
  Object.assign(s.plan.marks, { "the bag": [4.0, 3.5], "where it lands": [3.2, 3.0] });
  s.machines.push({ name: "bag", owner: "bag", states: ["on the tree", "in his hand", "landed"], initial: "on the tree",
    moves: [{ move: "on the tree -> in his hand -> on the tree", movers: ["robot"], means: "hands 1" }, { move: "on the tree -> landed", movers: ["robot"], means: "spring" }],
    places: { "on the tree": "the bag", "in his hand": { heldBy: "robot", hands: 1 }, landed: lands }, widths: { "on the tree": 0.5, "in his hand": 0.5, landed: 0.5 } });
  s.events.splice(1, 0,
    { name: "he tugs the bag", actor: "robot", with: "she opens the oven carefully", ...beat, moves: [{ move: "bag: on the tree -> in his hand", at: "start" }, "bag: in his hand -> on the tree"] },
    { name: "it flings off", actor: "robot", of: "he tugs the bag", after: "he tugs the bag", ...fling, moves: [{ move: "bag: on the tree -> landed", at: "#land" }] });
  s.events.find((e) => e.name === "he picks up ornament 1").with = "it flings off";
  return s;
}

test("the spring flings the bag onto his head, along the law's path", () => {
  const solved = solve(bagStory({ wornBy: "robot", at: "head" }));
  const fling = solved.events.get("it flings off");
  const mid = worldAt(solved, (fling.startSeconds + fling.endSeconds) / 2).objects.get("bag").place;
  assert.ok(mid.heightMetres > 1.6, `over the arc's top, got ${mid.heightMetres}`);
  assert.deepEqual(worldAt(solved, fling.endSeconds).objects.get("bag").wearer, { actor: "robot", at: "head" });
  // Planted: the spring with no law that carries it: a jump, not a path.
  assertWorldError(() => solve((() => { const s = bagStory({ wornBy: "robot", at: "head" }, beat); s.events[2].moves[0].at = "end"; return s; })()), "director", "along no law's path");
  // Planted: it lands at the start of its flight.
  assertWorldError(() => solve((() => { const s = bagStory({ wornBy: "robot", at: "head" }); s.events[2].moves[0].at = "start"; return s; })()), "director", 'but a flung prop lands when its fling ends: at "#land"');
});

test("a fling lands where its move puts it: on him where he then stands", () => {
  const steps = (anchor) => (s) => { s.plan.marks["a step back"] = [4.45, 3.65]; s.events.splice(3, 0, { name: "he steps back", actor: "robot", ...anchor, law: "walk", args: { to: ["a step back"] } }); };
  // Planted: he steps back while it flies, so it lands where he stood.
  assertWorldError(() => solve((() => { const s = bagStory({ wornBy: "robot", at: "head" }); steps({ with: "it flings off" })(s); return s; })()), "director", '"it flings off" lands bag at [4.50, 3.70, 1.60], but bag: on the tree -> landed puts it at');
  // The near miss: he steps back once it has landed.
  solve((() => { const s = bagStory({ wornBy: "robot", at: "head" }); steps({ after: "it flings off" })(s); return s; })());
});

test("the spring flings the bag off onto the floor", () => {
  const solved = solve(bagStory("where it lands"));
  assert.deepEqual(worldAt(solved, solved.events.get("it flings off").endSeconds).objects.get("bag").place.position, [3.2, 3.0, 0]);
  // Planted: a fling starts long after the tug that touched it.
  assertWorldError(() => solve((() => { const s = bagStory("where it lands"); s.events[2].plus = "a while"; return s; })()), "director", "not at");
});
