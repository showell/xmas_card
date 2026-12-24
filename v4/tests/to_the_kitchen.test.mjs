// Scene to-the-kitchen, the call answered (scenes/to_the_kitchen.mjs): its invariants, each traced
// to the director (Steve 12-24) or to a rule of the card (v4/README.md). The sim itself stops the
// take on any collision indoors (world/solids_indoors.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/to_the_kitchen.mjs";
import * as kitchen from "../scenes/kitchen.mjs";
import { atTheCut } from "../scenes/to_the_kitchen_continuity.mjs";
import { HER } from "../scenes/to_the_kitchen_marks.mjs";
import { CUT } from "../crew/editor.mjs";
import { ASPECT, aspectOf, lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { inPicture } from "../crew/in_picture.mjs";
import { pointsOf, withCamera } from "../crew/operator/subjects.mjs";
import { roomAt, crossesWall } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { headingTo, wrap, dist } from "../world/ground.mjs";

const take = run(scene), F = take.frames, cut = atTheCut();
const secs = (f) => f.t - F[0].t;
const RAD = Math.PI / 180;
// Is a subject in the picture, some of it (on the camera's side of the walls, for an actor)?
const shows = (f, n) => inPicture(f.camera, pointsOf(f, n));
const pet = (f, n) => withCamera(f, n) && shows(f, n);

// (No black at a join into a clip that doesn't fade in: tests/editor.test.mjs.)
test("Steve: \"the first scene where we don't have a fade\": the editor cuts straight from decorating", () => {
  assert.equal(CUT[CUT.indexOf(scene.name) - 1], "decorating");
  assert.equal(scene.fade, false);
});

test("it picks up exactly where decorating is cut, on its clock: him, the pets as they were (their directions too), the balls on the tree, the camera's aim", () => {
  const a = F[0], b = cut.room;
  assert.equal(a.t, b.t, "the clock jumps at the cut");
  for (const k of ["x", "z", "heading"]) assert.equal(a.actors.husband[k], b.actors.husband[k], `his ${k}`);
  assert.deepEqual(a.actors.husband.pose, b.actors.husband.pose);
  for (const n of ["dog", "cat"]) assert.deepEqual(a.actors[n], b.actors[n], n);
  assert.deepEqual(a.door, b.door);
  assert.deepEqual(a.ornaments, b.ornaments);
  assert.equal(a.camera.yaw, b.camera.yaw);
  assert.equal(a.camera.tilt, b.camera.tilt);
  assert.deepEqual(a.camera.position, b.camera.position);
});

test("Steve: \"the video editor goes back to full screen ... the cat and the armchair re-appear\": the whole frame, as tall as the half, and the cat in it", () => {
  const a = F[0].camera, b = cut.room.camera, tall = (c) => Math.tan((c.fov * RAD) / 2) * aspectOf(c);
  assert.equal(aspectOf(a), ASPECT);
  assert.ok(Math.abs(tall(a) - tall(b)) < 1e-9, "not as tall as the split's half");
  assert.ok(!pet(cut.room, "cat"), "the cat was in the split's half");
  assert.ok(pet(F[0], "cat"), "the cat isn't back in the picture");
});

test("Steve: \"the cat will be in the same place as before ... just watching harmlessly\": he stays put on the armchair's arm", () => {
  const c0 = F[0].actors.cat;
  for (const f of F) assert.ok(Math.hypot(f.actors.cat.x - c0.x, f.actors.cat.z - c0.z) < 1e-6 && f.actors.cat.y === c0.y, `the cat moved at ${secs(f).toFixed(2)} s`);
});

test("her directions go on from the split screen's frame, exactly as scene kitchen has them", () => {
  // (Scene kitchen shot on its own clock: her, frame for frame, from where she is at the cut.)
  const K = run(kitchen, { playback: true }).frames, her = (w) => ({ x: w.x, z: w.z, heading: w.heading, step: w.step, pose: w.pose });
  const n = K.findIndex((f) => JSON.stringify(her(f.actors.wife)) === JSON.stringify(her(F[0].actors.wife)));
  assert.ok(n > 0, "scene kitchen never has her as she is at the cut");
  for (let j = 0; j < F.length && n + j < K.length; j++) assert.deepEqual(her(F[j].actors.wife), her(K[n + j].actors.wife), `she isn't as scene kitchen has her at ${secs(F[j]).toFixed(2)} s`);
});

// "Pretty quickly": by this many seconds.
const QUICKLY = 2.5;
test("Steve: \"the cameraman pretty quickly tightens the focus on just our guy, taking the animals out of frame\"", () => {
  const passing = F.findIndex((f) => f.crew.operator.step > 0);
  for (const f of F.slice(0, passing)) if (secs(f) >= QUICKLY) for (const n of ["cat", "dog"]) assert.ok(!pet(f, n), `the ${n} is in the picture at ${secs(f).toFixed(2)} s`);
  // (Him: some of his corners, or his head, which is what shows when he is right by the lens.)
  const middle = (f) => ({ name: "his head", pts: [[f.actors.husband.x, 1.8, f.actors.husband.z]] });
  for (const f of F) if (secs(f) >= QUICKLY) assert.ok(shows(f, "husband") || shows(f, middle(f)), `he is out of the picture at ${secs(f).toFixed(2)} s`);
});

// Seeing his face: he faces the lens within this, radians.
const FACING = 1.0;
test("Steve: \"our cameraman tries to keep on the face of our guy for a second\": he comes toward the lens, his face in the picture", () => {
  const passing = F.findIndex((f) => f.crew.operator.step > 0);
  const faced = F.slice(0, passing).filter((f) => { const h = f.actors.husband, C = f.camera.position; return Math.abs(wrap(headingTo([h.x, h.z], [C[0], C[2]]) - h.heading)) < FACING; });
  assert.ok(faced.length * take.dt >= 1, `his face for ${(faced.length * take.dt).toFixed(2)} s`);
});

test("Steve: \"the cameraman kind of follows him through the hall into the kitchen, which means we see our guy from the back\"", () => {
  // (Up the hall, from a little past the arch till he turns for the kitchen's doorway.)
  const hall = F.filter((f) => roomAt([f.actors.husband.x, f.actors.husband.z]) === "hall" && f.actors.husband.z > 18.5 && f.actors.husband.z < PLAN.openings.kitchen.a - 0.3);
  assert.ok(hall.length > 0);
  for (const f of hall) {
    const h = f.actors.husband, C = f.camera.position;
    assert.equal(roomAt([C[0], C[2]]), "hall", `the camera isn't in the hall at ${secs(f).toFixed(2)} s`);
    assert.ok(Math.abs(wrap(headingTo([C[0], C[2]], [h.x, h.z]) - h.heading)) < Math.PI / 4, `not behind him at ${secs(f).toFixed(2)} s`);
  }
});

test("Steve: \"the camera man stays east of him as he leaves the room, even if that requires a brief step back\": he cuts the corner on the inside", () => {
  const room = F.filter((f) => roomAt([f.actors.husband.x, f.actors.husband.z]) === "living room");
  const near = room.reduce((a, f) => { const C = f.camera.position, h = f.actors.husband, d = dist([C[0], C[2]], [h.x, h.z]); return d < a.d ? { d, f } : a; }, { d: Infinity });
  assert.ok(near.f.camera.position[0] > near.f.actors.husband.x, "the camera is west of him as he goes by");
  assert.ok(near.d > 0.7, `he passes ${near.d.toFixed(2)} m from the lens`);
  for (const f of room) if (f.actors.husband.z < near.f.actors.husband.z + 1) assert.ok(f.camera.position[0] > f.actors.husband.x, `the camera crosses his way at ${secs(f).toFixed(2)} s`);
});

test("the camera in his hands goes only where a man can: through the openings, never into a wall or into him", () => {
  for (let i = 1; i < F.length; i++) {
    const p = F[i - 1].camera.position, q = F[i].camera.position, h = F[i].actors.husband;
    assert.ok(!crossesWall([p[0], p[2]], [q[0], q[2]], F[i].door.angle), `through a wall at ${secs(F[i]).toFixed(2)} s`);
    assert.ok(dist([q[0], q[2]], [h.x, h.z]) > 0.6, `into him at ${secs(F[i]).toFixed(2)} s`);
  }
});

// The shake, at most: degrees across and up and down, and metres up and down.
const MOST = { yaw: 1.2, tilt: 1.0, y: 0.03 };
test("Steve: \"the camera work will all of a sudden seem a little more shaky and urgent\": none on the tripod; in his hands, shaking, more as he hurries, but watchable", () => {
  assert.equal(F[0].camera.shake, undefined);
  const shook = F.filter((f) => f.camera.shake);
  assert.ok(shook.length > 0);
  for (const f of shook) {
    const s = f.camera.shake;
    assert.ok(Math.abs(s.yaw) <= MOST.yaw * RAD && Math.abs(s.tilt) <= MOST.tilt * RAD && Math.abs(s.y) <= MOST.y, `too much at ${secs(f).toFixed(2)} s`);
  }
  // How far it shook: standing still with it in his hands, and walking up the hall.
  const spread = (fs) => Math.max(...fs.map((f) => f.camera.shake.yaw)) - Math.min(...fs.map((f) => f.camera.shake.yaw));
  const still = (f) => { const i = F.indexOf(f), p = F[i - 1].camera.position; return p.every((v, j) => Math.abs(v - f.camera.position[j]) < 1e-9); };
  const lifted = shook.filter(still), walking = shook.filter((f) => f.actors.husband.z > 19 && f.actors.husband.z < 22);
  assert.ok(spread(walking) > 2 * spread(lifted), "it shakes no more walking than standing");
});

test("Steve: \"the husband is going to walk in some haste to the kitchen\": a brisk walk", () => {
  const top = Math.max(...F.map((f) => f.actors.husband.speed));
  assert.ok(top >= 1.6 && top <= 2.2, `his top speed ${top.toFixed(2)} m/s`);
});

test("Steve: \"you can cut as soon as he crosses into the kitchen and we see her with the mitts\": him in, her ready, in the picture, not hidden behind him", () => {
  const f = F[F.length - 1], h = f.actors.husband;
  assert.equal(roomAt([h.x, h.z]), "kitchen");
  assert.ok(f.mitts.every((m) => m.held), "the mitts aren't in her hands");
  assert.ok(scene.seen(f, HER), "she isn't in the picture, shins up");
  const P = project(lens(f.camera), ...pane(f.camera)), box = (pts) => { const q = pts.map((p) => P.project(p)); return [Math.min(...q.map((v) => v.x)), Math.max(...q.map((v) => v.x))]; };
  const her = box(HER.pts(f)), him = box(pointsOf(f, "husband")), over = Math.max(0, Math.min(her[1], him[1]) - Math.max(her[0], him[0]));
  assert.ok(over < 0.25 * (her[1] - her[0]), `he hides ${((100 * over) / (her[1] - her[0])).toFixed(0)}% of her`);
  // The cut comes soon after he's in: within a second and a half of his crossing the doorway.
  const inAt = F.findIndex((g) => roomAt([g.actors.husband.x, g.actors.husband.z]) === "kitchen");
  assert.ok((F.length - 1 - inAt) * take.dt <= 2.5, `cut ${((F.length - 1 - inAt) * take.dt).toFixed(2)} s after he's in`);
});
