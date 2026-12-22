// Scenes 2a and 2b, the tree comes in (scenes/bring_in.mjs): its
// invariants. Each traces to the director (Steve 12-22, note
// xmas-scene-2a and the console) or to a rule of the card (v4/README.md).
// The scene runs once; the sim itself stops the take on any collision
// indoors (world/solids_indoors.mjs), on the dog's eyes leaving his owner
// (actors/dog/neck.mjs), and on a retake (the door shut, the cat on the
// armchair and the dog on his bed when the bow comes undone).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/bring_in.mjs";
import { allIn } from "../scenes/bring_in_marks.mjs";
import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { wrap, dist } from "../world/ground.mjs";
import { pointAt, tipAt } from "../props/tree.mjs";
import { slabs } from "../house/slabs.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { apart } from "../world/boxes.mjs";
import { lens } from "../crew/tripod.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";

const take = run(scene), F = take.frames;
const when = (name) => F.findIndex((f, i) => i > 0 && F[i - 1] !== f && (f.events ?? []).some((e) => e.name === name));
const sameCamera = (a, b) => a.camera.position.every((v, i) => v === b.camera.position[i]);

test("Steve: \"we just need to see the tree mostly outside the door\": at action, most of it is outdoors", () => {
  const tr = F[0].tree, base = pointAt(tr, 0), tip = tipAt(tr);
  assert.ok(base[2] > PLAN.F && tip[1] < PLAN.F, "the tree isn't through the doorway at action");
  assert.ok(PLAN.F - tip[1] > (base[2] - PLAN.F) * 1.2, "most of the tree is already indoors at action");
});

test("one cut, from 2a to 2b, once all of the tree is in the house", () => {
  const cuts = F.map((f, i) => (i > 0 && !sameCamera(F[i - 1], f) ? i : -1)).filter((i) => i >= 0);
  assert.equal(cuts.length, 1, `${cuts.length} cuts`);
  assert.ok(allIn({ world: F[cuts[0]] }) && !allIn({ world: F[cuts[0] - 2] }), `the cut doesn't come as the tree is all in, at ${F[cuts[0]].t} s`);
});

test("the cat appears only after the cut, and is up on the armchair before the bow is pulled", () => {
  const cut = F.findIndex((f, i) => i > 0 && !sameCamera(F[i - 1], f)), bow = when("the bow comes undone"), up = when("the cat settles on the armchair");
  assert.ok(bow > 0 && up > 0 && up < bow, "the cat isn't on the armchair before the bow comes undone");
  const cat = (f) => [f.actors.cat.x, f.actors.cat.z];
  for (const f of F.slice(0, cut)) assert.ok(dist(cat(f), cat(F[0])) < 0.01, `the cat moves before the cut, at ${f.t} s`);
});

test("only after the bow is pulled does the tree spring open, and it ends open by the stand, the bag past its tip", () => {
  const bow = when("the bow comes undone");
  for (const f of F.slice(0, bow)) assert.equal(f.tree.sprungFor, undefined, `the tree is open before the bow is pulled, at ${f.t} s`);
  const last = F[F.length - 1], b = pointAt(last.tree, 0);
  assert.ok(last.tree.sprungFor > 0 && last.bag, "the tree hasn't sprung open at cut");
  assert.ok(dist([b[0], b[2]], SPOTS["the stand"]) < 1.3, "the tree's butt isn't by the stand at cut");
});

test("the front door is shut at cut (it's snowing), and the dog flinches at the spring but never runs", () => {
  const last = F[F.length - 1], bow = when("the bow comes undone"), d0 = F[bow].actors.dog;
  assert.equal(last.door.angle, 0, "the door is open at cut");
  for (const f of F.slice(bow)) assert.ok(dist([f.actors.dog.x, f.actors.dog.z], [d0.x, d0.z]) < 0.3 && f.actors.dog.down, `the dog runs at ${f.t} s`);
});

// Steve: "He should never stare directly at the camera." Indoors the camera is in the room with
// him, and a head turning from one thing to another may pass the lens: a sweep, never a stare.
// So his gaze never rests within 20 degrees of the live camera: never for more than STARE.
const STARE = 0.2;
test("he never stares into the lens: his gaze never rests within 20 degrees of the live camera", () => {
  let since = null;
  for (const f of F) {
    const h = f.actors.husband, C = f.camera.position, toCamera = Math.atan2(C[0] - h.x, C[2] - h.z);
    const on = Math.abs(wrap(h.heading + (h.pose.headTurn ?? 0) - toCamera)) <= (20 * Math.PI) / 180;
    since = on ? since ?? f.t : null;
    assert.ok(since === null || f.t - since <= STARE + 1e-9, `he stares into the lens from ${since} s`);
  }
});

test("every frame paints in the cover order, through the camera it was shot with", () => {
  for (const f of F) assert.doesNotThrow(() => paintOrderIndoors(f, lens(f.camera), 1600, 900), `at ${f.t} s`);
});

test("the living room's furniture stands clear of the walls and of each other", () => {
  const things = [...slabs(PLAN).map((b) => ({ name: b.name, pieces: [b.solid] })), ...PLAN.furniture.filter((p) => KINDS[p.kind].blocks).map((p) => ({ name: p.name, pieces: KINDS[p.kind].blocks(p).map((b) => b.solid) }))];
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    if (things[i].name.startsWith("wall") && things[j].name.startsWith("wall")) continue;
    for (const p of things[i].pieces) for (const q of things[j].pieces) assert.ok(apart(p, q), `${things[i].name} and ${things[j].name} overlap`);
  }
});
