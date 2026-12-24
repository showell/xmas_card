// Scene truck-arrival, the arrival, run once and checked on every frame. Its
// invariants:
// - physics: nothing jumps or turns faster than its body can, passes
//   through a wall, the door or anyone; the door moves only by her hand or
//   coasting from it, and rests where she meant;
// - cues: each reaction follows its cue within a stated number of frames
//   (the engine cuts, she opens; there is room, the dog darts; the dog is
//   out, the cat notices; the tree is off the truck, the dog rises);
// - her eyes on the dog at the door and out on the step, never into the lens;
// - the dog as watcher: from three feet out the door he looks at his owner
//   (or the falling tree) every frame, within his neck's reach, an eye
//   showing, never facing the camera; down, he turns only as a paw steps;
// - continuity: it ends in the state the next scene starts from.
// Speeds and turn rates are each body's limit plus a small margin; times
// are in sim seconds, a frame being DT.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { DT } from "../world/clock.mjs";
import { wrap, dist } from "../world/ground.mjs";
import { crossesWall, roomAt, isOutdoors } from "../world/places.mjs";
import { PLAN } from "../world/plan.mjs";
import { FRONT_DOOR, fromPanel } from "../house/door_opening.mjs";
import * as wife from "../actors/wife.mjs";
import { EYES, DOG, NECK_TURN } from "../actors/wife/watches_dog.mjs";
import { rig as robotRig } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { scaleOf } from "../world/robot_scale.mjs";
import { SIZE } from "../world/robot_body.mjs";
const { reachesKnob } = wife;
import { roomToGo } from "../actors/dog/darts_out.mjs";
import { clearance } from "../world/obstacles.mjs";
import { footprint } from "../props/truck.mjs";
import { TOP_SPEED } from "../props/truck_turn.mjs";
import { lens } from "../crew/tripod.mjs";
import { TRIPOD } from "../scenes/truck_arrival_marks.mjs";
import { NECK, aimAt, gazeAt, awayFromCamera, AWAY } from "../actors/dog/neck.mjs";
import { BEND_MAX } from "../actors/dog/steps_round.mjs";
import { TROT, TROTTING } from "../actors/dog/gaits.mjs";
import { shouldersOf } from "../world/spine.mjs";
import { rig } from "../actors/dog/rig.mjs";
import { eyesShown } from "../draw/dog/eyes.mjs";
import { project } from "../crew/projection.mjs";
import { lowest, ends } from "../props/tree.mjs";
import * as scene from "../scenes/truck_arrival.mjs";
import { quickness } from "../actors/husband/limits.mjs";

const take = run(scene), F = take.frames;
// Top speeds and turn rates, a little over each body's limits.
// The cat's: his leap off the sill, and his twist as he leaps.
const SPEED = { husband: 1.55, wife: 1.45, dog: 4.05, cat: 1.5 };
const YAW = { husband: 2.45, wife: 2.45, dog: 4.05, cat: 3.05 };
// A direction may have the husband quicker than his usual (actors/husband.mjs
// quickness, the director's liberty).
const quick = (n, a, b) => (n === "husband" ? Math.max(...[a, b].map((h) => quickness(scene.cast.husband.steps[h.step]))) : 1);

test("every actor moves continuously, at most its top speed and turn rate", () => {
  for (let i = 1; i < F.length; i++) for (const n of Object.keys(SPEED)) {
    const a = F[i - 1].actors[n], b = F[i].actors[n];
    if (a.riding || b.riding) continue;
    const k = quick(n, a, b);
    assert.ok(dist([a.x, a.z], [b.x, b.z]) <= SPEED[n] * k * DT + 1e-9, `${n} jumps at ${F[i].t} s`);
    // (A body played from its plan turns on its planned footfalls: husband/footwork.mjs PIVOT.)
    if (!b.played) assert.ok(Math.abs(wrap(b.heading - a.heading)) <= YAW[n] * k * DT + 1e-9, `${n} turns too fast at ${F[i].t} s`);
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
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) <= TOP_SPEED * 1.04 * DT, `the tree jumps at ${F[i].t} s`);
    assert.ok(Math.abs(wrap(b.heading - a.heading)) <= 2.45 * DT, `the tree turns too fast at ${F[i].t} s`);
    assert.ok(b.inBed || lowest(b, () => 0) >= -1e-9, `the tree is in the ground at ${F[i].t} s`);
    const d0 = F[i - 1].door.angle, d1 = F[i].door.angle;
    assert.ok(d1 >= 0 && d1 <= FRONT_DOOR.stopRadians + 1e-9 && Math.abs(d1 - d0) <= 3 * DT, `the door jumps at ${F[i].t} s`);
  }
});

test("the swinging door never passes through anyone", () => {
  for (const f of F) for (const n of ["wife", "dog"]) {
    const a = f.actors[n];
    assert.ok(fromPanel([a.x, a.z], f.door.angle) > 0.2, `the door passes through the ${n} at ${f.t} s`);
  }
});

test("the door moves only by her hand, or coasting from it: let go, it only slows, and comes to rest where she meant", () => {
  for (let i = 1; i < F.length; i++) {
    const f = F[i], was = F[i - 1], w = was.actors.wife, d = f.door.omega, d0 = was.door.omega;
    if (Math.abs(d) < 1e-9) continue;
    if (w.holdingKnob) { assert.ok(reachesKnob(w, was.door.angle), `the knob is out of her reach at ${f.t} s`); continue; }
    assert.ok(Math.abs(d) <= Math.abs(d0) + 1e-9 && Math.sign(d) === Math.sign(d0), `the door speeds up with no hand on it at ${f.t} s`);
  }
  const aimed = scene.cast.wife.steps[0].angle, rests = Math.max(...F.map((f) => f.door.angle));
  assert.ok(Math.abs(rests - aimed) < (5 * Math.PI) / 180, `it rests at ${(rests * 180 / Math.PI).toFixed(1)} degrees, not the ${(aimed * 180 / Math.PI).toFixed(1)} she meant`);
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

test("one event leads to the next: she opens the door at once when the engine cuts (her hand on the knob is a retake)", () => {
  const stop = soundAt("the truck stops");
  assert.ok(stop > 0, "the truck stops");
  for (const f of F.slice(0, stop + 1)) assert.equal(f.door.angle, 0, `the door opens before the engine cuts, at ${f.t} s`);
  const opens = firstAfter(stop, (f) => f.door.omega > 0);
  // She hears it the frame after it's made and pulls; the door swings with her pull the frame after that.
  assert.ok(opens - stop <= 2, `the door opens ${opens - stop} frames after the engine cuts`);
});

test("she opens the door briskly, just far enough for the dog and for her to lean out, well short of a right angle", () => {
  const most = Math.max(...F.map((f) => f.door.angle)), toward = scene.cast.dog.steps[0].toward;
  assert.ok(roomToGo({ angle: most }, toward), "not far enough for the dog");
  assert.ok(most < 1.2, `she opens it ${(most * 180 / Math.PI).toFixed(0)} degrees`);
  const stop = soundAt("the truck stops"), room = firstAfter(stop, (f) => roomToGo(f.door, toward));
  assert.ok(secs(stop, room) < 0.6, `the dog has room ${secs(stop, room).toFixed(2)} s after the engine cuts`);
});

test("the dog darts: he goes the frame he has room, and is out over the threshold in a moment", () => {
  const stop = soundAt("the truck stops"), toward = scene.cast.dog.steps[0].toward;
  const room = firstAfter(stop, (f) => roomToGo(f.door, toward)), goes = firstAfter(stop, (f) => f.actors.dog.speed > 0.05);
  assert.ok(room > 0 && goes >= room, "he waits for room");
  assert.ok(goes - room <= 1, `he goes ${goes - room} frames after there is room`);
  const clears = madeAt("the dog clears the threshold");
  // About two metres from where he waits to all of him over the threshold.
  assert.ok(secs(goes, clears) < 1.1, `he clears the threshold ${secs(goes, clears).toFixed(2)} s after he goes`);
});

test("she flicks the door ten degrees and lets it go; as the dog darts she steps out behind him, leans out, steps back in without turning, and pulls it shut by its outer knob, gently", () => {
  const stop = soundAt("the truck stops");
  // She lets go at about ten degrees.
  const free = firstAfter(stop, (f) => !f.actors.wife.holdingKnob && f.door.angle > 0);
  const at = (F[free].door.angle * 180) / Math.PI;
  assert.ok(at > 5 && at < 20, `she lets go at ${at.toFixed(1)} degrees`);
  // As he darts, she steps out after him, across the threshold.
  const darts = madeAt("the dog darts"), steps = firstAfter(darts, (f) => f.actors.wife.speed > 0.05);
  assert.ok(darts > 0 && secs(darts, steps) < 0.3, `she steps out ${secs(darts, steps).toFixed(2)} s after he darts`);
  const out = firstAfter(steps, (f) => f.actors.wife.z < PLAN.F);
  assert.ok(out > 0, "she never crosses the threshold");
  // She leans out to look.
  assert.ok(F.some((f) => f.actors.wife.z < PLAN.F && f.actors.wife.pose.lean > 0.25), "she never leans out");
  // Back in, by her spot, she shuts it: from the door's outer side, gently.
  const closing = firstAfter(out, (f) => f.door.omega < -0.05), shut = firstAfter(closing, (f) => f.door.angle === 0);
  assert.ok(closing > 0 && shut > closing, "she never shuts it");
  const w = F[closing].actors.wife, a = F[closing - 1].door.angle, [hx, hz] = PLAN.door.hinge;
  assert.ok(w.z > PLAN.F && (w.x - hx) * Math.sin(a) - (w.z - hz) * Math.cos(a) > 0, "she shuts it from its inner side");
  for (const f of F.slice(closing, shut)) assert.ok(Math.abs(f.door.omega) <= 1.6, `she shuts it hard at ${f.t} s`);
  // Facing out the whole time: she never turns round, and out on the step
  // she faces directly out (south) as she leans out to look.
  for (const f of F.slice(stop, shut + 1)) assert.ok(Math.abs(wrap(f.actors.wife.heading - Math.PI)) < 0.35, `she turns round at ${f.t} s`);
  assert.ok(F.some((f) => f.actors.wife.pose.lean > 0.25 && f.actors.wife.z < PLAN.F && Math.abs(wrap(f.actors.wife.heading - Math.PI)) < 0.03), "she never faces directly out as she leans out");
});

// Her eyes on the dog: where her head would aim to look at his back (as
// actors/wife/watches_dog.mjs: as far round as her neck turns, as far down as it tips).
const eyesOnDog = (w, d) => ({ turn: Math.max(-NECK_TURN, Math.min(NECK_TURN, wrap(Math.atan2(d.x - w.x, d.z - w.z) - w.heading))), tilt: Math.min(0.7, Math.atan2(EYES - DOG, Math.max(0.5, dist([w.x, w.z], [d.x, d.z])))) - (w.pose.lean ?? 0) / 2 });
// Her head's way in the world, and its angle to a point (radians).
function headAim(w) {
  const k = scaleOf("wife"), R = robotRig(w, robotPose("wife", w, k), k), o = R.headAt(0, SIZE.headH / 2, 0), p = R.headAt(1, SIZE.headH / 2, 0);
  return { o, way: p.map((v, i) => v - o[i]) };
}
const angleTo = ({ o, way }, q) => { const v = q.map((x, i) => x - o[i]); return Math.acos(Math.max(-1, Math.min(1, (v[0] * way[0] + v[1] * way[1] + v[2] * way[2]) / Math.hypot(...v) / Math.hypot(...way)))); };

test("Steve: \"When she steps out, we want her eyes to follow the dog, because it's her job to make sure the dog gets out ok\": at the door and out on the step, every frame, her head is on the dog, or turning to him as fast as it turns, and never into the lens", () => {
  const stop = soundAt("the truck stops"), shuts = scene.cast.wife.steps.findIndex((s) => s.do === "shuts the door");
  const watching = [];
  for (let i = stop + 1; i < F.length && F[i].actors.wife.step < shuts; i++) watching.push(i);
  assert.ok(watching.some((i) => F[i].actors.wife.z < PLAN.F), "she never steps out");
  // (She decides on what she saw the frame before; her head then eases at its rates, actors/wife.mjs poseRates.)
  const rate = { turn: wife.poseRates.headTurn * DT, tilt: wife.poseRates.headTilt * DT }, ON = 0.01;
  for (const i of watching) {
    const w = F[i].actors.wife, was = F[i - 1].actors.wife, want = eyesOnDog(was, F[i - 1].actors.dog);
    for (const [n, key] of [["turn", "headTurn"], ["tilt", "headTilt"]]) {
      const now = w.pose[key], before = was.pose[key] ?? 0, catching = Math.abs(Math.abs(now - before) - rate[n]) < 1e-9 && Math.sign(now - before) === Math.sign(want[n] - before);
      assert.ok(Math.abs(now - want[n]) <= ON || catching, `her head's ${n} is off the dog at ${F[i].t.toFixed(3)} s: ${now.toFixed(3)}, the dog at ${want[n].toFixed(3)}`);
    }
    const lensAt = lens(F[i].camera).position;
    assert.ok(angleTo(headAim(w), lensAt) > (20 * Math.PI) / 180, `she looks into the lens at ${F[i].t.toFixed(3)} s`);
  }
});

// How far a point is from the driveway (0 on it).
function fromDriveway([x, z]) {
  const d = PLAN.rooms.driveway;
  return Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1));
}

test("three feet out, the dog heads for his owner, never runs into the truck, and within two feet of the driveway turns on his feet to face him and lies down for good", () => {
  const out = madeAt("the dog is out the door");
  const toward = firstAfter(out + 15, (f) => f.actors.dog.speed > 0.3);
  // Toward where his owner was: the dog's own heading, whatever his owner does meanwhile.
  const d0 = F[out].actors, d1 = F[toward + 15].actors, owner = [d0.husband.x, d0.husband.z], gap = (a) => dist([a.dog.x, a.dog.z], owner);
  assert.ok(gap(d1) < gap(d0), "he heads for his owner");
  for (const f of F.slice(out)) assert.ok(clearance([f.actors.dog.x, f.actors.dog.z], { box: footprint(f.truck), clear: 0.1 }) > 0, `the dog runs into the truck at ${f.t} s`);
  // The cue: two feet from the driveway. He stops within a stride, turns on
  // his feet to face his owner, and lies down facing him.
  const near = firstAfter(out, (f) => fromDriveway([f.actors.dog.x, f.actors.dog.z]) <= 0.61);
  const down = firstAfter(near, (f) => f.actors.dog.posture === "lying");
  assert.ok(near > 0 && down > 0 && secs(near, down) < 2.0, `he lies down ${secs(near, down).toFixed(2)} s after he is near the driveway`);
  const d = F[down].actors.dog, h = F[down].actors.husband;
  assert.ok(Math.abs(wrap(Math.atan2(h.x - d.x, h.z - d.z) - d.heading)) < 0.1, `he lies down facing ${d.heading.toFixed(2)}, not his owner`);
  // (No further than he brakes from his trot, and a little as he turns on his feet.)
  const at = [F[near].actors.dog.x, F[near].actors.dog.z], stops = TROT ** 2 / (2 * TROTTING.decel) + 0.1;
  for (const f of F.slice(near)) assert.ok(dist([f.actors.dog.x, f.actors.dog.z], at) < stops, `the dog walks on at ${f.t} s`);
  assert.equal(roomAt(at), "lawn");
});

test("down, the dog never turns on the ground: his body turns only as his paws step, a planted paw never slides, and his spine bends no further than it can", () => {
  const down = F.findIndex((f) => f.actors.dog.down && f.actors.dog.posture === "lying");
  assert.ok(down > 0, "he lies down");
  for (let i = down + 1; i < F.length; i++) {
    const f = F[i], d = f.actors.dog, was = F[i - 1].actors.dog;
    const stepping = d.pawStep ?? was.pawStep;
    // On his feet, he turns by treading (`move`); down, only as a paw steps.
    const turned = Math.abs(wrap(d.heading - was.heading)) > 1e-9 || Math.abs((d.bend ?? 0) - (was.bend ?? 0)) > 1e-9 || dist([d.x, d.z], [was.x, was.z]) > 1e-9;
    assert.ok(!turned || stepping || d.posture === "move", `he turns with no paw stepping at ${f.t} s`);
    assert.ok(Math.abs(d.bend ?? 0) <= BEND_MAX + 1e-9, `his spine bends ${(d.bend ?? 0).toFixed(2)} at ${f.t} s`);
    if (!d.paws || !was.paws) continue;
    for (const leg of Object.keys(d.paws)) {
      if (d.pawStep?.legs.includes(leg) || was.pawStep?.legs.includes(leg)) continue;
      assert.ok(dist(d.paws[leg], was.paws[leg]) < 1e-9, `his ${leg} paw slides at ${f.t} s`);
    }
  }
});

test("the dog stands attention once the tree is off the truck: he rises onto his front paws only then, shuffles his front paws, and steps his back left paw", () => {
  const off = madeAt("the tree is off the truck");
  assert.ok(off > 0, "the tree comes off the truck");
  for (const f of F.slice(0, off + 1)) assert.ok((f.actors.dog.pose.rise ?? 0) === 0, `he rises before the tree is off the truck, at ${f.t} s`);
  const up = F.findIndex((f) => f.actors.dog.pose.rise === 1);
  assert.ok(up > off, "he never rises");
  const legs = new Set(F.slice(up).flatMap((f) => f.actors.dog.pawStep?.legs ?? []));
  assert.ok(legs.has("front-right") && legs.has("front-left") && legs.has("hind-left"), `he steps only ${[...legs].join(", ")}`);
  const turned = wrap(shouldersOf(F[F.length - 1].actors.dog) - shouldersOf(F[up].actors.dog));
  assert.ok(turned > 0.5, `he turns his shoulders ${turned.toFixed(2)} rad`);
});

// (When he is up against when the tree goes down is coincidence, not a cue:
// his following is generic, from where his owner heads; Steve 12-13.)
test("the dog gets up on all fours only as his owner gets further off, and from his front paws", () => {
  // (His own physics: in this scene his owner drops the tree close by, and he
  // may well stay propped; the next scene needs it.)
  const up = F.findIndex((f) => f.actors.dog.attention === "standing up");
  if (up < 0) return;
  const gap = (a) => dist([a.dog.x, a.dog.z], [a.husband.x, a.husband.z]);
  assert.equal(F[up - 1].actors.dog.posture, "propped", "he stands from his front paws");
  assert.ok(gap(F[up].actors) > gap(F[up - 10].actors), "his owner is moving away as he gets up");
  const stood = F.findIndex((f) => ["up", "turning"].includes(f.actors.dog.attention));
  assert.ok(stood > up, "he finishes standing up");
});

test("THE INVARIANT: from three feet out the door to the end, the dog looks at his owner (and, as it goes down, the tree), every frame, within his neck's reach, and we see an eye", () => {
  const out = madeAt("the dog is out the door");
  assert.ok(out > 0);
  // (As his eyes go from his owner to the tree, they swing at his neck's
  // quickest: off by more, but closing every frame, till they are on it.)
  let swing = null;
  for (let i = out; i < F.length; i++) {
    const f = F[i], d = f.actors.dog;
    // He chose from where he and his owner were at the start of the frame.
    // Once he is told to, his eyes follow the tree down instead.
    const was = F[i - 1].actors, tr = F[i - 1].tree, onTree = d.focus === "tree";
    const face = onTree ? [tr.x, tr.y, tr.z] : [was.husband.x, 1.75, was.husband.z], want = gazeAt(was.dog, face, F[i - 1].camera), aim = aimAt(was.dog, face);
    const off = Math.max(Math.abs(wrap(d.gaze.heading - want.heading)), Math.abs(d.gaze.pitch - want.pitch));
    if (onTree && F[i - 1].actors.dog.focus !== "tree") swing = Infinity;
    const swinging = swing !== null && off < swing;
    swing = swinging && off >= 0.1 ? off : null;
    assert.ok(off < 0.1 || swinging, `the dog looks away from his ${onTree ? "tree" : "owner"} at ${f.t} s`);
    // The one cheat: never straight away from the camera, and never more than that off his owner.
    assert.ok(Math.abs(wrap(d.gaze.heading - awayFromCamera(d, f.camera))) >= AWAY - 0.02, `he looks straight away from the camera at ${f.t} s`);
    assert.ok(Math.abs(wrap(d.gaze.heading - aim.heading)) <= AWAY + 0.1, `the cheat takes his gaze off his owner at ${f.t} s`);
    assert.ok(Math.abs(wrap(d.gaze.heading - shouldersOf(d))) <= NECK.turn && d.gaze.pitch >= NECK.pitch[0] && d.gaze.pitch <= NECK.pitch[1], `his head turns past his neck's reach at ${f.t} s`);
    assert.ok(eyesShown(project(lens(f.camera), 1600, 900), rig(d, f.t)).length >= 1, `no eye shows at ${f.t} s`);
  }
});

test("the dog never faces the camera", () => {
  const out = F.findIndex((f) => isOutdoors([f.actors.dog.x, f.actors.dog.z]));
  for (const f of F.slice(out)) {
    const d = f.actors.dog, toCamera = Math.atan2(TRIPOD[0] - d.x, TRIPOD[2] - d.z);
    assert.ok(Math.abs(wrap(d.heading - toCamera)) > 0.45, `the dog faces the camera at ${f.t} s`);
  }
});

test("the husband never steps on the dog lying down, nor drags the tree over him", () => {
  for (const f of F) {
    const d = f.actors.dog, h = f.actors.husband, tr = f.tree;
    if (!d.down) continue;
    assert.ok(dist([d.x, d.z], [h.x, h.z]) >= 0.8, `he steps on the dog at ${f.t} s`);
    if (tr.inBed || tr.resting) continue;
    const { base, tip } = ends(tr), vx = base[0] - tip[0], vz = base[2] - tip[2];
    const k = Math.max(0, Math.min(1, ((d.x - tip[0]) * vx + (d.z - tip[2]) * vz) / (vx * vx + vz * vz)));
    assert.ok(Math.hypot(d.x - (tip[0] + k * vx), d.z - (tip[2] + k * vz)) >= 0.7, `he drags the tree over the dog at ${f.t} s`);
  }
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

test("the dog is out the door once, three feet past the threshold", () => {
  const i = madeAt("the dog is out the door");
  assert.ok(i > 0, "the dog never goes out");
  // He perceives where he is at the start of a frame, so the event comes
  // the frame after he crosses.
  assert.ok(F[i - 1].actors.dog.z < PLAN.F - 0.914 && F[i - 2].actors.dog.z >= PLAN.F - 0.914);
  assert.equal(F.filter((f) => f.events.some((e) => e.name === "the dog is out the door")).length, 1);
});

test("the cat watches the husband until the dog is out the door; then he notices the dog, his head turning", () => {
  const i = madeAt("the dog is out the door");
  for (const f of F.slice(0, i + 1)) assert.equal(f.actors.cat.watching, "husband", `the cat looks away early at ${f.t} s`);
  const turned = F.findIndex((f) => f.actors.cat.watching === "dog");
  assert.ok(turned > i && (turned - i) * DT < 0.5, `he notices ${((turned - i) * DT).toFixed(2)} s after`);
  // His head turns, across (turn) and down (nod), to the dog below the window.
  const p0 = F[turned].actors.cat.pose, p1 = F[Math.min(F.length - 1, turned + 15)].actors.cat.pose;
  const turn = Math.abs(p1.turn - p0.turn) + Math.abs(p1.nod - p0.nod);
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

test("on his feet, the dog keeps clear of the tree while it is dragged", () => {
  for (const f of F) {
    const d = f.actors.dog, tr = f.tree;
    if (!tr.inBed && !tr.resting && !d.down && isOutdoors([d.x, d.z])) assert.ok(dist([d.x, d.z], [tr.x, tr.z]) > 1.2, `the dog is under the tree at ${f.t} s`);
  }
});

test("the cat jumps down off the sill: he falls, never faster than gravity allows, and lands on the floor inside", () => {
  const off = F.findIndex((f) => f.actors.cat.flight), down = F.findIndex((f, i) => i > off && f.actors.cat.y === 0);
  assert.ok(off > 0 && down > off, "he jumps down and lands");
  for (let i = off; i <= down; i++) {
    const a = F[i - 1].actors.cat, b = F[i].actors.cat;
    assert.ok(b.y <= a.y + 1.2 * DT + 1e-9 && b.y >= 0, `the cat's height jumps at ${F[i].t} s`);
    assert.ok(b.y < PLAN.sill.y + 0.1, `the cat leaps up into the shade at ${F[i].t} s`);
  }
  for (const f of F.slice(down)) {
    const c = f.actors.cat;
    assert.equal(roomAt([c.x, c.z]), "living room");
    assert.ok(dist([c.x, c.z], PLAN.spots["below the sill"]) < 0.05 && c.y === 0, `he is off his landing spot at ${f.t} s`);
  }
});

test("the cat never spins round on the sill: he lies facing along it, and twists in toward the room only as he leaps", () => {
  const west = -Math.PI / 2, off = F.findIndex((f) => f.actors.cat.flight), down = F.findIndex((f, i) => i > off && f.actors.cat.y === 0);
  // On the sill, until the push: his body as it lay.
  const gathers = F.findIndex((f) => f.actors.cat.pose.leap > 0);
  for (const f of F.slice(0, gathers)) assert.ok(Math.abs(wrap(f.actors.cat.heading - west)) < 1e-9, `the cat turns on the sill at ${f.t} s`);
  // The push and the air: a twist of less than 90 degrees in all, and he lands facing the room.
  const twist = Math.abs(wrap(F[down].actors.cat.heading - west));
  assert.ok(twist > 0.8 && twist < Math.PI / 2, `he twists ${twist.toFixed(2)} rad`);
  const c = F[down].actors.cat, from = PLAN.spots.sill;
  assert.ok(Math.abs(wrap(c.heading - Math.atan2(c.x - from[0], c.z - from[1]))) < 0.2, "he lands facing the way he leapt");
});

test("it ends as the next scene starts: parked, the tree dropped, him taking his break by it, the dog by the driveway, his eyes on the tree, the door shut, the cat on the living room floor, her in the kitchen", () => {
  const last = F[F.length - 1], a = last.actors;
  assert.equal(last.truck.speed, 0);
  assert.ok(dist([last.truck.x, last.truck.z], PLAN.park) < 0.2, "the truck is parked in the driveway");
  assert.ok(last.tree.resting && Math.abs(lowest(last.tree, () => 0)) < 1e-9, "the tree lies on the ground");
  assert.equal(roomAt([last.tree.x, last.tree.z]), "lawn");
  assert.equal(a.husband.step, scene.cast.husband.steps.length, "he has taken his break");
  assert.ok(a.husband.pose.lean < 0.05 && a.husband.speed === 0, "standing, still");
  assert.ok(dist([a.husband.x, a.husband.z], [last.tree.x, last.tree.z]) < 2.0, "by it");
  assert.equal(a.dog.focus, "tree");
  assert.equal(roomAt([a.dog.x, a.dog.z]), "lawn");
  // Where he lay down: by the driveway, in from the street (standing up, he comes forward a little).
  const lay = F.find((f) => f.actors.dog.down && f.actors.dog.posture === "lying").actors.dog;
  assert.ok(fromDriveway([lay.x, lay.z]) <= 0.61, "the dog lies by the driveway");
  assert.ok(dist([a.dog.x, a.dog.z], [lay.x, lay.z]) < 0.3, "the dog walks off from where he lay");
  const fromStreet = lay.z - PLAN.rooms.driveway.z0;
  assert.ok(fromStreet > 1.2 && fromStreet < 3, `the dog lies ${fromStreet.toFixed(2)} m in from the street`);
  assert.equal(last.door.angle, 0);
  assert.ok(a.cat.y === 0 && roomAt([a.cat.x, a.cat.z]) === "living room", "the cat is on the floor");
  assert.equal(a.cat.step, scene.cast.cat.steps.length);
  assert.equal(roomAt([a.wife.x, a.wife.z]), "kitchen");
  assert.deepEqual(take.end.tree.y, last.tree.y);
});
