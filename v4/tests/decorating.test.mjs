// Scene decorating, the first ornaments (scenes/decorating.mjs): its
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
import { lens } from "../crew/tripod.mjs";

const take = run(scene), F = take.frames;
const firsts = (name) => F.flatMap((f, i) => (i > 0 && (f.events ?? []).some((e) => e.name === name) ? [f.t] : []));
const held = (f) => (f.ornaments ?? []).find((o) => o.held);

test("Steve: \"let's get three ornaments on to the tree\": three taken from the box and hung, each where the director marked it", () => {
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
test("Steve: the dog's eyes \"follow the ornaments from hand to tree\", then his owner's face on the way back", () => {
  let since = 0, was = null;
  for (let i = 1; i < F.length; i++) {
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

test("Steve: \"keep the ornaments, tree, and three actors in frame\", once the camera has settled", () => {
  const settled = F.findIndex((f) => f.crew.operator.framed);
  assert.ok(settled >= 0 && settled * take.dt < 1, "the camera hasn't framed them within the fade in");
  for (const f of F.slice(settled)) assert.ok(f.crew.operator.framed, `something he keeps is out of frame at ${f.t} s`);
});

test("every frame is painted in the cover order", () => {
  for (const f of F) paintOrderIndoors(f, lens(f.camera), 1600, 900);
});
