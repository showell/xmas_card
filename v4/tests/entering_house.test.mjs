// Scene entering-house, the tree comes in (scenes/entering_house.mjs): its
// invariants. Each traces to the director (Steve 12-22, his notes and
// the console) or to a rule of the card (v4/README.md).
// The scene runs once; the sim itself stops the take on any collision
// indoors (world/solids_indoors.mjs), on the dog's eyes leaving his owner
// (actors/dog/neck.mjs), and on a retake (the cat on the
// armchair and the dog on his bed when the bow comes undone).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/entering_house.mjs";
import { throughTheArch, MARKS } from "../scenes/entering_house_marks.mjs";
import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { dist } from "../world/ground.mjs";
import { pointAt, tipAt } from "../props/tree.mjs";
import { hull as bowHull } from "../props/bow.mjs";
import { treeHull } from "../world/hulls.mjs";
import { slabs } from "../house/slabs.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { apart } from "../world/boxes.mjs";
import { lens } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { roomAt } from "../world/places.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE } from "../actors/wife/size.mjs";
import { rig } from "../world/robot_rig.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";

const take = run(scene), F = take.frames;
const when = (name) => F.findIndex((f, i) => i > 0 && F[i - 1] !== f && (f.events ?? []).some((e) => e.name === name));
const sameCamera = (a, b) => a.camera.position.every((v, i) => v === b.camera.position[i]);
// A body in the frame it was shot with: some of it, or (`whole`) head and feet both.
const inFrame = (f, n, top, whole = false) => { const a = f.actors[n], p = project(lens(f.camera), 1600, 900), y = a.y ?? 0;
  return [[a.x, y, a.z], [a.x, y + top, a.z]][whole ? "every" : "some"]((q) => { const s = p.project(q); return s && s.x >= 0 && s.x <= 1600 && s.y >= 0 && s.y <= 900; }); };
const inCameraRoom = (f, n) => roomAt([f.actors[n].x, f.actors[n].z]) === roomAt([f.camera.position[0], f.camera.position[2]]);

test("Steve: \"we just need to see the tree mostly outside the door\": at action, most of it is outdoors", () => {
  const tr = F[0].tree, base = pointAt(tr, 0), tip = tipAt(tr);
  assert.ok(base[2] > PLAN.F && tip[1] < PLAN.F, "the tree isn't through the doorway at action");
  assert.ok(PLAN.F - tip[1] > (base[2] - PLAN.F) * 1.2, "most of the tree is already indoors at action");
});

test("Steve: \"the camera starts in the southeast corner\": one set-up, no cut, in the living room's south-east corner", () => {
  for (const f of F) assert.ok(sameCamera(F[0], f), `the camera moves its tripod at ${f.t} s`);
  const C = F[0].camera.position, L = PLAN.living;
  assert.ok(L.x1 - C[0] < 0.6 && C[2] - L.z0 < 0.7, "the tripod isn't in the south-east corner");
});

test("Steve: \"always keep our guy in frame as well as the pets (once in scene)\": all of him every frame; each pet from the moment he is in the frame, in the room", () => {
  for (const f of F) assert.ok(inFrame(f, "husband", 1.8, true), `his head or feet are out of frame at ${f.t} s`);
  for (const [pet, top] of [["dog", 0.6], ["cat", 0.35]]) {
    const first = F.findIndex((f) => inCameraRoom(f, pet) && inFrame(f, pet, top));
    assert.ok(first >= 0, `the ${pet} is never in frame`);
    for (const f of F.slice(first)) assert.ok(inFrame(f, pet, top), `the ${pet} leaves the frame at ${f.t} s`);
  }
});

test("the cat waits till the tree is through the arch, and is up on the armchair before he lets go of it by the stand", () => {
  const go = F.findIndex((f) => f.actors.husband.step >= scene.cast.husband.steps.findIndex((s) => s.do === "sets it by the stand"));
  const up = when("the cat settles on the armchair"), cue = F.findIndex((f) => throughTheArch({ world: f }));
  assert.ok(up > 0 && up < go, "the cat isn't on the armchair before the tree is by the stand");
  const cat = (f) => [f.actors.cat.x, f.actors.cat.z];
  for (const f of F.slice(0, cue)) assert.ok(dist(cat(f), cat(F[0])) < 0.01, `the cat moves before the tree is all in, at ${f.t} s`);
});

// Her right hand, where it is drawn (world/robot_pose.mjs, world/robot_rig.mjs).
const herHand = (f) => { const o = f.actors.wife; return rig(o, robotPose("wife", o, SCALE), SCALE).arms[1].hand; };
test("Steve: \"when her hand touches the doorknob, she must still be in frame (including her actual hand)\": in frame, and seen through the arch", () => {
  const touch = when("she touches the knob");
  assert.ok(touch > 0, "her hand never touches the knob");
  const f = F[touch], h = herHand(f), C = f.camera.position, s = project(lens(f.camera), 1600, 900).project(h);
  assert.ok(s && s.x >= 0 && s.x <= 1600 && s.y >= 0 && s.y <= 900, "her hand is out of frame as it touches the knob");
  assert.ok(inFrame(f, "wife", 1.6, true), "she isn't all in frame as her hand touches the knob");
  // The lens's line to her hand crosses the hall's wall through the arch's opening.
  const t = (PLAN.living.x0 - C[0]) / (h[0] - C[0]), z = C[2] + t * (h[2] - C[2]), y = C[1] + t * (h[1] - C[1]);
  assert.ok(z > PLAN.F && z < PLAN.openings.arch.b && y < 2.3, "a wall hides her hand from the camera");
});

test("Steve: \"as soon as she actually pushes the door, the cameraman should tighten the focus to take her out of frame\": the push after the touch; her out of frame within 1.5 s; the door shut at cut", () => {
  const touch = when("she touches the knob"), push = when("she pushes the door");
  assert.ok(push >= touch && touch > 0, "she pushes before her hand is on the knob");
  const gone = F.findIndex((f, i) => i > push && !inFrame(f, "wife", 1.6));
  assert.ok(gone > 0 && F[gone].t - F[push].t <= 1.5, `she is still in frame ${gone > 0 ? (F[gone].t - F[push].t).toFixed(2) : "for ever"} s after her push`);
  assert.equal(F[F.length - 1].door.angle, 0, "the door is open at cut");
});

test("only after the bow is pulled does the tree spring open, and it ends open by the stand, the bag past its tip", () => {
  const bow = when("the bow comes undone");
  for (const f of F.slice(0, bow)) assert.equal(f.tree.sprungFor, undefined, `the tree is open before the bow is pulled, at ${f.t} s`);
  const last = F[F.length - 1], b = pointAt(last.tree, 0);
  assert.ok(last.tree.sprungFor > 0 && last.bag, "the tree hasn't sprung open at cut");
  // By the stand (his own stop: entering_house_marks.mjs byTheStand), and not quite up to it (Steve:
  // "he doesn't carry the tree quite so close to the stand").
  const off = dist([b[0], b[2]], SPOTS["the stand"]);
  assert.ok(MARKS.byTheStand(last.tree) && off > 1.25, `the tree's butt is ${off.toFixed(2)} m from the stand at cut`);
});

// Steve 12-23: "he actually needs to pull the bow from the tree (and lean down a bit to grab it)";
// "He tosses it aside onto the floor". (His hand on the bow as he takes it is in his reach, or the
// take stops: husband/routine_arms.mjs.)
test("Steve: \"he actually needs to pull the bow from the tree\": it comes off in his hand, and tossed aside it lies on the floor, clear of the tree", () => {
  const undone = when("the bow comes undone"), h = (f) => f.actors.husband;
  assert.ok(F.slice(0, undone).every((f) => !f.bow || f.bow.tied), "the bow is off the tree before it comes undone");
  assert.ok(F[undone].bow && !F[undone].bow.tied && F[undone].bow.flight === undefined, "the bow isn't off the tree in his hand as it comes undone");
  const flies = F.findIndex((f) => f.bow?.flight), last = F[F.length - 1], b = last.bow;
  assert.ok(flies > undone, "he never lets the bow go");
  assert.ok(b.flight === null && b.y === 0, "the bow isn't lying on the floor at cut");
  assert.ok(roomAt([b.x, b.z]) === "living room", "the bow isn't on the living room floor");
  const off = dist([b.x, b.z], [h(last).x, h(last).z]);
  assert.ok(off > 0.6 && off < 1.6, `the bow lies ${off.toFixed(2)} m from him: not tossed aside beside him`);
  assert.ok(treeHull(last.tree).every((p) => apart(p, bowHull(b))), "the bow lies on the open tree");
});

test("the dog flinches at the spring but never runs", () => {
  const bow = when("the bow comes undone"), d0 = F[bow].actors.dog;
  for (const f of F.slice(bow)) assert.ok(dist([f.actors.dog.x, f.actors.dog.z], [d0.x, d0.z]) < 0.3 && f.actors.dog.down, `the dog runs at ${f.t} s`);
});

// Every actor in the scene is painted, every frame: a test that only projects an actor's point
// can pass while the painter draws nothing (the wife indoors, 12-22, invisible yet "in frame").
test("every frame paints in the cover order, through the camera it was shot with, every actor among what it paints", () => {
  for (const f of F) {
    let order;
    assert.doesNotThrow(() => { order = paintOrderIndoors(f, lens(f.camera), 1600, 900); }, `at ${f.t} s`);
    const names = order.map((p) => p.name ?? "");
    for (const n of Object.keys(f.actors)) assert.ok(names.some((m) => m === n || m.startsWith(`${n}'s`) || m.startsWith(`${n} `)), `the ${n} isn't painted at ${f.t} s`);
  }
});

test("the living room's furniture stands clear of the walls and of each other", () => {
  const things = [...slabs(PLAN).map((b) => ({ name: b.name, pieces: [b.solid] })), ...PLAN.furniture.filter((p) => KINDS[p.kind].blocks).map((p) => ({ name: p.name, pieces: KINDS[p.kind].blocks(p).map((b) => b.solid) }))];
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    if (things[i].name.startsWith("wall") && things[j].name.startsWith("wall")) continue;
    for (const p of things[i].pieces) for (const q of things[j].pieces) assert.ok(apart(p, q), `${things[i].name} and ${things[j].name} overlap`);
  }
});
