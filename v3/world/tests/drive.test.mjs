// A drive (laws.mjs): a vehicle's own pace, eased in and out, not a gait and
// not scaled by mood, driven only at the wheel; the audit lets its driver go
// at its top speed. And the chest, a worn spot for a body with hands (his
// chest hatch). Each rule is proven by a planted error beside a near miss
// that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { DRIVE_METRES_PER_SECOND } from "../laws.mjs";
import { worldAt } from "../snapshot.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory } from "./helpers.mjs";

const solve = (s) => { const world = buildStory(s); return solveStory(world, s.events, buildFloorPlan(world, s.plan)); };

// He drives a cart from the tree through the arch to the hall, and parks it.
function cartStory(change = () => {}) {
  const s = twoRoomsStory();
  s.inventory.props.push("cart");
  s.plan.marks["the cart parked"] = [7.5, 3.6];
  s.machines.push({ name: "cart", owner: "cart", movers: ["robot"], means: "hands 2", states: ["at the wheel", "parked"], initial: "at the wheel",
    moves: ["at the wheel -> parked"], places: { "at the wheel": { heldBy: "robot", hands: 2 }, "parked": "the cart parked" }, widths: { "at the wheel": 1.0, "parked": 1.0 } });
  s.events = [{ name: "he drives to the hall", actor: "robot", at: 0, law: "drive", args: { to: ["hall middle"] }, moves: ["robot place: in the living room -> in the hall", "cart: at the wheel -> parked"] }];
  change(s);
  return s;
}

test("a drive goes at its own pace, eased, whatever his mood", () => {
  const solved = solve(cartStory()), drive = solved.events.get("he drives to the hall");
  // His mood is resourceful (1.25), but a drive keeps its pace.
  const metres = Math.hypot(7.5 - 4.5, 3 - 3.7);
  assert.ok(Math.abs(drive.endSeconds - metres / DRIVE_METRES_PER_SECOND) < 1e-9);
  // Eased: slow off the mark, fastest mid-way, faster than any walker (the
  // audit's 4 m/s), and the audit lets it by.
  const at = (u) => worldAt(solved, drive.startSeconds + u * (drive.endSeconds - drive.startSeconds)).objects.get("robot").place.point;
  const speed = (u, du) => Math.hypot(at(u + du)[0] - at(u)[0], at(u + du)[1] - at(u)[1]) / (du * (drive.endSeconds - drive.startSeconds));
  assert.ok(speed(0, 0.01) < 0.1 * speed(0.495, 0.01));
  assert.ok(speed(0.495, 0.01) > 4 && speed(0.495, 0.01) <= 1.5 * DRIVE_METRES_PER_SECOND + 1e-6);
  assert.equal(worldAt(solved, drive.endSeconds).objects.get("cart").place.point.join(), "7.5,3.6");
});

test("only a driver drives: at the wheel, in both hands", () => {
  // Planted: the cart starts parked, so he drives with empty hands.
  assertWorldError(() => solve(cartStory((s) => { s.machines.at(-1).initial = "parked"; s.events[0].moves.pop(); })), "director", "drives, but holds no vehicle in both hands at the wheel");
  // The near miss: the same path walked, at his walk (slower, and scaled by his mood).
  const walked = solve(cartStory((s) => { s.machines.at(-1).initial = "parked"; s.events[0].moves.pop(); s.events[0].law = "walk"; }));
  assert.ok(walked.endSeconds > 3 * solve(cartStory()).endSeconds);
});

test("the chest is a worn spot for a body with hands: his chest hatch", () => {
  const hatch = (wearer) => (s) => {
    s.inventory.props.push("scissors");
    s.machines.push({ name: "scissors", owner: "scissors", movers: ["robot"], means: "hands 1", states: ["in the hatch", "in his hand"], initial: "in the hatch",
      moves: ["in the hatch -> in his hand"], places: { "in the hatch": { wornBy: wearer, at: "chest" }, "in his hand": { heldBy: "robot", hands: 1 } }, widths: { "in the hatch": 0.2, "in his hand": 0.2 } });
    s.events.push({ name: "he takes the scissors out", actor: "robot", after: "he drives to the hall", law: "pause", args: { pause: "a beat" }, moves: ["scissors: in the hatch -> in his hand"] });
  };
  const solved = solve(cartStory(hatch("robot")));
  assert.deepEqual(worldAt(solved, 0).objects.get("scissors").place.position, [4.5, 3.7, 1.2]);
  assert.deepEqual(worldAt(solved, solved.endSeconds).objects.get("scissors").holder, { actor: "robot", hands: 1 });
  // Planted: the dog wears it on his chest; he has no hands, and so no hatch.
  assertWorldError(() => solve(cartStory(hatch("dog"))), "set and props", "worn on dog's chest, but dog has no hands");
});
