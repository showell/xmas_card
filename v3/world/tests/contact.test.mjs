// Contact and continuity (physics.mjs, checked by audit.mjs): a body moves a prop only within its
// reach, and a prop goes only where its holder, a physics law's path, or
// nothing takes it. Fixtures are solid. Each rule is proven by a planted
// error beside a near miss that passes.

import { test } from "node:test";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { strikeStory } from "./strike_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const named = (s, n) => s.events.find((e) => e.name === n);
const story = (make, change) => () => { const s = make(); change(s); return solve(s); };
const beat = { law: "pause", args: { pause: "a beat" } };

test("a hand reaches the prop where it is and where it goes, from where its mover stands", () => {
  // Planted: from the kitchen, he takes a third ornament out of the box in the living room.
  const third = (after) => (s) => {
    s.inventory.props.push("ornament 3");
    s.machines.push({ ...JSON.parse(JSON.stringify(machineSpec(s, "ornament 1"))), name: "ornament 3", owner: "ornament 3" });
    s.events.push({ name: "he takes ornament 3", actor: "robot", after, ...beat, moves: ["ornament 3: in the box -> in his hand"] },
      { name: "he hangs ornament 3", actor: "robot", after: "he takes ornament 3", ...beat, moves: ["ornament 3: in his hand -> hung high"] });
  };
  assertWorldError(story(twoRoomsStory, third("he bangs the oven open")), "director", "ornament 3: in the box -> in his hand is by hands 1, but robot stands at [13.40, 2.80], 9.62 m from ornament 3 where it is");
  // The near miss: the same, by the tree, before he walks off.
  story(twoRoomsStory, (s) => { third("he hangs ornament 2")(s); named(s, "she calls him").after = "he hangs ornament 3"; })();
  // Planted: he hangs it from the far side of the room (the tree out of reach).
  assertWorldError(story(twoRoomsStory, (s) => { s.plan.marks["high on the tree"] = [5.9, 5.9]; }), "director", "where the move puts it");
});

test("the cat's paw reaches from the tree, not from the armchair", () => {
  assertWorldError(story(strikeStory, (s) => { s.events = s.events.filter((e) => e.name !== "the cat runs up the tree"); named(s, "he swats ornament 1").after = "he hangs ornament 2"; }), "director", "is by paw, but cat stands at [1.00, 4.30]");
  story(strikeStory, () => {})();
});

test("a door is reached at its opening, an enclosure at its box", () => {
  // Planted: she opens the oven from the counter, 2.2 m off.
  assertWorldError(story(twoRoomsStory, (s) => { machineSpec(s, "wife place").places["in the kitchen"] = "at the counter"; }), "director", "oven door: shut -> opened carefully is by hands 1, but wife stands at [11.00, 4.50]");
  story(twoRoomsStory, () => {})();
});

test("a prop comes to rest only at the end of its tumble", () => {
  // Planted: it drops to rest by gravity in a pause, with no tumble.
  const drop = (s) => {
    s.events = s.events.filter((e) => !["ornament 1 tumbles", "ornament 2 tumbles", "the dog shies"].includes(e.name));
    s.events.push({ name: "it drops", actor: "cat", of: "he swats ornament 1", after: "he swats ornament 1", ...beat, moves: ["ornament 1: knocked off -> on the floor"] });
  };
  assertWorldError(story(strikeStory, drop), "director", 'ornament 1 is "on the floor", resting where a tumble stopped, but no tumble carries it there');
  // Planted: a prop starts at rest.
  assertWorldError(story(strikeStory, (s) => { machineSpec(s, "ornament 1").initial = "on the floor"; s.events = s.events.filter((e) => !/ornament 1|the dog/.test(e.name)); }), "set and props", 'machine ornament 1: starts "on the floor", resting where a tumble stopped');
  // The near miss: its tumble carries it there.
  story(strikeStory, () => {})();
});

test("a tumble starts where its prop is, and carries it alone", () => {
  assertWorldError(story(strikeStory, (s) => { named(s, "ornament 1 tumbles").args.from = "by the oven"; }), "director", 'names a "from", but a tumble starts where its prop is');
  // Planted: the swat lands at its end, after the tumble has started.
  assertWorldError(story(strikeStory, (s) => { named(s, "he swats ornament 1").moves[0].at = "end"; }), "director", "while physics carries a prop, nothing else moves it");
  assertWorldError(story(strikeStory, (s) => { named(s, "ornament 1 tumbles").moves.push("ornament 2: knocked off -> on the floor"); }), "director", "a tumble carries one prop, by one move to rest, got 2 moves");
  // Planted: the robot snatches it mid-air and lets it go again, every state
  // in order, so only the carry itself is broken.
  const snatch = (s) => {
    machineSpec(s, "ornament 1").moves.push({ move: "knocked off <-> in his hand", movers: ["robot"], means: "hands 1" });
    s.events.push({ name: "he grabs at it", actor: "robot", with: "he swats ornament 1", plus: "a beat", law: "instant", moves: ["ornament 1: knocked off -> in his hand"] },
      { name: "he lets it go", actor: "robot", with: "he grabs at it", plus: "a beat", law: "instant", moves: ["ornament 1: in his hand -> knocked off"] });
  };
  assertWorldError(story(strikeStory, snatch), "director", '"he grabs at it" moves ornament 1 (ornament 1: knocked off -> in his hand) while "ornament 1 tumbles" carries it');
});

test("physics moves a prop only along a law's path, or leaves it where it is", () => {
  const slip = (mark) => (s) => {
    const o = machineSpec(s, "ornament 1");
    o.states.push("slipped"); o.places.slipped = mark; o.widths.slipped = 0.08;
    delete o.movers; delete o.means;
    o.moves = [{ move: "in the box -> in his hand -> hung high", movers: ["robot"], means: "hands 1" }, { move: "hung high -> slipped", movers: ["robot"], means: "gravity" }];
    s.events.push({ name: "it slips", actor: "robot", of: "he hangs ornament 2", after: "he hangs ornament 2", law: "instant", moves: ["ornament 1: hung high -> slipped"] });
    delete o.final;
  };
  assertWorldError(story(twoRoomsStory, slip("the box")), "director", "ornament 1: hung high -> slipped is by gravity, but it would carry ornament 1 from [5.00, 4.40, 1.60] to [3.80, 3.40, 0.00] along no law's path");
  // The near miss: it slips on its branch, staying where it hangs.
  story(twoRoomsStory, slip("high on the tree"))();
});

test("fixtures are solid: no tumble and no path enters one", () => {
  const behind = (s) => { s.plan.marks["behind the tree"] = [5, 5.9]; named(s, "ornament 1 tumbles").args.toward = "behind the tree"; };
  assertWorldError(story(strikeStory, behind), "director", "falls into the tree stand at [4.94, 5.10], 0.33 m up");
  const through = (s) => { Object.assign(s.plan.marks, { "before the stand": [4.2, 5], "past the stand": [5.8, 5], "by the arch": [5.8, 3] }); named(s, "he walks to the kitchen").args.to = ["before the stand", "past the stand", "by the arch", "hall middle", "by the oven"]; };
  assertWorldError(story(twoRoomsStory, through), "director", "its path runs through the tree stand; solids are solid");
  // The near miss: round the stand's corner, touching no inside.
  story(twoRoomsStory, (s) => { s.plan.marks["by the corner"] = [4.5, 4.5]; named(s, "he walks to the kitchen").args.to = ["by the corner", "hall middle", "by the oven"]; })();
});
