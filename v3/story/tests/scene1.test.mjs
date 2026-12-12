// Scene 1 solves on the card's world, with the physics audit passing, and
// ends where scene 2 starts: the bagged tree in his arms just inside the
// shut front door, the dog fled into the hall, the scissors left on the lawn.

import { test } from "node:test";
import assert from "node:assert/strict";
import { auditStory } from "../../world/audit.mjs";
import { worldAt } from "../../world/snapshot.mjs";
import { beatSheet } from "../tools/beats.mjs";

const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

test("scene 1 solves, and the physics audit passes", async () => {
  const { solved, text } = await beatSheet("1");
  assert.ok(solved, text);
  assert.deepEqual(auditStory(solved), []);
  assert.match(text, /SOLVED: .* the physics audit: passes/);
  const end = worldAt(solved, solved.endSeconds).objects;
  const state = (machine) => solved.stateAt(machine, solved.endSeconds);
  assert.equal(state("front door"), "shut behind him");
  assert.equal(state("tree"), "carried in");
  assert.equal(state("robot place"), "in the hall");
  assert.equal(state("dog place"), "in the hall");
  assert.equal(state("scissors"), "on the lawn");
  // The bag and the rope ride the tree in his arms.
  assert.deepEqual(end.get("rope").carrier, { prop: "tree", at: [0, 0, 0] });
  assert.ok(near(end.get("bag").place.position, end.get("tree").place.position));
});

test("the tree rides in the truck's bed as it pulls in, and is lifted from there", async () => {
  const { solved } = await beatSheet("1");
  const drive = solved.events.get("the truck pulls in");
  // Mid-drive, the bed is 2.8 m behind his wheel, wherever it heads.
  const mid = worldAt(solved, (drive.startSeconds + drive.endSeconds) / 2).objects;
  const wheel = mid.get("truck").place.position, bed = mid.get("tree").place.position;
  assert.ok(Math.abs(Math.hypot(bed[0] - wheel[0], bed[1] - wheel[1]) - 2.8) < 1e-9);
  // Parked, nose north: the bed at its tailgate end.
  const parked = worldAt(solved, drive.endSeconds).objects;
  assert.ok(near(parked.get("tree").place.position, [3.1, 10.8, 0.55]));
});
