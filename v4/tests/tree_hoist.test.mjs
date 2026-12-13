// The tree hoist's invariants, checked on every frame of the study
// (scenes/studies/tree_hoist.mjs) and of scene 1a: his drawn hands are on
// the bundle while he holds it, and never reach past his arm's length; the
// bundle never passes through his body or the truck; it is always
// supported (on the bed with its centre of gravity inside the bed's end,
// or in his hands at its centre of gravity, or falling, or resting); his
// hands move continuously against his body; and "the tree is off the truck" is made the
// frame after it is clear. Metres and sim frames.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { DT } from "../world/clock.mjs";
import { rig } from "../draw/robot/rig.mjs";
import { SIZE as ROBOT } from "../draw/robot/build.mjs";
import { robotPose } from "../draw/figures.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { SPREAD } from "../actors/husband/hands.mjs";
import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../props/tree.mjs";
import { stationNearest, offTruck, inFrame } from "../props/tree_carry.mjs";
import { SIZE as TRUCK } from "../props/truck.mjs";
import * as study from "../scenes/studies/tree_hoist.mjs";
import * as arrival from "../scenes/arrival.mjs";

const M = SCALE / 100, ARM = (ROBOT.upper + ROBOT.fore) * M;
const drawn = (h) => rig(h, robotPose("husband", h, SCALE), SCALE);
const madeAt = (F, name) => F.findIndex((f) => f.events.some((e) => e.name === name));
// Stations every 5 cm along the bundle.
const STATIONS = Array.from({ length: Math.round(LENGTH / 0.05) + 1 }, (_, i) => i * 0.05);

for (const [label, scene] of [["the study", study], ["scene 1a", arrival]]) {
  const F = run(scene).frames;

  test(`${label}: while he holds the tree, each drawn hand is on the bundle`, () => {
    for (const f of F) {
      if (f.tree.held !== "husband") continue;
      for (const arm of drawn(f.actors.husband).arms) {
        const st = stationNearest(f.tree, arm.hand), off = Math.hypot(...pointAt(f.tree, st).map((v, j) => v - arm.hand[j]));
        assert.ok(st >= 0.04 && st <= LENGTH - 0.04, `a hand is off the end of the tree at ${f.t} s`);
        assert.ok(Math.abs(off - radiusOf(st)) <= 0.04, `a hand is ${(off - radiusOf(st)).toFixed(3)} m off the bundle at ${f.t} s`);
      }
    }
  });

  test(`${label}: his arms never stretch past their length`, () => {
    for (const f of F) for (const arm of drawn(f.actors.husband).arms) {
      const d = Math.hypot(...arm.hand.map((v, j) => v - arm.shoulder[j]));
      assert.ok(d <= ARM + 1e-6, `an arm stretches to ${d.toFixed(3)} m at ${f.t} s`);
    }
  });

  test(`${label}: the bundle never passes through his body`, () => {
    // His torso, in his own frame: half its depth forward and back, half its
    // width each side, from his hips to his shoulders. The bundle may press
    // against it by 2 cm.
    const halfDepth = (ROBOT.torsoDepth / 2) * M, halfWidth = (ROBOT.width / 2) * M;
    for (const f of F) {
      if (f.tree.held !== "husband" || f.tree.inBed) continue;
      const h = f.actors.husband, lo = (h.pose.hip ?? 52) * M, hi = lo + ROBOT.torso * M;
      for (const st of STATIONS) {
        const [a, u, s] = inFrame(h, pointAt(f.tree, st));
        const gap = Math.hypot(Math.max(0, Math.abs(a) - halfDepth), Math.max(0, Math.abs(s) - halfWidth), Math.max(0, lo - u, u - hi));
        assert.ok(gap >= radiusOf(st) - 0.02, `the tree is ${(radiusOf(st) - gap).toFixed(3)} m into his body at ${f.t} s`);
      }
    }
  });

  test(`${label}: the bundle never passes through the truck`, () => {
    for (const f of F) {
      const t = f.truck, fw = [Math.sin(t.heading), Math.cos(t.heading)];
      for (const st of STATIONS) {
        const p = pointAt(f.tree, st), r = radiusOf(st), rx = p[0] - t.x, rz = p[2] - t.z;
        const behind = -(rx * fw[0] + rz * fw[1]), side = rx * fw[1] - rz * fw[0];
        if (Math.abs(side) > 0.9 + r || behind > TRUCK.wheelToTailgate + r || behind < -TRUCK.wheelToBumper) continue;
        assert.ok(behind >= TRUCK.wheelToBedFront - 1e-6, `the tree is in the cab at ${f.t} s`);
        assert.ok(p[1] - r >= TRUCK.bedFloor - 0.01, `the tree is ${(TRUCK.bedFloor - p[1] + r).toFixed(3)} m into the bed's floor at ${f.t} s`);
        if (behind <= TRUCK.wheelToTailgate) assert.ok(Math.abs(side) + r <= TRUCK.bedHalfWidth + 0.02 || p[1] - r >= 0.95, `the tree is in the bed's side at ${f.t} s`);
      }
    }
  });

  test(`${label}: the tree is always supported: on the bed with its centre of gravity inside its end, or in his hands at its centre of gravity, or falling or resting`, () => {
    for (const f of F) {
      const tr = f.tree;
      if (tr.inBed && !tr.held) {
        const t = f.truck, cg = pointAt(tr, CG_FROM_BASE), behind = (t.x - cg[0]) * Math.sin(t.heading) + (t.z - cg[2]) * Math.cos(t.heading);
        assert.ok(behind <= TRUCK.wheelToTailgate - 0.1, `the tree lies on the bed's edge at ${f.t} s`);
      } else if (tr.held && !tr.inBed) {
        assert.ok(Math.abs(tr.grip.station - CG_FROM_BASE) <= SPREAD, `he holds the tree ${(tr.grip.station - CG_FROM_BASE).toFixed(2)} m from its centre of gravity at ${f.t} s`);
      }
    }
  });

  test(`${label}: on foot, his hands move continuously against his body`, () => {
    for (let i = 1; i < F.length; i++) {
      const p = F[i - 1].actors.husband, q = F[i].actors.husband;
      if (p.riding || q.riding) continue;
      const a = drawn(p).arms, b = drawn(q).arms;
      for (const k of [0, 1]) {
        const d = Math.hypot(...inFrame(q, b[k].hand).map((v, j) => v - inFrame(p, a[k].hand)[j]));
        assert.ok(d <= 3.0 * DT, `a hand jumps ${d.toFixed(3)} m at ${F[i].t} s`);
      }
    }
  });

  test(`${label}: "the tree is off the truck" is made the frame after it is clear of the truck`, () => {
    const i = madeAt(F, "the tree is off the truck");
    assert.ok(i > 1, "the tree never comes off the truck");
    assert.ok(offTruck(F[i - 1].tree, F[i - 1].truck) && !offTruck(F[i - 2].tree, F[i - 2].truck));
  });
}
