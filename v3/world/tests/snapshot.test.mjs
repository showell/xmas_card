// world(t) and count: a snapshot of the solved story at any story second.
// Each rule is proven by a planted error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { count, HELD_HEIGHT_METRES, worldAt } from "../snapshot.mjs";
import { buildLaw } from "../laws.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { walkingStory } from "./walking_story.mjs";
import { assertWorldError, buildStory, replayInOrder } from "./helpers.mjs";

const solveWith = (change) => {
  const story = twoRoomsStory();
  change(story);
  const world = buildStory(story);
  return solveStory(world, story.events, buildFloorPlan(world, story.plan));
};
const named = (story, name) => story.events.find((e) => e.name === name);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} isn't ${expected}`);

test("every object of the inventory is in the snapshot, each in one place", () => {
  const solved = solveWith(() => {});
  const snap = worldAt(solved, 0);
  assert.deepEqual([...snap.objects.keys()].sort(), [...solved.world.inventory.actors, ...solved.world.inventory.props, ...solved.world.inventory.fixtures].sort());
  assert.deepEqual(snap.objects.get("robot").place, { room: "living room", point: [4.5, 3.7], heightMetres: 0, position: [4.5, 3.7, 0] });
  assert.deepEqual(snap.objects.get("ornament 1").place, { room: "living room", point: [3.8, 3.4], heightMetres: 0, position: [3.8, 3.4, 0] });
  assert.equal(snap.objects.get("ornament 1").states["ornament 1"], "in the box");
  assert.deepEqual(snap.objects.get("counter").place, { room: "kitchen", point: [11, 5.4] });
  assert.deepEqual(snap.objects.get("kitchen").place, { room: "kitchen", point: [12, 3] });
});

test("a held prop is where its holder is, in that many of his hands", () => {
  const solved = solveWith(() => {});
  const t = solved.events.get("he picks up ornament 2").endSeconds;
  const snap = worldAt(solved, t);
  const o2 = snap.objects.get("ornament 2"), robot = snap.objects.get("robot");
  assert.deepEqual(o2.holder, { actor: "robot", hands: 1 });
  assert.deepEqual(o2.place.point, robot.place.point);
  assert.equal(o2.place.heightMetres, robot.place.heightMetres + HELD_HEIGHT_METRES.hands);
  assert.deepEqual(robot.hands, { total: 2, free: 1, holding: ["ornament 2"] });
  // Once hung, it is on the tree and his hands are free.
  const hung = worldAt(solved, solved.events.get("he hangs ornament 2").endSeconds);
  assert.equal(hung.objects.get("ornament 2").holder, null);
  assert.deepEqual(hung.objects.get("ornament 2").place, { room: "living room", point: [5, 4.4], heightMetres: 1.6, position: [5, 4.4, 1.6] });
  assert.equal(hung.objects.get("robot").hands.free, 2);
});

test("an actor walking stands on its path and faces along it; a held prop goes with him", () => {
  const story = (s) => { s.events = s.events.filter((e) => e.name !== "he hangs ornament 2"); named(s, "she calls him").after = "he picks up ornament 2"; };
  const solved = solveWith(story);
  const walk = solved.events.get("he walks to the kitchen");
  const mid = (walk.startSeconds + walk.endSeconds) / 2;
  const snap = worldAt(solved, mid);
  const robot = snap.objects.get("robot");
  // Halfway along his path from the tree through the hall to the oven: in the hall, facing about east.
  const half = buildLaw("walk", { path: [[4.5, 3.7], [7.5, 3], [13.4, 2.8]] }).at(0.5);
  close(robot.place.point[0], half.point[0]);
  close(robot.place.point[1], half.point[1]);
  assert.equal(robot.place.room, "hall");
  close(robot.facingRadians, half.facingRadians);
  assert.ok(Math.abs(robot.facingRadians - Math.PI / 2) < 0.1);
  assert.deepEqual(snap.objects.get("ornament 2").place.point, robot.place.point);
  assert.equal(snap.objects.get("ornament 2").place.room, "hall");
  // After the walk, at its end.
  assert.deepEqual(worldAt(solved, walk.endSeconds + 1).objects.get("robot").place, { room: "kitchen", point: [13.4, 2.8], heightMetres: 0, position: [13.4, 2.8, 0] });
});

test("an event turns its actor to face a mark, and gives its gesture and face by name", () => {
  const solved = solveWith((s) => { Object.assign(named(s, "she calls him"), { facing: "hall middle", gesture: "calling, hand cupped", face: "calm" }); });
  const call = solved.events.get("she calls him");
  const during = worldAt(solved, call.startSeconds + 0.1).objects.get("wife");
  assert.equal(during.event, "she calls him");
  assert.equal(during.gesture, "calling, hand cupped");
  assert.equal(during.face, "calm");
  // From (13.4, 3.8) toward (7.5, 3): west and a little south.
  close(during.facingRadians, Math.atan2(-5.9, -0.8));
  // Before it, north, and in no event of hers.
  const before = worldAt(solved, call.startSeconds - 0.1).objects.get("wife");
  assert.equal(before.facingRadians, 0);
  assert.equal(before.event, null);
  assertWorldError(() => solveWith((s) => { named(s, "she calls him").facing = "the window"; }), "director", 'faces "the window", which isn\'t a mark');
  assertWorldError(() => solveWith((s) => { named(s, "she calls him").gesture = ""; }), "director", "its gesture is a name");
});

test("a door stands in its opening", () => {
  const story = walkingStory();
  const world = buildStory(story);
  const solved = solveStory(world, story.events, buildFloorPlan(world, story.plan));
  const door = worldAt(solved, 0).objects.get("front door");
  assert.deepEqual(door.place, { opening: "front door", rooms: ["lawn", "hall"], point: [5, 10], heightMetres: 0, position: [5, 10, 0] });
  assert.equal(door.holder, null);
  assert.equal(worldAt(solved, solved.endSeconds).objects.get("front door").states["front door"], "open for the tree");
});

test("world(t) needs a story time and a floor plan", () => {
  const solved = solveWith(() => {});
  assertWorldError(() => worldAt(solved, -1), "director", "a story time is seconds from 0, got -1");
  assertWorldError(() => worldAt(solved, "1 s"), "director", "a story time is seconds from 0");
  // A story is solved only on a floor plan, so world(t) always has one.
  const doorway = doorwayStory();
  assertWorldError(() => solveStory(buildStory(doorway), doorway.events), "set and props", "a story is solved on a floor plan");
  worldAt(solved, solved.endSeconds);
});

test("counts are queries over states (machines.md 7.1)", () => {
  const solved = solveWith(() => {});
  const t = (name) => solved.events.get(name).endSeconds;
  assert.equal(count(solved, "high ones", ["in the box"], 0), 2);
  assert.equal(count(solved, "high ones", ["hung high"], t("he hangs ornament 1")), 1);
  assert.equal(count(solved, "high ones", ["in his hand", "hung high"], t("he picks up ornament 2")), 2);
  assert.equal(count(solved, "high ones", ["hung high"], solved.endSeconds), 2);
  assertWorldError(() => count(solved, "low ones", ["hung high"], 0), "script supervisor", '"low ones" isn\'t a group');
  assertWorldError(() => count(solved, "high ones", ["hung low"], 0), "script supervisor", '"hung low" is a state of no machine in group "high ones"');
  assertWorldError(() => count(solved, "high ones", [], 0), "script supervisor", "states is a non-empty list");
});
test("world(t) is pure: a snapshot shares nothing mutable with the plan or the next snapshot", () => {
  const solved = solveWith(() => {});
  const snap = worldAt(solved, 0), point = snap.objects.get("ornament 1").place.point;
  // Planted: a caller writes into a snapshot's point, and into the plan's mark.
  assert.throws(() => { point[0] = 99; }, TypeError);
  assert.throws(() => { solved.plan.marks.get("the box")[0] = 99; }, TypeError);
  assert.throws(() => { snap.objects.get("robot").place.point[1] = 99; }, TypeError);
  assert.throws(() => snap.objects.delete("robot"), TypeError);
  assert.throws(() => solved.plan.marks.set("the box", [0, 0]), TypeError);
  assert.throws(() => solved.changes.get("ornament 2").push({ seconds: 0, to: "in the box" }), TypeError);
  assert.throws(() => solved.world.groups.set("high ones", ["ornament 1"]), TypeError);
  // The near miss: the next snapshot is untouched.
  const next = worldAt(solved, 0);
  assert.deepEqual(next.objects.get("ornament 1").place.point, [3.8, 3.4]);
  assert.ok(next.objects.has("robot"));
  assert.notEqual(next.objects.get("ornament 1").place.point, solved.plan.marks.get("the box"));
});

test("an actor on a path has a gait (its law, how far along), and none at rest", () => {
  const story = walkingStory();
  const world = buildStory(story);
  const solved = solveStory(world, story.events, buildFloorPlan(world, story.plan));
  const walk = solved.events.get("he walks in"), mid = (walk.startSeconds + walk.endSeconds) / 2;
  const gait = worldAt(solved, mid).objects.get("robot").gait;
  assert.equal(gait.law, "walk");
  close(gait.metresTotal, walk.law.path.lengthMetres);
  close(gait.metresAlong, walk.law.path.lengthMetres / 2);
  assert.ok(Object.isFrozen(gait));
  assert.equal(worldAt(solved, walk.startSeconds - 0.01).objects.get("robot").gait, null);
  assert.equal(worldAt(solved, walk.endSeconds).objects.get("robot").gait, null);
  assert.equal(worldAt(solved, 0).objects.get("wife").gait, null);
});
