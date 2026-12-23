// Scene decorating, the twelve ornaments and the split screen (scenes/decorating.mjs): its
// invariants. Each traces to the director (Steve 12-23) or to a rule of
// the card (v4/README.md). The scene runs once; the sim itself stops the
// take on any collision indoors (world/solids_indoors.mjs) and on the dog's
// eyes leaving what he watches (actors/dog/neck.mjs), and his plan stops it
// past the director's 4 s an ornament (actors/husband/decorate/routine.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/decorating.mjs";
import { DECORATING, CAT_ON } from "../scenes/decorating_marks.mjs";
import { aimAt } from "../actors/dog/neck.mjs";
import { ownerFace } from "../actors/dog/owner.mjs";
import { wrap } from "../world/ground.mjs";
import { rig } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { hungFrom } from "../props/ornament.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";
import { SPLIT } from "../scenes/decorating.mjs";
import { CALL } from "../scenes/kitchen.mjs";
import { SPOTS } from "../world/places.mjs";
import { headingTo, wrap as wrapTurn } from "../world/ground.mjs";

const take = run(scene), F = take.frames;
const firsts = (name) => F.flatMap((f, i) => (i > 0 && (f.events ?? []).some((e) => e.name === name) ? [f.t] : []));
const held = (f) => (f.ornaments ?? []).find((o) => o.held);

test("Steve: \"he puts 12 ornaments on the tree\": twelve taken from the box and hung, each where the director marked it", () => {
  assert.equal(DECORATING.takes.length, 12);
  const takes = firsts("he takes an ornament"), hung = firsts("the ornament is hung");
  assert.equal(hung.length, DECORATING.takes.length);
  takes.forEach((t, k) => assert.ok(t < hung[k] && (k === 0 || hung[k - 1] < t), `ornament ${k + 1} isn't taken, then hung, in turn`));
  const end = F[F.length - 1].ornaments;
  DECORATING.hangs.forEach((h, k) => { const o = end.find((x) => x.i === DECORATING.takes[k]); assert.ok(o && !o.held && o.at.every((v, j) => Math.abs(v - h[j]) < 1e-9), `ornament ${k + 1} isn't where it goes`); });
});

test("Steve: \"at most 4s per ornament\": from one hung to the next, never more than 4 s", () => {
  const hung = firsts("the ornament is hung");
  for (let k = 1; k < hung.length; k++) assert.ok(hung[k] - hung[k - 1] <= DECORATING.most + 1e-9, `${(hung[k] - hung[k - 1]).toFixed(2)} s between ornaments ${k} and ${k + 1}`);
});

test("a ball in his hand is at his hand, by its hook, every frame he holds it", () => {
  for (const f of F) {
    const o = held(f);
    if (!o) continue;
    const h = f.actors.husband, hand = rig(h, robotPose("husband", h, SCALE), SCALE).arms[1].hand, at = hungFrom(hand);
    assert.ok(Math.hypot(...at.map((v, j) => v - o.at[j])) < 0.02, `at ${f.t} s the ball is off his hand by ${Math.hypot(...at.map((v, j) => v - o.at[j])).toFixed(3)} m`);
  }
});

// His neck turns at most so fast (neck.mjs NECK.rate): after his eyes are given somewhere new, this long to get there, seconds.
// He looks where he perceives it: where it was in the frame before (README, The frame).
const CATCH_UP = 0.5;
test("Steve: the dog's eyes \"follow the ornaments from hand to tree\", then his owner's face on the way back, till her call", () => {
  let since = 0, was = null;
  const called = F.findIndex((f) => (f.actors.dog.heardSoFar ?? []).includes(CALL));
  for (let i = 1; i < (called < 0 ? F.length : called); i++) {
    const f = F[i], seen = F[i - 1], d = f.actors.dog, o = held(seen), lingering = (seen.ornaments ?? []).find((x) => !x.held && f.t - x.hungAt < 0.4);
    const what = o ? `ball ${o.i}` : lingering ? `ball ${lingering.i}` : "his owner";
    if (what !== was) { was = what; since = f.t; }
    if (f.t - since < CATCH_UP) continue;
    const p = o ? o.at : lingering ? lingering.at : ownerFace(d, { world: seen }), want = aimAt(d, p);
    assert.ok(Math.abs(wrap(d.gaze.heading - want.heading)) < 0.12, `at ${f.t} s the dog isn't looking at ${what}`);
  }
});

test("the pets stay put, their eyes doing the work: the dog lying, the cat on the armchair's arm", () => {
  for (const f of F) {
    assert.ok(f.actors.dog.down && f.actors.dog.posture === "lying", `the dog is up at ${f.t} s`);
    assert.ok(Math.abs(f.actors.cat.y - CAT_ON.y) < 1e-9 && !f.actors.cat.flight, `the cat is off the arm at ${f.t} s`);
  }
});

const split = F.findIndex((f) => (f.events ?? []).some((e) => e.name === SPLIT));
const hungAt = F.flatMap((f, i) => (i > 0 && (f.events ?? []).some((e) => e.name === "the ornament is hung") ? [i] : []));

test("Steve: \"keep the ornaments, tree, and three actors in frame\", once the camera has settled, till the split screen", () => {
  const settled = F.findIndex((f) => f.crew.operator.framed);
  assert.ok(settled >= 0 && settled * take.dt < 1, "the camera hasn't framed them within the fade in");
  for (const f of F.slice(settled, split + 1)) assert.ok(f.crew.operator.framed, `something he keeps is out of frame at ${f.t} s`);
});

test("Steve: the split screen comes \"after the second ornament is placed and he has stepped back toward the ornament box\", and the camera reframes for its half", () => {
  assert.ok(split > hungAt[1] && split < hungAt[2], "the split's cue isn't between the second ornament and the third");
  const h = (i) => F[i].actors.husband, box = DECORATING.box.at;
  assert.ok(Math.hypot(h(split).x - box[0], h(split).z - box[1]) < Math.hypot(h(hungAt[1]).x - box[0], h(hungAt[1]).z - box[1]), "he hasn't stepped back toward the box");
  assert.equal(F[split].camera.aspect ?? 9 / 16, 9 / 16);
  for (const f of F.slice(split + 2)) assert.equal(f.camera.aspect, 9 / 8, `the camera isn't framed for the half at ${f.t} s`);
});

// Steve 12-23: "Add an assertion that when the third ornament gets placed on the tree, we must see our
// guy and the dog, but not the cat. We actually want the viewer to focus on the kitchen a bit when it
// is first introduced."
test("Steve: \"when the third ornament gets placed on the tree, we must see our guy and the dog, but not the cat\"", () => {
  const f = F[hungAt[2]], P = project(lens(f.camera), ...pane(f.camera));
  const seen = (p) => { const q = P.project(p); return q !== null && q.x >= 0 && q.x <= P.W && q.y >= 0 && q.y <= P.H; };
  for (const n of ["husband", "dog"]) assert.ok(pointsOf(f, n).every(seen), `we don't see all of the ${n}`);
  assert.ok(!pointsOf(f, "cat").some(seen), "we see the cat");
});

test("every frame is painted in the cover order, through its camera's frame (a half, once split)", () => {
  for (const f of F) paintOrderIndoors(f, lens(f.camera), ...pane(f.camera));
});

// The story (docs/story/characters.md): "he hangs the eleventh, steps back satisfied, and only then
// does the turkey call come"; Steve 12-23: "Her annoucement is a cue for the husband actor to start
// turning toward the living room entrance near the front door. He should react relatively quickly
// but not rushed."
test("her call from the kitchen comes after he has hung the twelfth, and he turns toward the arch by the front door, quickly but not rushed", () => {
  const heardAt = F.findIndex((f) => (f.actors.husband.heardSoFar ?? []).includes(CALL));
  assert.ok(heardAt > hungAt[11], "he hears her call before the twelfth ornament is hung");
  const h0 = F[heardAt].actors.husband.heading, turning = F.findIndex((f, i) => i > heardAt && Math.abs(wrapTurn(f.actors.husband.heading - h0)) > 0.02);
  const react = (turning - heardAt) * take.dt;
  assert.ok(react >= 0.3 && react <= 1.0, `he starts turning ${react.toFixed(2)} s after he hears her`);
  const end = F[F.length - 1].actors.husband, want = headingTo([end.x, end.z], SPOTS["arch, front end"]);
  assert.ok(Math.abs(wrapTurn(end.heading - want)) < 0.06, "he doesn't end facing the arch");
  for (const f of F.slice(heardAt)) assert.ok(Math.abs(f.actors.husband.speed) < 0.05, `he hurries off at ${f.t} s`);
});
