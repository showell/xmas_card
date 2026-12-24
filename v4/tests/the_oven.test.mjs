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
import * as toTheKitchen from "../scenes/to_the_kitchen.mjs";
import { openingOf } from "../actors/husband.mjs";
import { OPENING } from "../scenes/the_oven_marks.mjs";
import { STARTLE } from "../actors/husband/opens_oven.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { DT } from "../world/clock.mjs";

const F = run(scene).frames, K = run(kitchen).frames, T = run(toTheKitchen).frames;
const when = (name) => F.findIndex((f) => (f.events ?? []).some((e) => e.name === name));
const opens = when("he opens the oven"), recoils = when("he recoils");
// How far an actor's facing is turned from the camera's line to him: 0, his back to us; pi, his face.
const turned = (f, n) => { const a = f.actors[n], C = f.camera.position; return Math.abs(wrap(a.heading - headingTo([C[0], C[2]], [a.x, a.z]))); };
const shows = (f, n) => inPicture(f.camera, pointsOf(f, n), true);
const RAD = Math.PI / 180;

test("Steve: \"We will do a fade cut\" after to-the-kitchen, \"they should be in roughly the same place\"", () => {
  assert.equal(CUT[CUT.indexOf(scene.name) - 1], "to-the-kitchen");
  assert.notEqual(scene.fade, false);
  const k = K[K.length - 1].actors.wife, w = F[0].actors.wife, h = F[0].actors.husband, was = T[T.length - 1].actors.husband;
  assert.ok(dist([k.x, k.z], [w.x, w.z]) < 1, "she is more than a metre from where scene kitchen left her");
  assert.equal(roomAt([h.x, h.z]), "kitchen", "he isn't in the kitchen");
  assert.ok(dist([h.x, h.z], [was.x, was.z]) < 0.5, "he is more than half a metre from where to-the-kitchen left him");
});

test("Steve: \"You can skip forward in time, but you don't want to go back in time\": he is no further from the oven than to-the-kitchen left him", () => {
  const away = (a) => OVEN.at[1] - a.z, h = F[0].actors.husband, was = T[T.length - 1].actors.husband;
  assert.ok(away(h) <= away(was) + 1e-9, `he starts ${away(h).toFixed(2)} m from the oven, having got to ${away(was).toFixed(2)} m`);
  assert.ok(F[0].mitts.every((m) => m.held), "the mitts aren't in her hands");
});

test("Steve: \"We want the camera in the same SW corner as the earlier split-screen shot\"", () => {
  for (const f of F) assert.deepEqual(f.camera.position, TRIPOD);
});

test("Steve: \"He opens at a slightly wider angle than she does\", \"with a greater lean down toward the oven\"", () => {
  const widest = (G) => Math.max(...G.map((f) => f.oven.door)), deepest = (G, n) => Math.max(...G.map((f) => f.actors[n].pose.lean ?? 0));
  assert.ok(widest(F) > widest(K) && widest(F) < 1.5 * widest(K), `he opens it ${widest(F).toFixed(2)} rad, she ${widest(K).toFixed(2)}`);
  assert.ok(deepest(F, "husband") > deepest(K, "wife"), `he leans ${deepest(F, "husband").toFixed(2)} rad, she ${deepest(K, "wife").toFixed(2)}`);
});

test("he opens it with his bare hands; \"we need just enough time for the steam to actually hit his face and startle him\"", () => {
  assert.ok(opens > 0 && recoils > opens, "no opening, then a recoil");
  assert.ok(F[recoils].mitts.every((m) => m.held), "a mitt left her hands");
  assert.ok(Math.max(...F.slice(opens, recoils + 1).map((f) => f.steam.length)) >= 30, "hardly any steam");
  // (His head as he peers in, from his plan: the steam at it a startled beat before he recoils.)
  const head = openingOf(OPENING).frames.at(-1).head, at = (f) => f.steam.some((p) => dist([p.x, p.z], [head[0], head[2]]) < p.r + 0.15 && Math.abs(p.y - head[1]) < p.r + 0.15);
  const hit = F.findIndex((f, i) => i > opens && at(f));
  assert.ok(hit > 0 && (recoils - hit) * DT >= STARTLE - DT, `the steam is at his face ${((recoils - hit) * DT).toFixed(2)} s before he recoils`);
});

test("Steve: \"he should recoil enough that he actually twists further away from the oven\"", () => {
  const h = F[F.length - 1].actors.husband, from = Math.abs(wrap(h.heading - headingTo([h.x, h.z], OVEN.at)));
  assert.ok(from > 100 * RAD, `he ends turned only ${(from / RAD).toFixed(0)} degrees from the oven`);
});

test("Steve: \"For most of the scene we don't really need to see his face ... seeing him from the back\"; the recoil \"allows us to see his face\"", () => {
  for (const f of F.slice(opens, recoils)) assert.ok(turned(f, "husband") < 90 * RAD, `his face to us at ${f.t.toFixed(2)} s`);
  const last = F[F.length - 1];
  assert.ok(turned(last, "husband") > 110 * RAD, `his face isn't to us after the recoil (${(turned(last, "husband") / RAD).toFixed(0)} degrees)`);
  for (const i of [opens, recoils, F.length - 1]) assert.ok(shows(F[i], "husband"), `he is out of the picture at ${F[i].t.toFixed(2)} s`);
});

test("Steve: \"She will see his impatience and back away slightly\"; \"We will see the wife's face mostly in profile\"", () => {
  const start = F[0].actors.wife, moved = F.findIndex((f) => dist([f.actors.wife.x, f.actors.wife.z], [start.x, start.z]) > 0.05);
  assert.ok(moved > when("he goes for the oven"), "she moves before he goes for the oven");
  const back = F[moved].actors.wife;
  assert.ok(back.speed < 0, "she doesn't back away");
  // (Backing off before he yanks it open; once she has, and turned to him, to the end.)
  assert.ok(moved < opens, "she is still where she was as he opens it");
  // (Watching him at the oven from out of his way, we see her three-quarters from behind; as he
  // recoils toward her and she follows him, in profile.)
  const done = recoils + Math.round(0.5 / DT);
  assert.ok(F[done].actors.wife.step >= 1, "she is still backing off half a second after his recoil");
  for (const f of F.slice(done)) { const a = turned(f, "wife"); assert.ok(a > 60 * RAD && a < 120 * RAD, `she isn't in profile at ${f.t.toFixed(2)} s (${(a / RAD).toFixed(0)} degrees)`); }
  for (const f of F.slice(done)) assert.ok(shows(f, "wife"), `she is out of the picture at ${f.t.toFixed(2)} s`);
});
