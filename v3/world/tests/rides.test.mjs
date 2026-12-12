// A prop riding on or in another prop ({ on: prop, at }: the tree in the
// truck's bed, the bag on the tree he carries, the ornaments in their box),
// and a furniture prop's top (heightMetres: solid up to there, and a surface
// a prop rides on: the box on the side table). Each rule is proven by a
// planted error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { worldAt } from "../snapshot.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const beat = { law: "pause", args: { pause: "a beat" } };
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

// He lifts a crate with ornament 1 in it, carries it to the arch and sets it
// on the side table there, then takes ornament 1 out. `change` edits the story.
function crateStory(change = () => {}) {
  const s = twoRoomsStory();
  s.inventory.props.push("crate", "side table");
  s.inventory.furniture.push("side table");
  Object.assign(s.plan.marks, { "the crate": [3.8, 3.4], "by the arch": [5.0, 2.5], "the side table": [5.2, 1.8] });
  s.machines.push(
    { name: "crate", owner: "crate", movers: ["robot"], means: "hands 2", states: ["on the floor", "in his arms", "on the table"], initial: "on the floor",
      moves: ["on the floor -> in his arms -> on the table"],
      places: { "on the floor": "the crate", "in his arms": { heldBy: "robot", hands: 2 }, "on the table": { on: "side table" } },
      widths: { "on the floor": 0.4, "in his arms": 0.4, "on the table": 0.4 } },
    { name: "side table", owner: "side table", movers: ["robot"], means: "hands 2", states: ["by the arch", "in his arms"], initial: "by the arch",
      moves: ["by the arch -> in his arms"], places: { "by the arch": "the side table", "in his arms": { heldBy: "robot", hands: 2 } },
      widths: { "by the arch": 0.5, "in his arms": 0.5 }, heightMetres: 0.6 });
  machineSpec(s, "ornament 1").places["in the box"] = { on: "crate", at: [0, 0, 0.2] };
  machineSpec(s, "ornament 2").places["in the box"] = { on: "crate", at: [0, 0.3, 0.1] };
  s.events = [
    { name: "he lifts the crate", actor: "robot", at: 0, ...beat, moves: ["crate: on the floor -> in his arms"] },
    { name: "he carries it", actor: "robot", after: "he lifts the crate", law: "walk", args: { to: ["by the arch"] } },
    { name: "he sets it on the table", actor: "robot", after: "he carries it", ...beat, moves: ["crate: in his arms -> on the table"] },
    { name: "he takes ornament 1 out", actor: "robot", after: "he sets it on the table", ...beat, moves: ["ornament 1: in the box -> in his hand"] },
  ];
  change(s);
  return s;
}

test("a rider goes with its carrier, at its offset in the carrier's frame", () => {
  const solved = solve(crateStory());
  const carry = solved.events.get("he carries it"), mid = worldAt(solved, (carry.startSeconds + carry.endSeconds) / 2);
  const robot = mid.objects.get("robot").place, one = mid.objects.get("ornament 1"), two = mid.objects.get("ornament 2");
  // In his arms (0.9 m up), the crate's 0.2 m inside it.
  assert.ok(near(one.place.position, [robot.point[0], robot.point[1], 0.9 + 0.2]), `got ${one.place.position}`);
  assert.deepEqual(one.carrier, { prop: "crate", at: [0, 0, 0.2] });
  // Ornament 2 rides 0.3 m ahead of the crate, which faces the way he walks.
  const f = mid.objects.get("robot").facingRadians;
  assert.ok(near(two.place.position, [robot.point[0] + 0.3 * Math.sin(f), robot.point[1] + 0.3 * Math.cos(f), 1.0]), `got ${two.place.position}`);
  // On the table, the crate rests on its top (0.6 m), and ornament 1 in it.
  const set = worldAt(solved, solved.events.get("he sets it on the table").endSeconds);
  assert.ok(near(set.objects.get("crate").place.position, [5.2, 1.8, 0.6]));
  assert.ok(near(set.objects.get("ornament 1").place.position, [5.2, 1.8, 0.8]));
});

test("a rider at a fixed mark is left behind when its carrier moves (the old workaround)", () => {
  // Planted: ornament 1 "in the box" at the crate's first mark, so it stays there.
  assertWorldError(() => solve(crateStory((s) => { machineSpec(s, "ornament 1").places["in the box"] = "the crate"; })), "director", "1.50 m from ornament 1 where it is ([3.80, 3.40]); a hand reaches 1 m");
  // The near miss: it rides on the crate, as above.
  solve(crateStory());
});

test("a prop rides only on a prop that has a place, and nothing rides in a circle", () => {
  // Planted: riding on a fixture, which never moves.
  assertWorldError(() => solve(crateStory((s) => { machineSpec(s, "ornament 1").places["in the box"] = { on: "tree stand" }; })), "set and props", 'rides on "tree stand", which isn\'t a prop');
  // Planted: the crate rides on ornament 1 while ornament 1 rides in the crate.
  assertWorldError(() => solve(crateStory((s) => { machineSpec(s, "crate").places["on the floor"] = { on: "ornament 1" }; })), "set and props", "nothing rides in a circle");
  // The near miss: two riders on one carrier, and one rider on the crate in two of its states.
  solve(crateStory((s) => { machineSpec(s, "ornament 2").places["in his hand"] = { on: "crate" }; }));
});

test("a furniture prop is solid up to its top, and its top is a surface a prop rides on", () => {
  // Planted: a crate at a mark inside the table, below its top.
  const atMark = (height) => (s) => { s.plan.marks["the crate on the table"] = [5.2, 1.8, height]; machineSpec(s, "crate").places["on the table"] = "the crate on the table"; };
  assertWorldError(() => solve(crateStory(atMark(0.3))), "director", "crate is at [5.20, 1.80, 0.30], inside the side table; solids are solid");
  // The near miss: the same mark at the table's top.
  solve(crateStory(atMark(0.6)));
  // Planted: a table with no height is solid to the ceiling, so nothing rests on it.
  assertWorldError(() => solve(crateStory((s) => { delete machineSpec(s, "side table").heightMetres; })), "director", "inside the side table; solids are solid");
  // Planted: a height on a prop that isn't furniture.
  assertWorldError(() => solve(crateStory((s) => { machineSpec(s, "crate").heightMetres = 0.4; })), "set and props", "heightMetres is a furniture prop's top, but crate isn't furniture");
});
