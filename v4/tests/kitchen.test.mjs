// Scene kitchen, the turkey's call (scenes/kitchen.mjs): its invariants. Each
// traces to the director (Steve 12-23) or to a rule of the card (v4/README.md).
// The scene runs once; the sim itself stops the take on any collision
// indoors (world/solids_indoors.mjs) and on a retake (the cat's food in its
// bowl and the tin down when the timer buzzes; the oven shut when she calls).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/kitchen.mjs";
import { BOWLS, FEEDING } from "../scenes/kitchen_marks.mjs";
import { PLAN } from "../world/plan.mjs";
import { roomAt } from "../world/places.mjs";
import { rig } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE, HEIGHT } from "../actors/wife/size.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";
import { decoratingFor } from "../actors/husband/decorate/plays.mjs";
import { DECORATING } from "../scenes/decorating_marks.mjs";

const take = run(scene), F = take.frames;
const when = (name) => F.findIndex((f) => (f.events ?? []).some((e) => e.name === name));
const her = (f) => f.actors.wife;
// Her head's middle, as her rig draws it, and how big it is (her head's half breadth, metres).
const headOf = (f) => rig(her(f), robotPose("wife", her(f), SCALE), SCALE).headAt(0, 13, 0);
const HEAD = 0.15;

// (Her setup: from "action" till the oven is shut again. She then turns toward him, and calls
// him once he is done: tests/decorating.test.mjs.)
test("Steve: \"the kitchen setup has to be shorter than the amount of time that it takes him to put all ~10 ornaments on the tree\"", () => {
  const hung = decoratingFor(DECORATING).hung, each = (hung[hung.length - 1] - hung[0]) / (hung.length - 1), setup = F[when("she closes the oven")].t;
  assert.ok(setup < 10 * each, `her setup takes ${setup.toFixed(1)} s; ten ornaments, ${(10 * each).toFixed(1)} s`);
});

test("Steve: \"The scene starts with the dog's food bowl already on the counter ... she is in the process of walking from the fridge to the counter with cat food in her hand. The cat food bowl should already be on the counter\"", () => {
  const f = F[0], w = her(f), fridge = PLAN.fixtures.find((p) => p.kind === "fridge");
  assert.equal(roomAt([w.x, w.z]), "kitchen");
  assert.ok(w.speed > 0.5, "she isn't walking at action");
  // On her way: heading for her place at the counter, the fridge behind her.
  const ahead = [Math.sin(w.heading), Math.cos(w.heading)], to = [FEEDING.stance[0] - w.x, FEEDING.stance[1] - w.z], from = [w.x - fridge.at[0], w.z - fridge.at[1]];
  assert.ok((ahead[0] * to[0] + ahead[1] * to[1]) / Math.hypot(...to) > 0.95 && ahead[0] * from[0] + ahead[1] * from[1] > 0, "she isn't on her way from the fridge to the counter");
  assert.equal(f.bowls.dog.food, "kibble");
  assert.equal(f.bowls.cat.food, null);
  assert.ok(!f.tin.open && f.tin.at[1] > BOWLS.cat.at[1] + 0.05, "the tin isn't in her hand, shut");
});

test("Steve: \"She efficiently opens the cat food tin and plops it into the cat bowl\": open first, then the food in the cat's bowl; the tin and its lid set down, and later in the bin", () => {
  const opens = when("she opens the tin"), plops = when("the cat's food plops into its bowl");
  assert.ok(opens > 0 && plops > opens, "the food plops before the tin is open");
  for (const f of F.slice(0, plops)) assert.equal(f.bowls.cat.food, null, `the cat's bowl has food before it plops, at ${f.t} s`);
  const last = F[F.length - 1];
  assert.equal(last.bowls.cat.food, "cat food");
  assert.equal(last.bowls.dog.food, "kibble");
  // Set down open, then cleared up: in the bin.
  assert.ok(F.some((f) => f.tin?.open && !f.tin.flight && f.lid?.flat), "the tin and its lid are never set down");
  assert.ok(last.tin === null && last.lid === null, "the tin and its lid aren't in the bin");
});

test("Steve: \"She does not rush\": never faster than her walk", () => {
  for (const f of F) assert.ok(Math.abs(her(f).speed) <= 1.1 + 1e-9, `she hurries at ${f.t} s`);
});

test("Steve: \"She then hears the oven timer buzzer and carefully opens the oven and sees steam come out. She gently closes the oven\": in that order, the steam only once it is open", () => {
  const buzz = when("the oven timer buzzes"), quiet = when("she silences the timer"), opens = when("she opens the oven"), closes = when("she closes the oven");
  assert.ok(buzz > 0 && quiet > buzz && opens > quiet && closes > opens, "the oven's beats are out of order");
  for (const f of F.slice(0, opens)) assert.equal(f.steam.length, 0, `steam before the oven opens, at ${f.t} s`);
  assert.ok(Math.max(...F.map((f) => f.steam.length)) >= 15, "hardly any steam comes out");
  for (const f of F.slice(quiet + 1)) assert.ok(!f.oven.buzzing, `it buzzes on after she silences it, at ${f.t} s`);
});

// "carefully opens the oven" (and her beat in docs/story/characters.md: "so that she doesn't lean
// into the steam").
test("she never puts her face in the steam", () => {
  for (const f of F) {
    const h = headOf(f);
    for (const p of f.steam) assert.ok(Math.hypot(h[0] - p.x, h[1] - p.y, h[2] - p.z) > p.r + HEAD, `her head is in the steam at ${f.t} s`);
  }
});

test("Steve: she \"says 'Honey, please help me with the oven!'\", the oven shut, heard all through the house", () => {
  const calls = when("she calls him");
  assert.ok(calls > when("she closes the oven"), "she calls before the oven is shut");
  assert.equal(F[calls].oven.door, 0);
  assert.equal(F[calls].speech.words, "Honey, please help me with the oven!");
  assert.equal(F[calls].speech.by, "wife");
});

// Every frame paints, her among what it paints, through the camera it was shot with (the left half's).
test("every frame paints in the cover order, her whole in the picture", () => {
  for (const f of F) {
    const [W, H] = pane(f.camera);
    let order;
    assert.doesNotThrow(() => { order = paintOrderIndoors(f, lens(f.camera), W, H); }, `at ${f.t} s`);
    assert.ok(order.some((o) => o.name === "wife"), `she isn't painted at ${f.t} s`);
    // (The steam, coming out of the oven's mouth in front of its door, is painted over the door.)
    if (f.steam.length) { const at = (n) => order.findIndex((o) => o.name === n); assert.ok(at("steam") > at("oven door"), `the oven's door covers the steam at ${f.t} s`); }
    const P = project(lens(f.camera), W, H), w = her(f);
    for (const y of [0.05, HEIGHT]) { const q = P.project([w.x, y, w.z]); assert.ok(q && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H, `she isn't whole in the picture at ${f.t} s`); }
  }
});
