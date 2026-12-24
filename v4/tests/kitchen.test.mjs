// Scene kitchen, the turkey's call (scenes/kitchen.mjs): its invariants. Each
// traces to the director (Steve 12-23) or to a rule of the card (v4/README.md).
// The scene runs once; the sim itself stops the take on any collision
// indoors (world/solids_indoors.mjs) and on a retake (the cat's food in its
// bowl and the tin down when the timer buzzes; the oven shut when she calls).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/kitchen.mjs";
import { FEEDING } from "../scenes/kitchen_marks.mjs";
import { roomAt } from "../world/places.mjs";
import { rig, armsOf } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE, HEIGHT } from "../actors/wife/size.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";
import { decoratingFor } from "../actors/husband/decorate/plays.mjs";
import { handleAt } from "../furniture/fridge.mjs";
import { FRIDGE } from "../house/fridge_door.mjs";
import { inHand } from "../props/tin.mjs";
import { inside } from "../props/bowl.mjs";
import { sayingTime } from "../actors/wife/calls.mjs";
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

// Her hands as her rig draws them, [left, right].
const handsOf = (f) => armsOf(her(f), robotPose("wife", her(f), SCALE), SCALE).map((a) => a.hand);
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= d;
// (A hand on a thing: within 2 cm of where it holds it.)
const ON = 0.02;

test("Steve: \"have the scene start with her left hand on the fridge handle and the fridge slightly ajar (open enough so light peeks out but not open enough that we need detail for the inside). She should have the cat tin in her right hand\"", () => {
  const f = F[0], w = her(f), [left, right] = handsOf(f);
  assert.equal(roomAt([w.x, w.z]), "kitchen");
  // Slightly ajar: open, its edge out from the fridge's front by less than a hand's breadth (15 cm).
  assert.ok(f.fridge.door > 0 && 0.75 * Math.sin(f.fridge.door) < 0.15, `the fridge isn't slightly ajar: ${f.fridge.door} rad`);
  assert.ok(near(left, handleAt(FRIDGE, f.fridge.door, FEEDING.door.grip), ON), "her left hand isn't on the fridge's handle");
  assert.ok(near(f.tin.at, inHand(right), ON) && !f.tin.open, "the tin, shut, isn't in her right hand");
  // (The pets' bowls already on the counter, the dog's filled: Steve 12-23.)
  assert.equal(f.bowls.dog.food, "kibble");
  assert.equal(f.bowls.cat.food, null);
});

test("Steve: \"Somewhat fluidly she should shut the fridge with her left hand while she swings her right hand so that the tin is above the bowl\": one move, where she stands, the door shut by her hand on its handle, the tin over the bowl as it shuts", () => {
  const shut = when("she shuts the fridge"), bowl = inside(F[0].bowls.cat), from = (f) => Math.hypot(f.tin.at[0] - bowl[0], f.tin.at[2] - bowl[2]);
  assert.ok(shut > 0, "she never shuts the fridge");
  for (let i = 1; i <= shut; i++) {
    const f = F[i], was = F[i - 1];
    assert.ok(f.fridge.door < was.fridge.door || f.fridge.door === 0, `the door stops short at ${f.t} s`);
    assert.ok(from(f) < from(was), `the tin stops short of the bowl at ${f.t} s`);
    assert.ok(near(handsOf(f)[0], handleAt(FRIDGE, f.fridge.door, FEEDING.door.grip), ON), `her left hand is off the handle at ${f.t} s`);
    assert.ok(Math.hypot(her(f).x - her(F[0]).x, her(f).z - her(F[0]).z) < 0.01, `she steps at ${f.t} s`);
  }
  assert.equal(F[shut].fridge.door, 0);
  assert.ok(from(F[shut]) < F[0].bowls.cat.radius && F[shut].tin.at[1] > bowl[1], "the tin isn't over the bowl as the door shuts");
  for (const f of F.slice(shut)) assert.equal(f.fridge.door, 0, `the fridge opens again at ${f.t} s`);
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

test("Steve: she calls \"Honey, please come help me take the turkey out of the oven!\", the oven shut, heard all through the house", () => {
  const calls = when("she calls him");
  assert.ok(calls > when("she closes the oven"), "she calls before the oven is shut");
  assert.equal(F[calls].oven.door, 0);
  assert.equal(F[calls].speech.words, "Honey, please come help me take the turkey out of the oven!");
  assert.equal(F[calls].speech.by, "wife");
});

test("Steve: she calls through her hands, a megaphone: all the while she says it, both hands cupped round her mouth, one to each side of it", () => {
  const calls = when("she calls him"), done = calls + Math.floor(sayingTime(scene.WORDS) / take.dt);
  for (const f of F.slice(calls, done + 1)) {
    const R = rig(her(f), robotPose("wife", her(f), SCALE), SCALE);
    // (Her mouth: where draw/robot/head.mjs draws it, on the front of her face.)
    const mouth = R.headAt(12.5, 12.5, 0), right = [Math.cos(her(f).heading), -Math.sin(her(f).heading)];
    for (const [i, arm] of R.arms.entries()) {
      const h = arm.hand, side = (h[0] - mouth[0]) * right[0] + (h[2] - mouth[2]) * right[1];
      assert.ok(Math.abs(h[1] - mouth[1]) < 0.05, `her ${i ? "right" : "left"} hand is ${(h[1] - mouth[1]).toFixed(2)} m off her mouth's height at ${f.t} s`);
      assert.ok(Math.hypot(h[0] - mouth[0], h[2] - mouth[2]) < 0.12 && Math.sign(side) === (i ? 1 : -1), `her ${i ? "right" : "left"} hand isn't round her mouth at ${f.t} s`);
    }
  }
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
