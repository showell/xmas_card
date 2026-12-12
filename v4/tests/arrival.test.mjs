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
import { reachesKnob } from "../actors/wife.mjs";
import * as dogMod from "../actors/dog.mjs";
import { lens } from "../crew/tripod.mjs";
import { project } from "../../v3/crew/projection.mjs";
import { LYING_Y, ends } from "../props/tree.mjs";
import * as scene from "../scenes/arrival.mjs";

const take = run(scene), F = take.frames;
// Top speeds and turn rates, a little over each body's limits.
const SPEED = { husband: 1.3, wife: 1.45, dog: 1.55, cat: 0.01 };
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

test("the door never swings free: while it moves, her hand is on its knob, within reach", () => {
  for (const f of F) {
    if (Math.abs(f.door.omega) < 0.01) continue;
    const w = f.actors.wife;
    assert.ok(w.pose.reach > 0.9, `the door swings with no hand on it at ${f.t} s`);
    assert.ok(reachesKnob(w, f.door.angle), `the knob is out of her reach at ${f.t} s`);
  }
});

test("she is introduced: she steps into the doorway, in full view, while the dog is out", () => {
  const seen = F.filter((f) => {
    const w = f.actors.wife;
    return w.x - 0.2 >= PLAN.door.a && w.x + 0.2 <= PLAN.door.b && w.z < PLAN.F + 0.5 && f.actors.dog.z < PLAN.F;
  });
  assert.ok(seen.length * DT >= 0.8, `she is in full view for ${(seen.length * DT).toFixed(2)} s`);
});

// The frame where a sound or an event is first made, or -1.
const soundAt = (name) => F.findIndex((f) => f.sounds.some((s) => s.name === name));
const madeAt = (name) => F.findIndex((f) => f.events.some((e) => e.name === name));
const secs = (i, j) => (j - i) * DT;
const firstAfter = (i, ok) => { for (let j = i; j < F.length; j++) if (ok(F[j])) return j; return -1; };

test("one event leads to the next: off camera she has the knob before the engine cuts, and opens the door at once", () => {
  const stop = soundAt("the truck stops");
  assert.ok(stop > 0, "the truck stops");
  const w = F[stop].actors.wife;
  assert.ok(w.holdingKnob && w.pose.reach > 0.9 && reachesKnob(w, 0), "her hand is on the knob when the engine cuts");
  for (const f of F.slice(0, stop + 1)) assert.equal(f.door.angle, 0, `the door opens before the engine cuts, at ${f.t} s`);
  const opens = firstAfter(stop, (f) => f.door.angle > 0);
  assert.ok(secs(stop, opens) < 0.5, `the door opens ${secs(stop, opens).toFixed(2)} s after the engine cuts`);
});

test("the dog goes the moment the door is open enough", () => {
  const stop = soundAt("the truck stops");
  const room = firstAfter(stop, (f) => dogMod.roomToGo(f.door)), goes = firstAfter(stop, (f) => f.actors.dog.speed > 0.05);
  assert.ok(room > 0 && goes >= room, "he waits for room");
  assert.ok(secs(room, goes) < 0.5, `he goes ${secs(room, goes).toFixed(2)} s after there is room`);
});

test("she leans out the moment the dog is out the door, and shuts it once he sits", () => {
  const out = madeAt("the dog is out the door"), sits = madeAt("the dog sits");
  assert.ok(out > 0 && sits > out);
  const leans = firstAfter(out, (f) => f.actors.wife.speed > 0.05);
  assert.ok(secs(out, leans) < 0.5, `she leans out ${secs(out, leans).toFixed(2)} s after he is out`);
  const shut = firstAfter(sits, (f) => f.door.angle === 0);
  assert.ok(secs(sits, shut) < 3, `the door shuts ${secs(sits, shut).toFixed(2)} s after he sits`);
});

test("nobody walks through anybody: the wife, the dog and the husband keep apart", () => {
  for (const f of F) {
    const a = f.actors;
    for (const [p, q] of [["wife", "dog"], ["husband", "dog"], ["husband", "wife"]]) {
      if (a.husband.riding && p === "husband") continue;
      assert.ok(dist([a[p].x, a[p].z], [a[q].x, a[q].z]) > 0.45, `the ${p} and the ${q} overlap at ${f.t} s`);
    }
  }
});

// The frame where the event `name` is made, or -1.
const eventAt = (name) => F.findIndex((f) => f.events.some((e) => e.name === name));

test("while the husband hauls the tree in, the dog is outside, in the middle of the frame", () => {
  const setup = F.filter((f) => f.actors.husband.step === 6);
  assert.ok(setup.length > 0);
  const late = setup.filter((f) => {
    const d = f.actors.dog, p = project(lens(f.camera), 1600, 900).project([d.x, 0.3, d.z]);
    return !(isOutdoors([d.x, d.z]) && p && p.x > 1600 / 3 && p.x < (2 * 1600) / 3);
  });
  assert.ok(late.length * DT < 1.0, `the dog is not in the middle of the frame for ${(late.length * DT).toFixed(2)} s of the setup, from ${late[0]?.t} s`);
});

test("the dog is out the door once, two feet past the threshold", () => {
  const i = eventAt("the dog is out the door");
  assert.ok(i > 0, "the dog never goes out");
  // He perceives where he is at the start of a frame, so the event comes
  // the frame after he crosses.
  assert.ok(F[i - 1].actors.dog.z < PLAN.F - 0.6 && F[i - 2].actors.dog.z >= PLAN.F - 0.6);
  assert.equal(F.filter((f) => f.events.some((e) => e.name === "the dog is out the door")).length, 1);
});

test("the cat watches the husband until the dog is out the door; then he notices the dog, his head turning", () => {
  const i = eventAt("the dog is out the door");
  for (const f of F.slice(0, i + 1)) assert.equal(f.actors.cat.watching, "husband", `the cat looks away early at ${f.t} s`);
  const turned = F.findIndex((f) => f.actors.cat.watching === "dog");
  assert.ok(turned > i && (turned - i) * DT < 0.5, `he notices ${((turned - i) * DT).toFixed(2)} s after`);
  // His head turns, across (look) and down (nod), to the dog below the window.
  const p0 = F[turned].actors.cat.pose, p1 = F[Math.min(F.length - 1, turned + 15)].actors.cat.pose;
  const turn = Math.abs(p1.look - p0.look) + Math.abs(p1.nod - p0.nod);
  assert.ok(turn > 0.3, `his head turns ${turn.toFixed(2)}`);
});

test("the dog never walks over the tree on the ground", () => {
  for (const f of F) {
    const d = f.actors.dog, tr = f.tree;
    if (!tr.resting) continue;
    const { base, tip } = ends(tr), vx = base[0] - tip[0], vz = base[2] - tip[2];
    const k = Math.max(0, Math.min(1, ((d.x - tip[0]) * vx + (d.z - tip[2]) * vz) / (vx * vx + vz * vz)));
    assert.ok(Math.hypot(d.x - (tip[0] + k * vx), d.z - (tip[2] + k * vz)) > 0.4, `the dog is on the tree at ${f.t} s`);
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
