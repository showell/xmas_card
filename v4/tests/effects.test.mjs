// The loop names no object (world/sim.mjs): a scene lists the effects its
// objects take (world/effects.mjs), and a decision carrying one it doesn't
// list stops the take at once rather than being dropped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/truck_arrival.mjs";

test("truck-arrival without the truck's `drive`: his first decision stops the take", () => {
  const { drive, ...rest } = scene.effects;
  assert.throws(() => run({ ...scene, effects: rest }), /decision has `drive`, an effect the scene doesn't list, at 0 s/);
});
