// Retakes (world/sim.mjs): at each event, what should already have
// happened; one that fails stops the take, naming the event and what was
// expected. Scene truck-arrival as called passes them (every test that runs it says
// so); here it is played with the dog held back, and with a retake at an
// event that never comes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/truck_arrival.mjs";

test("the dog held back eight seconds: he isn't on his mark when the tree is off the truck, and the director calls a retake", () => {
  const [out, ...rest] = scene.cast.dog.steps;
  const late = { ...scene, cast: { ...scene.cast, dog: { ...scene.cast.dog, steps: [{ ...out, react: 8 }, ...rest] } } };
  assert.throws(() => run(late), /Cut! Re-take: at "the tree is off the truck" \([\d.]+ s\), the dog lies on his mark/);
});

test("an event with retakes that never happens stops the take", () => {
  const never = { ...scene, retakes: { ...scene.retakes, "the moon rises": [{ expect: "nothing", holds: () => true }] } };
  assert.throws(() => run(never), /Cut! Re-take: "the moon rises" never happened/);
});
