// The strike (C3; roles.md, set and props 8): the cat's swats send the
// ornaments off with a start of speed, physics carries each one forward to
// wherever it stops, and the dog shies from the nearest moving one, a
// simulation run once and stored as tables. Each rule is proven by a planted
// error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { buildLaw, GRAVITY_METRES_PER_SECOND2, SWAT_DOWN_METRES_PER_SECOND } from "../laws.mjs";
import { sampleReaction } from "../reactions.mjs";
import { checkRestNear, worldAt } from "../snapshot.mjs";
import { strikeStory } from "./strike_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const close = (actual, expected, within = 1e-9) => assert.ok(Math.abs(actual - expected) < within, `${actual} isn't ${expected}`);
const tumble = (toward) => buildLaw("tumble", { from: [5, 4.4], heightMetres: 1.6, toward });

test("a tumble falls, clings at its first floor contact, bounces, and rolls to a stop", () => {
  const law = tumble([3, 3]);
  const h = 1.6, g = GRAVITY_METRES_PER_SECOND2, down = SWAT_DOWN_METRES_PER_SECOND;
  close(law.marks["#cling"], (-down + Math.sqrt(down * down + 2 * g * h)) / g);
  const at = (s) => law.at(s / law.lengthSeconds);
  close(at(0).heightMetres, 1.6);
  assert.ok(at(law.marks["#cling"] - 1e-3).heightMetres > 0, "still falling just before the cling");
  close(at(law.marks["#cling"]).heightMetres, 0, 1e-9);
  const bounce = at(law.marks["#cling"] + 0.1).heightMetres;
  assert.ok(bounce > 0 && bounce < 1.6, `a bounce, got ${bounce}`);
  // It rolls to a stop where physics leaves it, slowing: the last step is the shortest.
  assert.deepEqual(law.at(1).point, law.restPoint);
  const step = (u) => Math.hypot(law.at(u + 0.01).point[0] - law.at(u).point[0], law.at(u + 0.01).point[1] - law.at(u).point[1]);
  assert.ok(step(0.98) < step(0.6));
  // Any moment on its own, the same every time.
  assert.deepEqual(law.at(0.37), law.at(0.37));
});

// The strike story, solved, after `change`.
function strike(change = () => {}) {
  const s = strikeStory();
  change(s);
  const world = buildStory(s);
  return solveStory(world, s.events, buildFloorPlan(world, s.plan));
}
const named = (solved, name) => solved.events.get(name);
const atThePaws = { group: "high ones", actor: "dog", why: "the knocked ornaments roll to the dog's paws (C3)" };

test("the dog shies from the moving ornaments, and they rest at his paws: an outcome, checked", () => {
  const solved = strike();
  const table = solved.reactions.get("the dog shies");
  const first = table.points[0], last = table.points.at(-1);
  assert.deepEqual(first, [3, 4]);
  assert.ok(Math.hypot(last[0] - 3, last[1] - 4) > 0.05, `he scoots back a little, got ${last}`);
  checkRestNear(solved, atThePaws);
  // Planted: the second swat aimed toward the room's south-east corner rests far from him.
  const far = strike((s) => { s.events.find((e) => e.name === "ornament 2 tumbles").args.toward = "by the east wall"; s.plan.marks["by the east wall"] = [5.9, 1]; });
  assertWorldError(() => checkRestNear(far, atThePaws), "director", "rest check: ornament 2 rests at");
  assertWorldError(() => checkRestNear(solved, { ...atThePaws, why: "" }), "script supervisor", "says why");
});

test("the simulation runs once, deterministically: two runs give byte-identical tables", () => {
  const tables = (solved) => JSON.stringify([...solved.reactions]);
  assert.equal(tables(strike()), tables(strike()));
});

test("world(t) inside the strike is the stored sample", () => {
  const solved = strike();
  const shy = named(solved, "the dog shies"), table = solved.reactions.get("the dog shies");
  for (const t of [shy.startSeconds + 0.75, shy.startSeconds + 1.3333, shy.endSeconds - 0.01]) {
    const dog = worldAt(solved, t).objects.get("dog");
    assert.deepEqual(dog.place.point, sampleReaction(table, t).point);
    assert.equal(dog.facingRadians, sampleReaction(table, t).facingRadians);
  }
  // A tumbling ornament is where its law puts it; a resting one where it stopped.
  const o1 = named(solved, "ornament 1 tumbles");
  const mid = worldAt(solved, o1.startSeconds + 0.2).objects.get("ornament 1").place;
  assert.ok(mid.heightMetres > 0);
  assert.deepEqual(worldAt(solved, o1.endSeconds + 1).objects.get("ornament 1").place, { room: "living room", point: o1.law.restPoint, heightMetres: 0, position: [...o1.law.restPoint, 0] });
});

test("a tumble is physics in the cat's act, and stays in its room", () => {
  assertWorldError(() => strike((s) => { delete s.events.find((e) => e.name === "ornament 1 tumbles").of; }), "director", "a tumble is physics, so it is a consequence");
  assertWorldError(() => strike((s) => { s.events.find((e) => e.name === "ornament 1 tumbles").args.toward = "hall middle"; }), "director", "out of the living room; aim the swat at a mark nearer");
  // It falls from where it hangs, at its mark's height: the story gives no height of its own.
  assertWorldError(() => strike((s) => { s.events.find((e) => e.name === "ornament 1 tumbles").args.height = 1.6; }), "director", 'unknown field "height"');
  assertWorldError(() => strike((s) => { s.plan.marks["high on the tree"] = [5, 4.4]; s.plan.marks["in the tree"] = [4.8, 4.3]; }), "director", "the tumble law falls from a height above the floor");
  assertWorldError(() => strike((s) => { s.events.find((e) => e.name === "the dog shies").args.awayFrom = "low ones"; }), "director", 'shies away from "low ones", which isn\'t a group');
  // The near miss: the same story as written, a consequence, a branch, a group, a mark in the room.
  strike((s) => { s.events.find((e) => e.name === "ornament 1 tumbles").args.toward = "armchair spot"; });
});

test("a path after the dog's shy starts where the shy left him, not his place mark", () => {
  const off = (s) => s.events.push({ name: "the dog slinks off", actor: "dog", after: "the dog shies", law: "walk", args: { to: ["hall middle"] }, moves: ["dog place: near the tree -> in the hall"] });
  const solved = strike(off);
  const end = solved.reactions.get("the dog shies").points.at(-1), walk = named(solved, "the dog slinks off");
  assert.notDeepEqual(end, [3, 4]);
  assert.deepEqual(walk.law.path.points[0], end);
  // No jump: where he stands just before the walk is where it starts.
  const before = worldAt(solved, walk.startSeconds - 1e-6).objects.get("dog").place.point;
  assert.ok(Math.hypot(before[0] - end[0], before[1] - end[1]) < 1e-9, `he jumps from ${before} to ${end}`);
  // Planted: he walks off while still shying.
  const during = (s) => { off(s); const w = s.events.at(-1); delete w.after; w.with = "the dog shies"; };
  assertWorldError(() => strike(during), "director", `before dog's shy "the dog shies" ends`);
  // The near miss: after the shy, as written.
  strike(off);
});

test("guards see a resting ornament's room, where its tumble stopped", () => {
  // She goes to look once ornament 1 is on the floor: a when guard on it.
  const look = (anchor) => (s) => {
    const doing = machineSpec(s, "wife doing");
    doing.states.push("going to look");
    doing.moves.push({ move: "calling him -> going to look", guards: [{ when: "ornament 1: on the floor" }] });
    s.events.push({ name: "she steps into the hall", actor: "wife", after: "she calls him", law: "walk", args: { to: ["hall middle"] }, moves: ["wife place: in the kitchen -> in the hall"] });
    s.events.push({ name: "she goes to look", actor: "wife", ...anchor, law: "pause", args: { pause: "a beat" }, moves: ["wife doing: calling him -> going to look"] });
  };
  // Planted: from the kitchen, out of sight of the living room where it rests.
  const fromKitchen = (s) => { look({ after: "ornament 2 tumbles" })(s); s.events = s.events.filter((e) => e.name !== "she steps into the hall"); };
  assertWorldError(() => strike(fromKitchen), "director", "reads ornament 1, but ornament 1 is in the living room, out of sight of wife in the kitchen");
  // The near miss: from the hall, in sight of the living room.
  strike(look({ after: "she steps into the hall", plus: "a while" }));
});
