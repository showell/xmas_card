// The dog's nature is his own, not scene truck-arrival's (Steve 12-21: "general dog
// motion should be reusable in future scenes"): in a scene with no truck,
// no tree and no door, only him and his owner on the lawn, he keeps by his
// owner as he walks off (actors/dog/keeps_by_owner.mjs), his eyes on him
// every frame (the number one invariant: actors/dog/neck.mjs throws if he
// ever couldn't), never on top of him, and settles beside him, sitting.
// His owner here is a stand-in that only walks a way (the sim's ranks
// name him "husband").
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as dog from "../actors/dog.mjs";
import { CAMERA } from "../scenes/truck_arrival_marks.mjs";
import { followPath } from "../pace/follow_path.mjs";
import { SPOTS } from "../world/places.mjs";
import { dist } from "../world/ground.mjs";
import { ownerFace } from "../actors/dog/owner.mjs";
import { firstCollision } from "../world/solids.mjs";

const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
const walker = { name: "husband", gait, poseRates: {}, standing: (me) => ({ walk: { speed: 0, heading: me.heading } }),
  tasks: { walks(me, view, s, mem) { const out = followPath(me, s.way, mem, 1.2, gait); return { walk: out, done: !!out.done }; } } };
const [hx, hz] = SPOTS.halfway;
const scene = {
  name: "the dog keeps by his owner",
  continuity: { start: () => ({ camera: CAMERA(), crew: {}, actors: {
    husband: { x: hx - 1.5, z: hz, heading: Math.PI / 2, speed: 0, yaw: 0, odometer: 0, pose: {} },
    dog: { ...dog.start("halfway", Math.PI / 2, "stand", "husband"), x: hx - 1.8, z: hz + 1.3 },
  } }), end: () => ({}) },
  primary: () => "husband",
  collision: firstCollision,
  cast: { husband: { ...walker, steps: [{ do: "walks", way: [[hx - 1.5, hz], [hx + 2.5, hz - 0.5]] }] }, dog: { ...dog, steps: [] } },
  crew: {},
  settled: (w) => w.t > 7,
};
const F = run(scene).frames;

test("with no truck, tree or door, the dog keeps by his owner, his eyes on him every frame", () => {
  // (He looks where his owner was as the frame began, what he perceived: the frame before's.)
  F.slice(1).forEach((f, i) => {
    const d = f.actors.dog, h = f.actors.husband, face = ownerFace(d, { world: F[i] });
    assert.ok(d.look && Math.hypot(...d.look.map((v, i) => v - face[i])) < 1e-9, `he looks away from his owner at ${f.t} s`);
    assert.ok(dist([d.x, d.z], [h.x, h.z]) > 0.45, `he is on top of his owner at ${f.t} s`);
  });
});

test("once his owner stops, the dog settles beside him and sits", () => {
  const last = F[F.length - 1], d = last.actors.dog, h = last.actors.husband;
  assert.ok(dist([d.x, d.z], [h.x, h.z]) < 2, `he is ${dist([d.x, d.z], [h.x, h.z]).toFixed(2)} m from his owner`);
  assert.equal(d.posture, "sit");
});
