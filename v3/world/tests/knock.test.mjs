// The knocked ornament's law (roles.md, set and props 8): a fall under
// gravity, bounces with a coefficient of restitution, and a roll solved
// backward to rest exactly at its spot. Each rule is proven by a planted
// error beside a near miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { BRANCH_HEIGHT_METRES, buildLaw, GRAVITY_METRES_PER_SECOND2, KNOCK_MAX_METRES_PER_SECOND } from "../laws.mjs";
import { worldAt } from "../snapshot.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec } from "./helpers.mjs";

const close = (actual, expected, within = 1e-9) => assert.ok(Math.abs(actual - expected) < within, `${actual} isn't ${expected}`);
const knock = (to) => buildLaw("knock", { from: [0, 0], heightMetres: BRANCH_HEIGHT_METRES["high branches"], to });

test("the cling is the first floor contact, after a fall under gravity", () => {
  const law = knock([2, 0]);
  const fallSeconds = Math.sqrt((2 * 1.6) / GRAVITY_METRES_PER_SECOND2);
  close(law.marks["#cling"], fallSeconds);
  const at = (s) => law.at(s / law.lengthSeconds);
  close(at(0).heightMetres, 1.6);
  assert.ok(at(fallSeconds - 1e-3).heightMetres > 0, "still falling just before the cling");
  close(at(fallSeconds).heightMetres, 0, 1e-6);
  // It bounces: off the floor again a little after the cling, lower than it fell.
  const bounceTop = at(fallSeconds + 0.1).heightMetres;
  assert.ok(bounceTop > 0 && bounceTop < 1.6, `a bounce, got ${bounceTop}`);
});

test("the roll is solved backward, so the motion ends exactly at the rest spot", () => {
  const law = knock([2, 1]);
  close(law.at(1).point[0], 2); close(law.at(1).point[1], 1);
  close(law.marks["#rest"], law.lengthSeconds);
  // Any moment on its own, the same every time; never past the rest spot.
  assert.deepEqual(law.at(0.7), law.at(0.7));
  for (let u = 0; u <= 1; u += 0.05) assert.ok(Math.hypot(...law.at(u).point) <= Math.hypot(2, 1) + 1e-9);
  // It slows to rest: the last step is shorter than a mid-roll step.
  const step = (u) => Math.hypot(law.at(u + 0.01).point[0] - law.at(u).point[0], law.at(u + 0.01).point[1] - law.at(u).point[1]);
  assert.ok(step(0.98) < step(0.6));
});

test("a rest spot a knock can't reach is refused, with the speed it needs", () => {
  assert.throws(() => knock([5, 0]), (e) => /can't reach its rest spot 5\.000 m away: it needs \d\.\d{3} m\/s along the floor, more than a knock gives \(1\.5 m\/s\)/.test(e.message));
  // The near miss: 2 m away, within a knock's speed.
  assert.ok(knock([2, 0]).speedMetresPerSecond <= KNOCK_MAX_METRES_PER_SECOND);
});

// The two-rooms story with ornament 1 knocked from its branch to the dog's paws.
function knocked(change) {
  const s = twoRoomsStory();
  const o = machineSpec(s, "ornament 1");
  delete o.means; delete o.final;
  o.states.push("knocked off", "at the dog's paws");
  o.moves = [{ move: "in the box -> in his hand -> hung high", means: "hands 1" }, { move: "hung high -> knocked off -> at the dog's paws", means: "gravity" }];
  Object.assign(o.places, { "knocked off": "high on the tree", "at the dog's paws": "dog's paws" });
  s.plan.marks["dog's paws"] = [3, 3.6];
  s.events.push({ name: "it falls and rolls", actor: "robot", after: "he hangs ornament 2", law: "knock", args: { from: "high on the tree", height: "high branches", to: "dog's paws" },
    moves: [{ move: "ornament 1: hung high -> knocked off", at: "start" }, { move: "ornament 1: knocked off -> at the dog's paws", at: "#rest" }] });
  change(s);
  const world = buildStory(s);
  return solveStory(world, s.events, buildFloorPlan(world, s.plan));
}

test("a knock in a story: world(t) follows the law, and the ornament rests at the paws", () => {
  const solved = knocked(() => {});
  const ev = solved.events.get("it falls and rolls");
  const cling = worldAt(solved, ev.startSeconds + ev.law.marks["#cling"] - 0.05).objects.get("ornament 1").place;
  assert.ok(cling.heightMetres > 0 && cling.heightMetres < 1.6);
  assert.equal(solved.stateAt("ornament 1", ev.endSeconds - 1e-6), "knocked off");
  assert.deepEqual(worldAt(solved, ev.endSeconds).objects.get("ornament 1").place, { room: "living room", point: [3, 3.6] });
  // Just before its rest, the law has it within a hair of the paws, on the floor.
  const last = worldAt(solved, ev.endSeconds - 1e-6).objects.get("ornament 1").place;
  close(last.point[0], 3, 1e-6); close(last.point[1], 3.6, 1e-6); assert.equal(last.heightMetres, 0);
});

test("a knock names marks and a branch, on a floor plan", () => {
  assertWorldError(() => knocked((s) => { s.events.at(-1).args.height = "the top"; }), "director", "its knock falls from a branch (high branches, low branches)");
  assertWorldError(() => knocked((s) => { s.events.at(-1).args.to = "the porch"; }), "director", 'its knock\'s to names "the porch"');
  assertWorldError(() => knocked((s) => { s.plan.marks["dog's paws"] = [0.2, 0.2]; }), "director", "can't reach its rest spot");
});
