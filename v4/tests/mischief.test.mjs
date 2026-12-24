// Scene mischief, the cat's moment (scenes/mischief.mjs): its invariants, each traced to the
// director (Steve 12-24) or to a rule of the card (v4/README.md). The sim itself stops the take on any
// collision indoors (world/solids_indoors.mjs); tests/split.test.mjs holds it, as scene the-oven's
// partner, to never being frozen or held, and its box to covering no one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { SCENES } from "../scenes/index.mjs";
import * as scene from "../scenes/mischief.mjs";
import * as theOven from "../scenes/the_oven.mjs";
import * as toTheKitchen from "../scenes/to_the_kitchen.mjs";
import { partnerOf } from "../crew/editor.mjs";
import { lens, pane, aspectOf } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { inPicture } from "../crew/in_picture.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";
import { PLAN } from "../world/plan.mjs";
import { SIZE as CHAIR } from "../furniture/armchair.mjs";
import { AT_TREE, ARCH, TOP_BALL } from "../scenes/mischief_marks.mjs";
import { shapeOf } from "../actors/cat/skeleton.mjs";
import { dist } from "../world/ground.mjs";

const F = run(scene).frames, T = run(toTheKitchen).frames;
// The cat's middle in the picture, as shares of its width and height (null if behind the lens).
const middleOf = (f) => { const P = project(lens(f.camera), ...pane(f.camera)), c = f.actors.cat, q = P.project([c.x, c.y + 0.15, c.z]); return q && { x: q.x / P.W, y: q.y / P.H }; };
// The cat's height in the picture, a share of its height, where he is in it (else null).
const shareOf = (f) => { const P = project(lens(f.camera), ...pane(f.camera)), c = f.actors.cat, a = P.project([c.x, c.y, c.z]), b = P.project([c.x, c.y + 0.3, c.z]); return a && b && a.x >= 0 && a.x <= P.W && a.y >= 0 && a.y <= P.H ? Math.abs(a.y - b.y) / P.H : null; };

test("Steve: \"when the hands hit the floor, the cameraman in the living room knows he is filming the cat\": scene the-oven shows it in a box from \"he catches himself\"", () => {
  assert.deepEqual(partnerOf(theOven.split), { name: scene.name, place: "inset" });
  assert.equal(theOven.split.cue, "he catches himself");
});

test("Steve: \"The box for the cat view should be the same overall shape as an eventual split screen\": framed for a half", () => {
  assert.ok(F.every((f) => aspectOf(f.camera) === 9 / 8), "the cat's camera isn't framed for a half (9/8)");
});

test("Steve: \"When the camera starts rolling, have the cat still in a lying-down position\", on the arm rest", () => {
  const c = F[0].actors.cat, was = T.at(-1).actors.cat;
  assert.ok(c.pose.rise < 0.01, "he isn't lying at \"action\"");
  assert.ok(Math.abs(c.y - CHAIR.armTop) < 1e-9 && c.x === was.x && c.z === was.z, "he isn't where scene to-the-kitchen left him, on the arm");
});

test("Steve: \"We can spend a full second here before the cat moves anything other than its ears, eyes, and neck\"; then his ears perk and his head scans side to side", () => {
  const c0 = F[0].actors.cat, second = F.filter((f) => f.t - F[0].t <= 1 + 1e-9);
  for (const f of second) { const c = f.actors.cat; assert.ok(c.x === c0.x && c.z === c0.z && c.y === c0.y && c.heading === c0.heading && c.pose.rise === c0.pose.rise && c.pose.leap === c0.pose.leap, `he moves more than his ears, eyes and neck at ${(f.t - F[0].t).toFixed(2)} s`); }
  const turns = second.map((f) => f.actors.cat.pose.turn);
  assert.ok(Math.max(...turns) - Math.min(...turns) > 0.3, "his head doesn't scan");
  assert.ok(second.at(-1).actors.cat.pose.flick > 0.9, "his ears aren't perked");
});

test("Steve: \"walk from the arm rest to the chair to the floor to the tree\"", () => {
  const heights = [];
  for (const f of F) { const c = f.actors.cat; if (!c.flight && heights.at(-1) !== c.y) heights.push(c.y); }
  assert.deepEqual(heights, [CHAIR.armTop, CHAIR.seat, 0], "he doesn't go arm, seat, floor");
  const c = F.at(-1).actors.cat;
  assert.ok(dist([c.x, c.z], AT_TREE) < 0.1, "he doesn't end by the tree");
});

test("Steve: \"He will already have moved to the exact center of the living room (in both directions)\"", () => {
  const L = PLAN.living;
  for (const f of F) assert.ok(Math.abs(f.camera.position[0] - (L.x0 + L.x1) / 2) < 1e-9 && Math.abs(f.camera.position[2] - (L.z0 + L.z1) / 2) < 1e-9, "the camera isn't in the middle of the room");
});

test("Steve: \"The cameraman's job is to follow the cat and keep the cat in the middle of the frame\": the middle half across, and up and down but for a hop", () => {
  const M = F.map(middleOf);
  assert.ok(M.every((m) => m && m.x > 0.25 && m.x < 0.75), "the cat leaves the middle half across");
  const off = M.filter((m) => m.y < 0.25 || m.y > 0.75).length * (F[1].t - F[0].t);
  assert.ok(off < 0.5, `the cat is out of the middle half up and down for ${off.toFixed(2)} s`);
});

test("Steve: \"it will be the tightest that we have ever focused on the cat\"", () => {
  const most = Math.min(...F.map(shareOf).filter((s) => s !== null));
  for (const [n, s] of Object.entries(SCENES)) {
    if (n === scene.name) continue;
    const there = run(s, { playback: true }).frames.map((f) => f.actors.cat && shareOf(f)).filter((x) => x);
    assert.ok(there.every((x) => x < most), `the cat is as big in scene ${n} as at his smallest here`);
  }
});

test("Steve: \"The dog is not on-screen here\"", () => {
  assert.ok(F.every((f) => !inPicture(f.camera, pointsOf(f, "dog"))), "the dog is in the picture");
});

test("Steve: \"The cat is kind of scanning between the opening, the dog, and the tree at first\"", () => {
  const up = F.findIndex((f) => f.actors.cat.pose.rise > 0.05), seen = F.slice(0, up).map((f) => JSON.stringify(f.actors.cat.watching));
  for (const w of [ARCH, "dog", "the stand"]) assert.ok(seen.includes(JSON.stringify(w)), `he doesn't look at ${JSON.stringify(w)} before he gets up`);
});

test("Steve: \"mostly focused on the 'hunt' (i.e. the top ornament) with just one check of the door and dog when it's about halfway across\"", () => {
  const floor = F.findIndex((f) => f.actors.cat.y === 0 && !f.actors.cat.flight), hunt = F.slice(floor).filter((f) => f.actors.cat.speed > 0.01);
  const looks = hunt.map((f) => JSON.stringify(f.actors.cat.watching)), runs = looks.filter((w, i) => w !== looks[i - 1]);
  assert.deepEqual(runs, [TOP_BALL, ARCH, "dog", TOP_BALL].map((w) => JSON.stringify(w)), "his eyes aren't on the top ball but for one check of the arch and the dog");
});

test("Steve: \"have it stretch out its body more. It should be even lower to the ground\": hunting, longer and lower than up on his feet", () => {
  const f = F.find((x) => x.actors.cat.pose.prowl > 0.99);
  assert.ok(f, "he never prowls");
  const P = shapeOf(f.actors.cat), U = shapeOf({ pose: { rise: 1, leap: 0 } });
  assert.ok(P.mid[1] < 0.7 * U.mid[1], "he isn't low to the ground");
  assert.ok(P.chest[0] - P.hip[0] > U.chest[0] - U.hip[0], "he isn't stretched out");
});
