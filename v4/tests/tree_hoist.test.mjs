// The tree hoist's invariants, checked on every frame of the study
// (scenes/studies/tree_hoist.mjs) and of scene 1a:
// - his hands: each drawn hand on the bundle while he holds it; no hand
//   asked for past his arm's reach, nor folded into his armpit; no arm
//   through the bundle; his hands move smoothly against his body;
// - the bundle: never through his body or legs, the truck, or the ground;
//   it moves continuously; always supported: lying on the bed with its
//   centre of gravity inside the bed's end, or held off the bed at its
//   centre of gravity with a hand under it, an arm over it or a hand either
//   side squeezing it, or falling or
//   resting;
// - the cue: "the tree is off the truck" the frame after it is clear;
// - in scene 1a, as he carries it, the camera sees his face and his feet
//   past it, and the tree whole, no part of it behind him;
// - he comes to the tree on his side of it, never round behind it;
// - from his first steps to the drop, no turn on the spot over 0.3 radians;
// - he never looks at the camera (his gaze within 20 degrees of it), and
//   in scene 1a he looks at the dog at least twice, and down the road as
//   he sets the tree down.
// Metres, sim frames; tolerances a couple of centimetres, for the bundle
// pressing in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { DT } from "../world/clock.mjs";
import { wrap } from "../world/ground.mjs";
import { rig } from "../draw/robot/rig.mjs";
import { SIZE as ROBOT, hipOf, toUpper } from "../world/robot_body.mjs";
import { robotPose } from "../draw/figures.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { SQUASH } from "../actors/husband/hands.mjs";
import { quickness } from "../actors/husband.mjs";
import { LENGTH, CG_FROM_BASE, radiusOf, pointAt, lowest } from "../props/tree.mjs";
import { stationNearest, offTruck, inFrame, SLIDE_DECEL } from "../props/tree_carry.mjs";
import { SIZE as TRUCK } from "../props/truck.mjs";
import * as study from "../scenes/studies/tree_hoist.mjs";
import * as arrival from "../scenes/arrival.mjs";
import { lens } from "../crew/tripod.mjs";

const M = SCALE / 100, ARM = (ROBOT.upper + ROBOT.fore - 0.5) * M;
const drawn = (h) => rig(h, robotPose("husband", h, SCALE), SCALE);
const madeAt = (F, name) => F.findIndex((f) => f.events.some((e) => e.name === name));
const sub = (a, b) => a.map((v, j) => v - b[j]);
const len = (v) => Math.hypot(...v);
// Stations every 5 cm along the bundle.
const STATIONS = Array.from({ length: Math.round(LENGTH / 0.05) + 1 }, (_, i) => i * 0.05);
// How far a point of his own frame (metres) is inside his torso, as he
// leans, negative outside: the rounded box his figure draws
// (draw/robot/figure.mjs: from his hips up his spine, his depth and his
// width, its corners rounded by 6 of his units), turned with his upper body.
function inTorso(pose, p) {
  const [f, u, s] = toUpper(pose, p, M), lean = pose.lean ?? 0, hip = hipOf(pose), up = [Math.sin(lean), Math.cos(lean)], fore = [Math.cos(lean), -Math.sin(lean)];
  const df = f - hip.f * M, du = u - hip.u * M, along = df * up[0] + du * up[1], ahead = df * fore[0] + du * fore[1];
  const R = 6 * M, half = [(ROBOT.torso / 2) * M, (ROBOT.torsoDepth / 2) * M, (ROBOT.width / 2) * M];
  const q = [Math.abs(along - half[0]), Math.abs(ahead), Math.abs(s)].map((v, i) => v - (half[i] - R));
  return R - (Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0));
}
// How far a point is outside the bundle (negative inside).
const outside = (tree, p) => { const st = Math.max(0, Math.min(LENGTH, stationNearest(tree, p))); return len(sub(p, pointAt(tree, st))) - radiusOf(st); };

for (const [label, scene] of [["the study", study], ["scene 1a", arrival]]) {
  const F = run(scene).frames;
  const holding = F.filter((f) => f.tree.held === "husband");

  test(`${label}: while he holds the tree, each drawn hand is on the bundle`, () => {
    for (const f of holding) for (const [i, arm] of drawn(f.actors.husband).arms.entries()) {
      if (f.actors.husband.pose[`h${i}free`] > 0) continue; // letting go, or free
      const st = stationNearest(f.tree, arm.hand);
      assert.ok(st >= 0.04 && st <= LENGTH - 0.04, `a hand is off the end of the tree at ${f.t} s`);
      assert.ok(Math.abs(outside(f.tree, arm.hand)) <= 0.03, `a hand is ${outside(f.tree, arm.hand).toFixed(3)} m off the bundle at ${f.t} s`);
    }
  });

  test(`${label}: no hand is asked for past his reach, and none held folded into his armpit`, () => {
    for (const f of F) {
      const h = f.actors.husband, R = drawn(h);
      if (h.pose.hands !== 1) continue;
      for (const [i, arm] of R.arms.entries()) {
        if (h.pose[`h${i}free`] >= 1) continue;
        const want = R.upper(h.pose[`h${i}x`], -h.pose[`h${i}y`], h.pose[`h${i}s`]), d = len(sub(want, arm.shoulder));
        assert.ok(d <= ARM + 1e-6, `a hand is asked for ${d.toFixed(3)} m from its shoulder at ${f.t} s`);
        if (f.tree.held === "husband") assert.ok(d >= 0.35 * ARM, `an arm is folded to ${d.toFixed(3)} m at ${f.t} s`);
      }
    }
  });

  test(`${label}: his arms never pass through his own body`, () => {
    for (const f of F) {
      const h = f.actors.husband;
      if (h.riding) continue;
      // Beyond its socket: more than 10 cm from the shoulder, where the arm joins the body.
      for (const arm of drawn(h).arms) for (const [a, b] of [[arm.shoulder, arm.elbow], [arm.elbow, arm.hand]]) for (let k = 0.25; k <= 1; k += 0.25) {
        const w = a.map((v, j) => v + (b[j] - v) * k), p = inFrame(h, w);
        if (len(sub(w, arm.shoulder)) < 0.1) continue;
        // An arm is drawn about 11 cm thick: lying against his chest, its centre
        // line may be 3 cm inside the torso's rounded box; deeper, it is through him.
        assert.ok(inTorso(h.pose, p) <= 0.03, `an arm is ${inTorso(h.pose, p).toFixed(3)} m inside his torso at ${f.t} s`);
      }
    }
  });

  // A netted bundle gives where an arm clamps it: up to SQUASH.
  test(`${label}: no arm passes through the bundle (it gives SQUASH under a clamping arm)`, () => {
    for (const f of holding) for (const [i, arm] of drawn(f.actors.husband).arms.entries()) {
      if (f.actors.husband.pose[`h${i}free`] > 0) continue;
      for (const [a, b] of [[arm.shoulder, arm.elbow], [arm.elbow, arm.hand]]) for (let k = 0.1; k < 0.85; k += 0.1) {
        const p = a.map((v, j) => v + (b[j] - v) * k);
        assert.ok(outside(f.tree, p) >= -SQUASH - 1e-9, `an arm is ${(-outside(f.tree, p)).toFixed(3)} m inside the bundle at ${f.t} s`);
      }
    }
  });

  test(`${label}: the bundle never passes through his body or his legs`, () => {
    // In his own frame: his torso as he leans (inTorso) and his legs (from
    // the ground to his hips, between his hips' outsides, a thigh's
    // thickness forward and back).
    const legs = (ROBOT.hipSpread + 5) * M, thigh = 0.1;
    const into = (p, box) => Math.hypot(Math.max(0, Math.abs(p[0]) - box.f), Math.max(0, p[1] - box.hi, box.lo - p[1]), Math.max(0, Math.abs(p[2]) - box.s));
    for (const f of holding) {
      const h = f.actors.husband, hip = (h.pose.hip ?? 52) * M, legBox = { f: thigh, s: legs, lo: 0, hi: hip };
      for (const st of STATIONS) {
        // Clamped by his arm (its wrap), it is squeezed against his ribs (SQUASH); else it may press 2 cm.
        const tucked = f.tree.grip.contacts[3] > 0.5;
        const p = inFrame(h, pointAt(f.tree, st)), r = radiusOf(st) - (tucked ? SQUASH : 0.02) - 1e-9;
        assert.ok(into(p, legBox) >= r, `the tree is ${(r - into(p, legBox)).toFixed(3)} m into his legs at ${f.t} s`);
        assert.ok(-inTorso(h.pose, p) >= r, `the tree is ${(r + inTorso(h.pose, p)).toFixed(3)} m into his body at ${f.t} s`);
      }
    }
  });

  test(`${label}: the bundle never passes through the truck or the ground`, () => {
    for (const f of F) {
      if (!f.tree.inBed) assert.ok(lowest(f.tree, () => 0) >= -1e-6, `the tree is in the ground at ${f.t} s`);
      const t = f.truck, fw = [Math.sin(t.heading), Math.cos(t.heading)], c = Math.cos(f.tree.pitch ?? 0);
      for (const st of STATIONS) {
        const p = pointAt(f.tree, st), r = radiusOf(st), rx = p[0] - t.x, rz = p[2] - t.z;
        const behind = -(rx * fw[0] + rz * fw[1]), side = rx * fw[1] - rz * fw[0];
        if (Math.abs(side) > 0.9 + r || behind > TRUCK.wheelToTailgate + r || behind < -TRUCK.wheelToBumper) continue;
        assert.ok(behind >= TRUCK.wheelToBedFront - 1e-6, `the tree is in the cab at ${f.t} s`);
        assert.ok(p[1] - r * c >= TRUCK.bedFloor - 0.01, `the tree is ${(TRUCK.bedFloor - p[1] + r * c).toFixed(3)} m into the bed's floor at ${f.t} s`);
        if (behind <= TRUCK.wheelToTailgate) assert.ok(Math.abs(side) + r <= TRUCK.bedHalfWidth + 0.02 || p[1] - r >= TRUCK.bedWallTop, `the tree is in the bed's side at ${f.t} s`);
      }
    }
  });

  test(`${label}: the tree moves continuously`, () => {
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1].tree, b = F[i].tree;
      if (a.inBed && b.inBed && !b.held && !(a.slide > 0)) continue; // riding the truck (arrival.test holds that)
      // In his hands it goes as quick as he does (actors/husband.mjs quickness).
      const quick = Math.max(...[F[i - 1], F[i]].map((f) => quickness(scene.cast.husband.steps[f.actors.husband.step])));
      for (const st of [0, CG_FROM_BASE, LENGTH]) {
        const d = len(sub(pointAt(b, st), pointAt(a, st)));
        assert.ok(d <= 2.6 * quick * DT, `the tree jumps ${d.toFixed(3)} m at ${F[i].t} s`);
      }
      assert.ok(Math.abs(wrap(b.heading - a.heading)) <= 2.45 * quick * DT, `the tree turns too fast at ${F[i].t} s`);
    }
  });

  test(`${label}: the tree is always supported: on the bed with its centre of gravity inside its end, or held off the bed at its centre of gravity, a hand under it, an arm over it or squeezed, or falling or resting`, () => {
    for (const f of F) {
      const tr = f.tree;
      if (tr.inBed && !tr.held) {
        const t = f.truck, cg = pointAt(tr, CG_FROM_BASE), behind = (t.x - cg[0]) * Math.sin(t.heading) + (t.z - cg[2]) * Math.cos(t.heading);
        assert.ok(behind <= TRUCK.wheelToTailgate - 0.1, `the tree lies on the bed's edge at ${f.t} s`);
      } else if (tr.held && !tr.inBed) {
        const c = tr.grip.contacts, [a0, b0] = [c.slice(0, 4), c.slice(4, 8)];
        assert.ok(Math.abs(tr.grip.station - CG_FROM_BASE) <= 0.12, `he holds the tree ${(tr.grip.station - CG_FROM_BASE).toFixed(2)} m from its centre of gravity at ${f.t} s`);
        // Held up: a hand under it within 15 cm of its centre of gravity, or
        // a hand either side squeezing it, the centre of gravity between them.
        const st = [a0, b0].map(([along]) => tr.grip.station - along), between = (st[0] - CG_FROM_BASE) * (st[1] - CG_FROM_BASE) <= 0;
        const under = [a0, b0].some(([along, up]) => up < 0 && Math.abs(tr.grip.station - along - CG_FROM_BASE) <= 0.15);
        assert.ok(under || (a0[2] * b0[2] <= -0.4 && between), `nothing holds the tree up at ${f.t} s`);
      }
    }
  });

  test(`${label}: on foot, his hands move smoothly against his body; holding the tree or standing, no faster than 1.5 m/s (his quickness times that; yanking it, as fast as its slide needs)`, () => {
    for (let i = 1; i < F.length; i++) {
      const p = F[i - 1].actors.husband, q = F[i].actors.husband;
      if (p.riding || q.riding) continue;
      const a = drawn(p).arms, b = drawn(q).arms, still = Math.abs(p.speed) < 0.05 && Math.abs(q.speed) < 0.05;
      const held = F[i].tree.held === "husband" && F[i - 1].tree.held === "husband";
      const quick = Math.max(...[p, q].map((h) => quickness(scene.cast.husband.steps[h.step])));
      // Yanking it, his hands go as fast as its slide needs: no slide in the
      // bed is longer than half its length.
      const yanking = scene.cast.husband.steps[p.step]?.do === "yanks it out", YANKED = Math.sqrt(2 * SLIDE_DECEL * (LENGTH / 2));
      for (const k of [0, 1]) {
        const d = len(sub(inFrame(q, b[k].hand), inFrame(p, a[k].hand)));
        const free = q.pose[`h${k}free`] >= 1 && !still;
        const most = yanking ? YANKED : ((held && !free) || still ? 1.5 : 2.6) * quick;
        assert.ok(d <= most * DT, `a hand moves ${(d / DT).toFixed(2)} m/s at ${F[i].t} s`);
      }
    }
  });

  test(`${label}: "the tree is off the truck" is made the frame after it is clear of the truck`, () => {
    const i = madeAt(F, "the tree is off the truck");
    assert.ok(i > 1, "the tree never comes off the truck");
    assert.ok(offTruck(F[i - 1].tree, F[i - 1].truck) && !offTruck(F[i - 2].tree, F[i - 2].truck));
  });
}

test("scene 1a: as he carries the tree, the camera sees his face and his feet past it, and the tree whole", () => {
  const F = run(arrival).frames, step = arrival.cast.husband.steps.findIndex((s) => s.do === "carries it");
  const carrying = F.filter((f) => f.actors.husband.step === step);
  assert.ok(carrying.length > 30, "he never carries it");
  for (const f of carrying) {
    const C = lens(f.camera).position, R = drawn(f.actors.husband);
    const face = R.headAt(ROBOT.headDepth / 2 * 0 + 0, ROBOT.neck + ROBOT.headH / 2, 0);
    for (const [what, p] of [["his face", face], ["his left foot", R.legs[0].foot], ["his right foot", R.legs[1].foot]]) {
      let nearest = Infinity;
      for (let k = 0.05; k < 0.999; k += 0.01) nearest = Math.min(nearest, outside(f.tree, C.map((v, j) => v + (p[j] - v) * k)));
      assert.ok(nearest > 0, `the tree hides ${what} at ${f.t} s`);
    }
    // Seen whole: no part of it hidden behind his body.
    const h = f.actors.husband;
    for (let st = 0; st <= LENGTH; st += 0.1) {
      const q = pointAt(f.tree, st);
      for (let k = 0.9; k < 0.999; k += 0.005) assert.ok(inTorso(h.pose, inFrame(h, C.map((v, j) => v + (q[j] - v) * k))) <= 0, `his body hides the tree at ${f.t} s`);
    }
  }
});

for (const [label, scene] of [["the study", study], ["scene 1a", arrival]]) {
  test(`${label}: he comes to the tree on his side of it, never round behind it`, () => {
    const F = run(scene).frames, take = scene.cast.husband.steps.findIndex((s) => s.do === "takes hold of the tree");
    for (const f of F) {
      const h = f.actors.husband, t = f.truck;
      if (h.riding || h.step > take) continue;
      // His side of the truck's middle line, behind its bed: left (negative) for a right-handed man.
      const rx = h.x - t.x, rz = h.z - t.z, side = rx * Math.cos(t.heading) - rz * Math.sin(t.heading);
      assert.ok(side < 0, `he is round behind the tree at ${f.t} s`);
    }
  });

  // The director: his feet land square as he walks round to the tailgate,
  // and from there to the drop he twists and leans instead of shuffling his
  // feet. Once he is under way (half a metre walked), no one turn on the
  // spot (standing, under 5 cm/s) is over 0.3 radians: that leaves the
  // small pivots that square him up, and none of the old spins.
  test(`${label}: from his first steps to the drop, he never turns on the spot more than 0.3 radians at a time`, () => {
    const F = run(scene).frames, setting = scene.cast.husband.steps.findIndex((s) => s.do === "sets it down");
    let start, spin = 0, prev;
    for (const f of F) {
      const h = f.actors.husband;
      if (h.riding || h.step > setting) { prev = undefined; continue; }
      start = start ?? h.odometer;
      if (prev && h.odometer - start > 0.5 && Math.abs(h.speed) < 0.05) spin += Math.abs(wrap(h.heading - prev));
      else spin = 0;
      assert.ok(spin <= 0.3, `he turns ${spin.toFixed(2)} radians on the spot by ${f.t} s`);
      prev = h.heading;
    }
  });
}

test("he never looks at the camera; in scene 1a he looks at the dog at least twice, and down the road as he sets the tree down", () => {
  // Looking at it: his gaze (his face's heading, tipped down by his head's
  // tilt and half his lean) within 20 degrees of it, from his eyes.
  const AT = (20 * Math.PI) / 180, EYES = 1.55;
  const gaze = (h) => { const yaw = h.heading + (h.pose.twist ?? 0) + (h.pose.headTurn ?? 0), down = (h.pose.headTilt ?? 0) + (h.pose.lean ?? 0) / 2; return [Math.sin(yaw) * Math.cos(down), -Math.sin(down), Math.cos(yaw) * Math.cos(down)]; };
  const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0) / (len(a) * len(b)))));
  for (const scene of [study, arrival]) {
    const F = run(scene).frames;
    let glances = 0, onDog = false, downTheRoad = false;
    const setting = scene.cast.husband.steps.findIndex((s) => s.do === "sets it down");
    for (const f of F) {
      const h = f.actors.husband;
      if (h.riding) continue;
      const face = h.heading + (h.pose.twist ?? 0) + (h.pose.headTurn ?? 0), C = lens(f.camera).position;
      assert.ok(angle(gaze(h), [C[0] - h.x, C[1] - EYES, C[2] - h.z]) > AT, `he looks at the camera at ${f.t} s`);
      const d = f.actors.dog;
      // Looking at the dog: his gaze within 10 degrees of the dog's middle, his head turned to it.
      const now = !!d && angle(gaze(h), [d.x - h.x, 0.4 - EYES, d.z - h.z]) < AT / 2 && Math.abs(h.pose.headTurn ?? 0) > 0.1;
      if (now && !onDog) glances++;
      onDog = now;
      // Down the road: his gaze within 10 degrees of the street 15 m east of him, his head turned to it, from when he starts setting it down.
      if (h.step >= setting && angle(gaze(h), [15, 1.0 - EYES, -h.z]) < AT / 2 && Math.abs(h.pose.headTurn ?? 0) > 0.1) downTheRoad = true;
    }
    if (scene === arrival) assert.ok(glances >= 2, `he looks at the dog ${glances} times`);
    if (scene === arrival) assert.ok(downTheRoad, "he never looks down the road as he sets the tree down");
  }
});

for (const [label, scene] of [["the study", study], ["scene 1a", arrival]]) {
  test(`${label}: as he carries it, the tree is tucked under his arm: his elbow outside it and below his shoulder, his upper arm over its outer side`, () => {
    const F = run(scene).frames, step = scene.cast.husband.steps.findIndex((s) => s.do === "carries it");
    const carrying = F.filter((f) => f.actors.husband.step === step);
    assert.ok(carrying.length > 30, "he never carries it");
    for (const f of carrying) {
      const h = f.actors.husband, arm = drawn(h).arms[1], st = f.tree.grip.station;
      const axis = inFrame(h, pointAt(f.tree, st)), r = radiusOf(st), shoulder = inFrame(h, arm.shoulder), elbow = inFrame(h, arm.elbow);
      assert.ok(elbow[2] >= axis[2] + r - SQUASH, `his elbow is inside the tree's outer side at ${f.t} s`);
      assert.ok(elbow[1] < shoulder[1] - 0.05, `his elbow is not below his shoulder at ${f.t} s`);
      const mid = arm.shoulder.map((v, j) => (v + arm.elbow[j]) / 2), m = inFrame(h, mid);
      assert.ok(m[1] > axis[1] && m[2] > axis[2], `his upper arm is not over the tree's outer side at ${f.t} s`);
    }
  });
}
