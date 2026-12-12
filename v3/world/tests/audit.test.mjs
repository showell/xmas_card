// The physics audit (audit.mjs) and the 2.5D world it reads: heights, worn
// places, and every check on positions alone. Each rule is proven by a
// planted error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { auditStory } from "../audit.mjs";
import { STATIC_FIELD_METRES } from "../physics.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { worldAt } from "../snapshot.mjs";
import { WORN_SPOT_HEIGHT_METRES } from "../machines.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { strikeStory } from "./strike_story.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { assertWorldError, buildStory, machineSpec, replayInOrder } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const story = (make, change) => () => { const s = make(); change(s); return solve(s); };
const named = (s, n) => s.events.find((e) => e.name === n);
const beat = { law: "pause", args: { pause: "a beat" } };

test("(a) nothing is inside a solid: a furniture prop set down where someone stands, or on a prop", () => {
  const doorway = (mark) => () => { const s = doorwayStory(); if (mark) s.plan.marks["next to the tree"] = mark; return replayInOrder(buildStory(s), s.events); };
  // Planted: he sets the side table down where he stands.
  assertWorldError(doorway([9, 11.7]), "director", "robot stands at [9.00, 11.70], 0.00 m up, inside the side table; solids are solid");
  // Planted: he sets it down on the books propping the tree.
  assertWorldError(doorway([8.6, 12.4]), "director", "book 1 is at [8.60, 12.40, 0.00], inside the side table; solids are solid");
  // The near miss: next to the tree, as written.
  assert.deepEqual(auditStory(doorway(null)()), []);
});

test("(b) nobody teleports: an actor keeps under the speed limit, a leap up included", () => {
  const leap = (height) => (s) => {
    s.plan.surfaces = { "a high shelf": { room: "living room", x0: 4.3, x1: 4.7, z0: 3.0, z1: 3.4, heightMetres: height } };
    s.plan.marks["on the high shelf"] = [4.5, 3.2, height];
    s.events.splice(s.events.findIndex((e) => e.name === "she calls him"), 0, { name: "he leaps up", actor: "robot", after: "he hangs ornament 2", law: "run", args: { to: ["on the high shelf"] } });
  };
  // Planted: a 2.5 m leap in a run's time.
  assertWorldError(story(twoRoomsStory, leap(2.5)), "director", "robot jumps 0.35 m in 0.033 s, from [4.50, 3.70] to [4.50, 3.63]; nobody teleports");
  // The near miss: a step up half a metre.
  story(twoRoomsStory, leap(0.5))();
});

test("(a) the shy steps around a fixture, never into it", () => {
  const withStool = (s) => { s.inventory.fixtures.push("footstool"); s.plan.marks["armchair spot"] = [1, 2]; s.plan.fixtures.footstool = { room: "living room", x0: 2.6, x1: 2.9, z0: 4.2, z1: 4.5 }; };
  const solved = story(strikeStory, withStool)();
  const inside = solved.reactions.get("the dog shies").points.filter(([x, z]) => x > 2.6 && x < 2.9 && z > 4.2 && z < 4.5);
  assert.equal(inside.length, 0);
  // The near miss: without the stool he scoots through that spot.
  const free = solve(strikeStory()).reactions.get("the dog shies").points.filter(([x, z]) => x > 2.6 && x < 2.9 && z > 4.2 && z < 4.5);
  assert.ok(free.length > 0);
});

test("(b) no teleports: a prop goes from place to place only in a hand, a mouth or on a wearer", () => {
  // Planted: straight from the box to the branch, 1.56 m, never held, though both are in reach.
  const jump = (s) => {
    machineSpec(s, "ornament 1").moves = ["in the box -> in his hand -> hung high", "in the box -> hung high"];
    named(s, "he picks up ornament 1").moves = ["ornament 1: in the box -> hung high"];
    named(s, "he hangs ornament 1").moves = [];
  };
  assertWorldError(story(twoRoomsStory, jump), "director", "jumps ornament 1 2.24 m, from [3.80, 3.40, 0.00] to [5.00, 4.40, 1.60], held by nobody between");

  // The near miss: through his hand.
  solve(twoRoomsStory());
});

test("(c) reach is measured in height too: the cat's paw reaches where the cat is", () => {
  // Planted: the cat swats from the tree's foot, the ornament 1.6 m above him.
  assertWorldError(story(strikeStory, (s) => { s.plan.marks["in the tree"] = [4.8, 4.3]; }), "director", "ornament 1 where it is is 1.60 m up, out of the paw's reach from cat at 0.00 m");
  // The near miss: up in the tree.
  solve(strikeStory());
  // Planted: the robot reaches for a branch higher than his arm.
  assertWorldError(story(twoRoomsStory, (s) => { s.plan.marks["high on the tree"] = [5, 4.4, 2.3]; }), "director", "where the move puts it is 2.30 m up, out of the hand's reach from robot at 0.00 m");
});

test("(d) a physics effect starts where its cause touched", () => {
  // Planted: his act in the kitchen knocks a living-room ornament off by gravity (P8).
  const atADistance = (s) => {
    s.events = s.events.filter((e) => !["the cat runs up the tree", "he swats ornament 1", "ornament 1 tumbles", "he swats ornament 2", "ornament 2 tumbles", "the dog shies"].includes(e.name));
    const o = machineSpec(s, "ornament 1");
    o.moves[1] = { move: "hung high -> knocked off", movers: ["robot"], means: "gravity" };
    o.moves[2] = { move: "knocked off -> on the floor", movers: ["robot"], means: "gravity" };
    s.events.push(
      { name: "it falls", actor: "robot", of: "he bangs the oven open", with: "he bangs the oven open", law: "instant", moves: ["ornament 1: hung high -> knocked off"] },
      { name: "it tumbles", actor: "robot", of: "he bangs the oven open", with: "it falls", law: "tumble", args: { toward: "middle of the room" }, moves: [{ move: "ornament 1: knocked off -> on the floor", at: "#rest" }] });
  };
  assertWorldError(story(strikeStory, atADistance), "director", "ornament 1: hung high -> knocked off is by gravity, but nothing in its act touched it there (ornament 1 at [4.90, 4.60, 1.60])");
  // Planted: the tumble starts a while after the swat that touched it.
  assertWorldError(story(strikeStory, (s) => { named(s, "ornament 1 tumbles").plus = "a while"; }), "director", '"ornament 1 tumbles" carries ornament 1 from [4.90, 4.60, 1.60], but its act touched it there at');
  // Planted: it tumbles from where it would be knocked to, while it still hangs (the swat lands at its end).
  const lower = (s) => { s.plan.marks["just below the hook"] = [4.9, 4.6, 1.2]; machineSpec(s, "ornament 1").places["knocked off"] = "just below the hook"; named(s, "he swats ornament 1").moves[0].at = "end"; };
  assertWorldError(story(strikeStory, lower), "director", '"ornament 1 tumbles" starts at [4.90, 4.60, 1.20], but ornament 1 is at [4.90, 4.60, 1.60]; a law\'s path starts where its prop is');
  // The near miss: the cat's paw on it, in the swat's act, as it starts.
  solve(strikeStory());
});

// The zap: an act of his whose consequences put ornaments on him by static.
const zap = (when, spot1 = "back", spot2 = "antenna") => (s) => {
  for (const [n, spot] of [[1, spot1], [2, spot2]]) {
    const o = machineSpec(s, `ornament ${n}`);
    delete o.movers; delete o.means; delete o.final;
    o.states.push("on him");
    o.moves = [{ move: "in the box -> in his hand -> hung high", movers: ["robot"], means: "hands 1" }, { move: "hung high -> on him", movers: ["robot"], means: "static" }];
    o.places["on him"] = { wornBy: "robot", at: spot }; o.widths["on him"] = 0.08;
  }
  s.events.push({ name: "the static kicks in", actor: "robot", ...when, ...beat },
    { name: "they zap to him", actor: "robot", of: "the static kicks in", after: "the static kicks in", law: "instant", moves: ["ornament 1: hung high -> on him", "ornament 2: hung high -> on him"] });
};

test("worn places: the zap puts the pink one on his back and the star on his antenna; they go with him and take no hands", () => {
  const solved = story(twoRoomsStory, zap({ after: "he hangs ornament 2" }))();
  const t = solved.events.get("he walks to the kitchen").endSeconds + 0.1, w = worldAt(solved, t);
  const robot = w.objects.get("robot"), back = w.objects.get("ornament 1"), star = w.objects.get("ornament 2");
  assert.deepEqual(back.wearer, { actor: "robot", at: "back" });
  assert.deepEqual(back.place.point, robot.place.point);
  assert.equal(star.place.heightMetres, robot.place.heightMetres + WORN_SPOT_HEIGHT_METRES.antenna);
  assert.equal(robot.hands.free, 2);
  assert.deepEqual(robot.wearing, ["ornament 1", "ornament 2"]);
  // Planted: the zap from the kitchen, beyond his charge's field.
  assertWorldError(story(twoRoomsStory, zap({ after: "he bangs the oven open" })), "director", `is by static, but ornament 1 is`);
  assertWorldError(story(twoRoomsStory, zap({ after: "he bangs the oven open" })), "director", `beyond its field (${STATIC_FIELD_METRES} m)`);
  // Planted: static carries it to a mark, not onto the charged body.
  assertWorldError(story(twoRoomsStory, (s) => { zap({ after: "he hangs ornament 2" })(s); machineSpec(s, "ornament 1").places["on him"] = "the box"; }), "director", "carries ornament 1 by static from [5.00, 4.40, 1.60] to [3.80, 3.40, 0.00], but static carries a prop only onto the charged body");
  // Planted: a physics move onto someone whose act doesn't cause it.
  assertWorldError(story(twoRoomsStory, (s) => { zap({ after: "he hangs ornament 2" })(s); machineSpec(s, "ornament 1").places["on him"] = { wornBy: "wife", at: "back" }; }), "set and props", "puts ornament 1 on wife by static, physics, so its mover is wife");
});

test("worn places: the pine needle on the cat's paw", () => {
  const needle = (place) => (s) => {
    s.inventory.props.push("pine needle");
    s.machines.push({ name: "pine needle", owner: "pine needle", movers: ["cat"], means: "paw", states: ["on the tree", "on the cat's paw"], initial: "on the tree",
      moves: ["on the tree -> on the cat's paw"], places: { "on the tree": "high on the tree", "on the cat's paw": place }, widths: { "on the tree": 0.03, "on the cat's paw": 0.03 } });
    s.events.push({ name: "a needle sticks", actor: "cat", with: "he swats ornament 1", law: "instant", moves: ["pine needle: on the tree -> on the cat's paw"] });
  };
  assertWorldError(story(strikeStory, needle({ wornBy: "cat", at: "hands" })), "set and props", "is worn on cat's hands, but cat has no hands");
  const solved = story(strikeStory, needle({ wornBy: "cat", at: "paw" }))();
  assert.deepEqual(worldAt(solved, solved.endSeconds).objects.get("pine needle").wearer, { actor: "cat", at: "paw" });
});

test("worn places: she hands him the mitts, and with them on he lifts the turkey in both hands", () => {
  const kitchen = (mittsOn) => (s) => {
    s.inventory.props.push("mitts", "turkey");
    s.plan.marks["the mitts"] = [13.8, 3.8];
    s.machines.push(
      { name: "mitts", owner: "mitts", movers: ["wife"], means: "hands 2", states: ["at hand", "in her hands", "on his hands"], initial: "at hand", moves: ["at hand -> in her hands -> on his hands"],
        places: { "at hand": "the mitts", "in her hands": { heldBy: "wife", hands: 2 }, "on his hands": mittsOn } },
      { name: "turkey", owner: "turkey", movers: ["robot"], means: "hands 2", states: ["in the oven", "in his mitts"], initial: "in the oven",
        moves: [{ move: "in the oven -> in his mitts", guards: [{ when: "mitts: on his hands" }] }], places: { "in the oven": { inside: "oven" }, "in his mitts": { heldBy: "robot", hands: 2 } } });
    s.events.push(
      { name: "she takes the mitts", actor: "wife", after: "he bangs the oven open", ...beat, moves: ["mitts: at hand -> in her hands"] },
      { name: "she hands him the mitts", actor: "wife", after: "she takes the mitts", ...beat, moves: ["mitts: in her hands -> on his hands"] },
      { name: "he lifts the turkey", actor: "robot", after: "she hands him the mitts", ...beat, moves: ["turkey: in the oven -> in his mitts"] });
  };
  // Planted: the mitts held in his hands leave none for the turkey (and only he could take them).
  assertWorldError(story(twoRoomsStory, kitchen({ heldBy: "robot", hands: 2 })), "set and props", "is into robot's hands, so robot alone makes it");
  // The near miss: worn on his hands.
  const solved = story(twoRoomsStory, kitchen({ wornBy: "robot", at: "hands" }))();
  const end = worldAt(solved, solved.endSeconds).objects.get("robot");
  assert.deepEqual(end.hands, { total: 2, free: 0, holding: ["turkey"] });
  assert.deepEqual(end.wearing, ["mitts"]);
});

test("(e) hands are finite: the replay and the audit call one predicate (physics.mjs capacityFails)", () => {
  // Planted: he takes the second ornament while the first is still in his
  // one free hand, holding the box lid in the other. The replay reads the
  // predicate at the move's moment, so it refuses first, in the audit's words.
  const lid = (s) => {
    s.inventory.props.push("lid"); s.plan.marks["the lid"] = [3.9, 3.4];
    s.machines.push({ name: "lid", owner: "lid", movers: ["robot"], means: "hands 1", states: ["on the box", "in his hand"], initial: "on the box", moves: ["on the box -> in his hand"], places: { "on the box": "the lid", "in his hand": { heldBy: "robot", hands: 1 } }, widths: { "on the box": 0.3, "in his hand": 0.3 } });
    s.events.splice(1, 0, { name: "he lifts the lid", actor: "robot", with: "she opens the oven carefully", law: "instant", moves: ["lid: on the box -> in his hand"] });
  };
  const both = (s) => { lid(s); named(s, "he picks up ornament 2").after = "he picks up ornament 1"; named(s, "he hangs ornament 1").after = "he picks up ornament 2"; };
  assertWorldError(story(twoRoomsStory, both), "director", "robot moves ornament 2 by 1 while holding ornament 1 in 1, lid in 1: 3 hands of 2; hands are finite");
  // The near miss: the lid in one hand, an ornament in the other, one at a time; the audit finds nothing.
  assert.deepEqual(auditStory(story(twoRoomsStory, lid)()), []);
});

test("purity: nothing the caller changes after solving reaches world(t), and world(t) is frozen through", () => {
  const s = twoRoomsStory();
  const solved = solve(s);
  const t = solved.events.get("he picks up ornament 1").endSeconds + 0.1;
  const before = JSON.stringify(worldAt(solved, t).objects.get("ornament 1"));
  const place = machineSpec(s, "ornament 1").places["in his hand"]; place.heldBy = "wife";
  named(s, "he picks up ornament 1").moves.length = 0;
  assert.equal(JSON.stringify(worldAt(solved, t).objects.get("ornament 1")), before);
  const w = worldAt(solved, t);
  for (const v of [w.objects.get("robot").hands, w.objects.get("robot").hands.holding, w.objects.get("robot").states, w.objects.get("counter").place, w.objects.get("counter").place.point, w.objects.get("ornament 1").place.position]) assert.ok(Object.isFrozen(v));
});
