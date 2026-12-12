// Scene 1a, the arrival: every frame follows from the one before (nothing
// jumps, turns faster than its body can, or passes through a wall), and the
// scene ends in the state the next scene starts from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { wrap, dist, DT } from "../world/body.mjs";
import { crossesWall, roomAt, isOutdoors } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { FRONT_DOOR } from "../house/door_opening.mjs";
import { LYING_Y } from "../props/tree.mjs";
import * as scene from "../scenes/arrival.mjs";

const take = run(scene), F = take.frames;
// Top speeds and turn rates, a little over each body's limits.
const SPEED = { husband: 1.3, wife: 1.15, dog: 1.55, cat: 0.01 };
const YAW = { husband: 2.45, wife: 2.45, dog: 4.05, cat: 3.05 };

test("every actor moves continuously, at most its top speed and turn rate", () => {
  for (let i = 1; i < F.length; i++) for (const n of Object.keys(SPEED)) {
    const a = F[i - 1].actors[n], b = F[i].actors[n];
    if (a.riding || b.riding) continue;
    assert.ok(dist([a.x, a.z], [b.x, b.z]) <= SPEED[n] * DT + 1e-9, `${n} jumps at ${F[i].t} s`);
    assert.ok(Math.abs(wrap(b.heading - a.heading)) <= YAW[n] * DT + 1e-9, `${n} turns too fast at ${F[i].t} s`);
  }
});

test("nobody walks through a wall", () => {
  for (let i = 1; i < F.length; i++) for (const n of ["husband", "wife", "dog"]) {
    const a = F[i - 1].actors[n], b = F[i].actors[n];
    assert.ok(!crossesWall([a.x, a.z], [b.x, b.z], F[i - 1].door.angle), `${n} goes through a wall at ${F[i].t} s`);
  }
});

test("the tree and the door move continuously; the tree never sinks into the ground", () => {
  for (let i = 1; i < F.length; i++) {
    const a = F[i - 1].tree, b = F[i].tree;
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) <= 5.2 * DT, `the tree jumps at ${F[i].t} s`);
    assert.ok(Math.abs(wrap(b.heading - a.heading)) <= 2.45 * DT, `the tree turns too fast at ${F[i].t} s`);
    assert.ok(b.y >= LYING_Y - 1e-9, `the tree is in the ground at ${F[i].t} s`);
    const d0 = F[i - 1].door.angle, d1 = F[i].door.angle;
    assert.ok(d1 >= 0 && d1 <= FRONT_DOOR.stopRadians + 1e-9 && Math.abs(d1 - d0) <= 3 * DT, `the door jumps at ${F[i].t} s`);
  }
});

// How far a point is from the door's panel (hinge to free edge) at an angle.
function fromPanel(p, angle) {
  const [hx, hz] = FRONT_DOOR.hinge, ex = hx + Math.cos(angle) * FRONT_DOOR.width, ez = hz + Math.sin(angle) * FRONT_DOOR.width;
  const vx = ex - hx, vz = ez - hz, k = Math.max(0, Math.min(1, ((p[0] - hx) * vx + (p[1] - hz) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(p[0] - (hx + k * vx), p[1] - (hz + k * vz));
}

test("the swinging door never passes through anyone", () => {
  for (const f of F) for (const n of ["wife", "dog"]) {
    const a = f.actors[n];
    assert.ok(fromPanel([a.x, a.z], f.door.angle) > 0.2, `the door passes through the ${n} at ${f.t} s`);
  }
});

test("the dog keeps clear of the tree while it is carried or set down", () => {
  for (const f of F) {
    const d = f.actors.dog, tr = f.tree;
    if (tr.held && isOutdoors([d.x, d.z])) assert.ok(dist([d.x, d.z], [tr.x, tr.z]) > 1.2, `the dog is under the tree at ${f.t} s`);
  }
});

test("it ends as the next scene starts: parked, set down, hunched, the dog by him, the door shut, the cat on the sill, her in the kitchen", () => {
  const last = F[F.length - 1], a = last.actors;
  assert.equal(last.truck.speed, 0);
  assert.ok(dist([last.truck.x, last.truck.z], PLAN.park) < 0.2, "the truck is parked in the driveway");
  assert.ok(last.tree.resting && !last.tree.held && last.tree.y === LYING_Y, "the tree lies on the ground");
  assert.equal(roomAt([last.tree.x, last.tree.z]), "lawn");
  assert.ok(a.husband.pose.hip < 45 && a.husband.pose.lean > 0.35, "he is hunched over it");
  assert.ok(dist([a.husband.x, a.husband.z], [last.tree.x, last.tree.z]) < 1.0, "over it");
  assert.equal(a.dog.posture, "sit");
  assert.equal(roomAt([a.dog.x, a.dog.z]), "lawn");
  assert.equal(last.door.angle, 0);
  assert.deepEqual([a.cat.x, a.cat.z], PLAN.spots.sill);
  assert.equal(roomAt([a.wife.x, a.wife.z]), "kitchen");
  assert.deepEqual(take.end.tree.y, LYING_Y);
});
