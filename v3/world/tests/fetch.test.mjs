// The dog's one good deed (characters.md, the dog 5; roles.md, set and
// props 3, "Every prop move has a means"): his shy ends when the last
// ornament comes to rest, he fetches the one resting furthest from the
// tree's foot in his mouth, sets it down there, and lies down on no
// ornament. Each rule is proven by a planted error beside a near miss that
// passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { furthestResting, lyingSpotFails } from "../queries.mjs";
import { sampleReaction } from "../reactions.mjs";
import { checkRestNear, worldAt } from "../snapshot.mjs";
import { strikeStory } from "./strike_story.mjs";
import { assertWorldError, buildStory, machineSpec, moveSpec } from "./helpers.mjs";

const FETCH = "he fetches the furthest", SET_DOWN = "he sets it down", LIE_DOWN = "he lies down, resigned";

// The strike story with the dog's deed: each knocked ornament may be
// fetched (which one is the query's), and the dog moves one prop at most.
function deedStory() {
  const s = strikeStory();
  s.inventory.means.dog = { mouth: { holdsUpToMetres: 0.12 } };
  s.inventory.propMovesAtMost = { dog: 2 };
  for (const n of [1, 2]) {
    const o = machineSpec(s, `ornament ${n}`);
    o.states.push("in his mouth", "at the tree's foot");
    o.moves.push({ move: "on the floor -> in his mouth -> at the tree's foot", movers: ["dog"], means: "mouth" });
    Object.assign(o.places, { "in his mouth": { heldBy: "dog", mouth: true }, "at the tree's foot": "the tree's foot" });
    Object.assign(o.widths, { "in his mouth": 0.08, "at the tree's foot": 0.08 });
  }
  // The foot of the tree: by the stand's corner, on the room's side.
  s.plan.marks["the tree's foot"] = [4.4, 4.3];
  s.events.push(
    { name: FETCH, actor: "dog", after: "the dog shies", law: "fetch", args: { among: "high ones", furthestFrom: "the tree's foot" },
      moves: [{ move: "high ones: on the floor -> in his mouth", at: "#take" }] },
    { name: SET_DOWN, actor: "dog", after: FETCH, law: "set down", moves: ["high ones: in his mouth -> at the tree's foot"] },
    { name: LIE_DOWN, actor: "dog", after: SET_DOWN, law: "lie down", args: { near: "the tree's foot" } },
  );
  return s;
}
const build = (s) => buildStory(s);
const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };
const deed = (change = () => {}) => { const s = deedStory(); change(s); return solve(s); };
const atThePaws = { group: "high ones", actor: "dog", why: "the knocked ornaments end at the dog's paws (C3, F)" };

test("the shy ends as the last ornament comes to rest", () => {
  const solved = deed();
  const tumbles = ["ornament 1 tumbles", "ornament 2 tumbles"].map((n) => solved.events.get(n).endSeconds);
  assert.equal(solved.events.get("the dog shies").endSeconds, Math.max(...tumbles));
  // Planted: he shies from what never tumbles, or starts after the last has rested.
  assertWorldError(() => deed((s) => { s.groups.doors = ["oven door"]; s.events.find((e) => e.name === "the dog shies").args.awayFrom = "doors"; }), "director", 'shies from "doors" until the last of it comes to rest, but none of it tumbles');
  assertWorldError(() => deed((s) => { const shy = s.events.find((e) => e.name === "the dog shies"); delete shy.with; shy.after = "ornament 2 tumbles"; }), "director", 'when the last of "high ones" has already come to rest');
  assertWorldError(() => deed((s) => { s.events.find((e) => e.name === "the dog shies").args.untilSeconds = 9; }), "director", 'unknown field "untilSeconds"');
});

test("he fetches the one resting furthest from the tree's foot, from where the shy left him", () => {
  const solved = deed();
  assert.equal(solved.choices.get(FETCH), "ornament 2");
  assert.equal(solved.choices.get(SET_DOWN), "ornament 2");
  const fetch = solved.events.get(FETCH), shyEnd = solved.reactions.get("the dog shies").points.at(-1);
  assert.deepEqual(fetch.law.path.points, [shyEnd, solved.events.get("ornament 2 tumbles").law.restPoint, [4.4, 4.3]]);
  // In his mouth it goes where he goes; set down, it lies at the tree's foot.
  const carrying = worldAt(solved, fetch.startSeconds + fetch.law.marks["#take"] + 0.5);
  assert.deepEqual(carrying.objects.get("ornament 2").holder, { actor: "dog", mouth: true });
  assert.deepEqual(carrying.objects.get("ornament 2").place.point, carrying.objects.get("dog").place.point);
  assert.deepEqual(carrying.objects.get("dog").hands, { total: 0, free: 0, holding: ["ornament 2"] });
  assert.equal(solved.stateAt("ornament 2", solved.endSeconds), "at the tree's foot");
  assert.equal(solved.stateAt("ornament 1", solved.endSeconds), "on the floor");
  // No jump from the shy into the fetch.
  const before = worldAt(solved, fetch.startSeconds - 1e-6).objects.get("dog").place.point;
  assert.deepEqual(before, sampleReaction(solved.reactions.get("the dog shies"), fetch.startSeconds - 1e-6).point);
  assert.ok(Math.hypot(before[0] - shyEnd[0], before[1] - shyEnd[1]) < 1e-9);
});

test("which ornament is a query: moving the tree's mark changes the one fetched", () => {
  const solved = deed((s) => { s.plan.marks["the tree's foot"] = [1.5, 3.2]; });
  assert.equal(solved.choices.get(FETCH), "ornament 1");
  assertWorldError(() => deed((s) => { s.events.find((e) => e.name === FETCH).args.furthestFrom = "nowhere"; }), "director", 'fetches furthest from "nowhere", which isn\'t a mark');
  // The near miss: a mark of the plan.
  assert.equal(deed().choices.get(FETCH), "ornament 2");
});

test("a tie in the fetch goes to the first in the group's order", () => {
  const a = { machine: "ornament 1", point: [1, 0] }, b = { machine: "ornament 2", point: [-1, 0] };
  assert.equal(furthestResting([a, b], [0, 0]).machine, "ornament 1");
  assert.equal(furthestResting([b, a], [0, 0]).machine, "ornament 2");
  // The near miss: a hair further wins.
  assert.equal(furthestResting([a, { ...b, point: [-1.001, 0] }], [0, 0]).machine, "ornament 2");
});

test("the dog moves a prop only by mouth, and only into his mouth and out of it", () => {
  build(deedStory());
  assertWorldError(() => build((() => { const s = deedStory(); machineSpec(s, "oven door").moves.push({ move: "banged open -> shut", movers: ["dog"], means: "mouth" }); return s; })()), "set and props",
    "is by mouth, but it takes oven door neither into a mouth nor out of one");
  assertWorldError(() => build((() => { const s = deedStory(); moveSpec(s, "ornament 1", "on the floor -> in his mouth -> at the tree's foot").means = "hands 1"; return s; })()), "set and props", "is by hands 1, but dog has no hands");
  assertWorldError(() => build((() => { const s = deedStory(); machineSpec(s, "ornament 1").widths["in his mouth"] = 0.2; return s; })()), "set and props", "the mouth holds up to 0.12 m; a mouth holds one small prop");
  assertWorldError(() => build((() => { const s = deedStory(); delete s.inventory.means.dog; return s; })()), "set and props", "is by mouth, but dog has no mouth");
});

test("his mouth holds one prop, and he moves one prop in the whole story", () => {
  const second = (setDownFirst) => (s) => {
    const lie = s.events.pop();
    if (!setDownFirst) s.events.pop();
    s.events.push(
      { name: "he fetches another", actor: "dog", after: setDownFirst ? SET_DOWN : FETCH, law: "fetch", args: { among: "high ones", furthestFrom: "the tree's foot" },
        moves: [{ move: "high ones: on the floor -> in his mouth", at: "#take" }] },
      { name: "he sets that down", actor: "dog", after: "he fetches another", law: "set down", moves: ["high ones: in his mouth -> at the tree's foot"] },
      { ...lie, after: "he sets that down" },
    );
  };
  assertWorldError(() => deed(second(false)), "director", "dog has ornament 2 and ornament 1 in its mouth; a mouth holds one prop");
  assertWorldError(() => deed(second(true)), "director", "dog makes 4 prop moves in the story");
  // Planted: the cap left out. A mouth's limit is part of the inventory, so
  // a story can't lift it to certify two fetches.
  assertWorldError(() => deed((s) => { second(true)(s); delete s.inventory.propMovesAtMost; }), "set and props", "dog has a mouth among its means, so its cap on the prop moves it makes is part of the inventory");
  // Planted: the same ornament picked up again from the tree's foot counts too (moves, not props).
  const again = (s) => {
    for (const n of [1, 2]) machineSpec(s, `ornament ${n}`).moves.push({ move: "at the tree's foot -> in his mouth", movers: ["dog"], means: "mouth" });
    const lie = s.events.pop();
    s.events.push({ name: "he picks it up again", actor: "dog", after: SET_DOWN, law: "pause", args: { pause: "a beat" }, moves: ["ornament 2: at the tree's foot -> in his mouth"] }, { ...lie, after: "he picks it up again" });

  };
  // His mouth acts only through the deed's queries, so a plain event can't pick it up again.
  assertWorldError(() => deed(again), "director", 'is by mouth, so it is made only by a fetch or a set-down event, whose query chooses the prop; "he picks it up again" is a pause event');
  // The near miss: the fetch and the set-down alone are his two.
  deed();
});

test("he sets it down where he stands", () => {
  assertWorldError(() => deed((s) => { machineSpec(s, "ornament 2").places["at the tree's foot"] = "the box"; }), "director", "a prop set down from a mouth lands where he stands");
  assertWorldError(() => deed((s) => { s.events = s.events.filter((e) => e.name !== FETCH); s.events.find((e) => e.name === SET_DOWN).after = "the dog shies"; }), "director", "dog sets down what he fetched, but no fetch of his comes before it");
  // Planted: set down by mouth into a resting state, a teleport back to where it rolled.
  const backToRest = (s) => { for (const n of [1, 2]) machineSpec(s, `ornament ${n}`).moves.push({ move: "in his mouth -> on the floor", movers: ["dog"], means: "mouth" }); s.events.find((e) => e.name === SET_DOWN).moves = ["high ones: in his mouth -> on the floor"]; s.events.pop(); };
  assertWorldError(() => deed(backToRest), "director", "1.54 m from ornament 2 where the move puts it");
  // Planted: he takes one in his mouth from where the shy left him, not where it lies.
  const fromAfar = (s) => { s.events = s.events.filter((e) => ![FETCH, SET_DOWN, LIE_DOWN].includes(e.name)); s.events.push({ name: "he grabs", actor: "dog", after: "the dog shies", law: "pause", args: { pause: "a beat" }, moves: ["ornament 1: on the floor -> in his mouth"] }); };
  assertWorldError(() => deed(fromAfar), "director", 'is by mouth, so it is made only by a fetch or a set-down event, whose query chooses the prop; "he grabs" is a pause event');
  // Planted: a fetch that names the other ornament outright, bypassing the query.
  assertWorldError(() => deed((s) => { s.events.find((e) => e.name === FETCH).moves = [{ move: "ornament 1: on the floor -> in his mouth", at: "#take" }]; }), "director", "names ornament 1 outright, but a fetch event's moves name the group");
  // The near miss: as written, he sets it down where he stands.
  deed();
});

test("he lies down near the tree on no ornament, and the knocked ones end at his paws", () => {
  const solved = deed();
  const lie = solved.events.get(LIE_DOWN), spot = lie.law.path.points.at(-1);
  const end = worldAt(solved, solved.endSeconds);
  assert.deepEqual(end.objects.get("dog").place.point, spot);
  const clear = { room: solved.plan.rooms.get("living room"), solids: solved.plan.solids,
    ornaments: ["ornament 1", "ornament 2"].map((m) => ({ machine: m, point: end.objects.get(m).place.point, radius: 0.04 })) };
  assert.equal(lyingSpotFails(spot, clear), null);
  // Planted: a spot on ornament 1, and one on the stand.
  assert.match(lyingSpotFails(end.objects.get("ornament 1").place.point, clear), /lies on ornament 1/);
  assert.match(lyingSpotFails([5, 5], clear), /lies on the tree stand/);
  // The outcome, unaimed: every knocked ornament within reach of his paws.
  checkRestNear(solved, atThePaws);
  // Planted: no clear spot near the tree (an ornament as wide as the room), and clear of no group.
  assertWorldError(() => deed((s) => { machineSpec(s, "ornament 1").widths["on the floor"] = 8; }), "director", `finds no spot near "the tree's foot" where dog lies on no prop`);
  // Planted: the story can't choose what he lies clear of.
  assertWorldError(() => deed((s) => { s.events.find((e) => e.name === LIE_DOWN).args.clearOf = "high ones"; }), "director", 'unknown field "clearOf"');
});
test("the fetch waits for the last rest", () => {
  // Planted: no shy, and he sets off once the first has rested, while the second still rolls.
  const early = (s) => { s.plan.marks["the tree's foot"] = [1.5, 3.2]; s.events = s.events.filter((e) => e.name !== "the dog shies"); s.events.find((e) => e.name === FETCH).after = "ornament 1 tumbles"; };
  assertWorldError(() => deed(early), "director", 'but "ornament 2 tumbles" comes to rest only at');
  // The near miss: after the second's rest.
  deed((s) => { early(s); s.events.find((e) => e.name === FETCH).after = "ornament 2 tumbles"; });
});
test("he lies clear of every prop on the floor, not only the knocked ones: the query and the audit read one list", () => {
  const spot = deed().events.get(LIE_DOWN).law.path.points.at(-1);
  // A toy on the floor right where he would lie: the query moves him off it.
  const toy = (s) => {
    s.inventory.props.push("toy"); s.plan.marks["the toy"] = [spot[0], spot[1]];
    s.machines.push({ name: "toy", owner: "toy", movers: ["robot"], means: "hands 1", states: ["on the floor", "in his hand"], initial: "on the floor", moves: ["on the floor -> in his hand"],
      places: { "on the floor": "the toy", "in his hand": { heldBy: "robot", hands: 1 } }, widths: { "on the floor": 0.2, "in his hand": 0.2 } });
  };
  const moved = deed(toy).events.get(LIE_DOWN).law.path.points.at(-1);
  assert.ok(Math.hypot(moved[0] - spot[0], moved[1] - spot[1]) >= 0.35 + 0.1 - 1e-9, `he lies at ${moved}, on the toy at ${spot}`);
  // The near miss: with no toy, he lies on that spot.
  assert.deepEqual(deed().events.get(LIE_DOWN).law.path.points.at(-1), spot);
});
