// Scene the-oven, his haste at the oven (scenes/the_oven.mjs): its invariants, each traced to the
// director (Steve 12-24) or to a rule of the card (v4/README.md). The sim itself stops the take on any
// collision indoors (world/solids_indoors.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/the_oven.mjs";
import * as kitchen from "../scenes/kitchen.mjs";
import { CUT } from "../crew/editor.mjs";
import { inPicture } from "../crew/in_picture.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";
import { headingTo, wrap, dist } from "../world/ground.mjs";
import { roomAt } from "../world/places.mjs";
import { TRIPOD } from "../scenes/kitchen_marks.mjs";

const F = run(scene).frames, K = run(kitchen).frames;
const when = (name) => F.findIndex((f) => (f.events ?? []).some((e) => e.name === name));
const opens = when("he opens the oven"), recoils = when("he recoils");
// How far an actor's facing is turned from the camera's line to him: 0, his back to us; pi, his face.
const turned = (f, n) => { const a = f.actors[n], C = f.camera.position; return Math.abs(wrap(a.heading - headingTo([C[0], C[2]], [a.x, a.z]))); };
const shows = (f, n) => inPicture(f.camera, pointsOf(f, n), true);
const RAD = Math.PI / 180;

test("Steve: \"We will do a fade cut\" after to-the-kitchen, \"they should be in roughly the same place\"", () => {
  assert.equal(CUT[CUT.indexOf(scene.name) - 1], "to-the-kitchen");
  assert.notEqual(scene.fade, false);
  const k = K[K.length - 1].actors.wife, w = F[0].actors.wife, h = F[0].actors.husband;
  assert.ok(dist([k.x, k.z], [w.x, w.z]) < 1, "she is more than a metre from where scene kitchen left her");
  assert.notEqual(roomAt([h.x, h.z]), "kitchen", "he is in already");
  assert.ok(F[0].mitts.every((m) => m.held), "the mitts aren't in her hands");
});

test("Steve: \"We want the camera in the same SW corner as the earlier split-screen shot\"", () => {
  for (const f of F) assert.deepEqual(f.camera.position, TRIPOD);
});

test("Steve: \"He will open the oven at a wider angle than she had opened the oven and with a greater lean down toward the oven\"", () => {
  const widest = (G) => Math.max(...G.map((f) => f.oven.door)), deepest = (G, n) => Math.max(...G.map((f) => f.actors[n].pose.lean ?? 0));
  assert.ok(widest(F) > 2 * widest(K), `he opens it ${widest(F).toFixed(2)} rad, she ${widest(K).toFixed(2)}`);
  assert.ok(deepest(F, "husband") > deepest(K, "wife"), `he leans ${deepest(F, "husband").toFixed(2)} rad, she ${deepest(K, "wife").toFixed(2)}`);
});

test("he opens it with his bare hands, and \"a bunch of steam will come out, and he will recoil\", only once it is at his face", () => {
  assert.ok(opens > 0 && recoils > opens, "no opening, then a recoil");
  assert.ok(F[recoils].mitts.every((m) => m.held), "a mitt left her hands");
  assert.ok(Math.max(...F.slice(opens, recoils + 1).map((f) => f.steam.length)) >= 30, "hardly any steam");
  assert.ok(F[recoils - 1].steam.length > 0, "he recoils from no steam");
});

test("Steve: \"For most of the scene we don't really need to see his face ... seeing him from the back\"; the recoil \"allows us to see his face\"", () => {
  for (const f of F.slice(when("he comes in") + 30, recoils)) assert.ok(turned(f, "husband") < 90 * RAD, `his face to us at ${f.t.toFixed(2)} s`);
  const last = F[F.length - 1];
  assert.ok(turned(last, "husband") > 110 * RAD, `his face isn't to us after the recoil (${(turned(last, "husband") / RAD).toFixed(0)} degrees)`);
  for (const i of [opens, recoils, F.length - 1]) assert.ok(shows(F[i], "husband"), `he is out of the picture at ${F[i].t.toFixed(2)} s`);
});

test("Steve: \"She will see his impatience and back away slightly\"; \"We will see the wife's face mostly in profile\"", () => {
  const start = F[0].actors.wife, moved = F.findIndex((f) => dist([f.actors.wife.x, f.actors.wife.z], [start.x, start.z]) > 0.05);
  assert.ok(moved > when("he comes in"), "she moves before he comes in");
  const back = F[moved].actors.wife;
  assert.ok(back.speed < 0, "she doesn't back away");
  // (Backing off as he opens it; once she has, and turned to him, to the end.)
  const off = (f) => dist([f.actors.wife.x, f.actors.wife.z], [start.x, start.z]);
  assert.ok(off(F[opens]) > 0.25, `she has backed off only ${off(F[opens]).toFixed(2)} m as he opens it`);
  const done = F.findIndex((f) => f.actors.wife.step >= 1);
  assert.ok(done > 0, "she never faces him");
  for (const f of F.slice(done)) { const a = turned(f, "wife"); assert.ok(a > 60 * RAD && a < 120 * RAD, `she isn't in profile at ${f.t.toFixed(2)} s (${(a / RAD).toFixed(0)} degrees)`); }
  for (const f of F.slice(done)) assert.ok(shows(f, "wife"), `she is out of the picture at ${f.t.toFixed(2)} s`);
});
