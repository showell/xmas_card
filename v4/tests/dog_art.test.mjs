// The dog's rig (actors/dog/rig.mjs) seen from the scene's wide camera, the
// dog 25 m due north of it. Its invariants: facing away, we see the back of his head
// above his back and one eye peeking over its crown; side on, one eye; three
// quarters toward us, both; and at every heading from south-west to
// north-east, lying, moving or standing, all his parts are in front of the
// camera, his paws on the ground and his head above them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rig } from "../actors/dog/rig.mjs";
import { eyesSeen, eyesShown } from "../draw/dog/eyes.mjs";
import { lens } from "../crew/tripod.mjs";
import { CAMERA, TRIPOD } from "../scenes/truck_arrival_marks.mjs";
import { project } from "../crew/projection.mjs";

const cam = project(lens(CAMERA()), 1600, 900);
const at = [TRIPOD[0], TRIPOD[2] + 25];
const dog = (heading, posture = "lying") => ({ x: at[0], z: at[1], heading, speed: 0, odometer: 0, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0 }, look: null });
// The camera is due south of him: heading pi faces it.
const VIEWS = { "south-west": -0.75 * Math.PI, west: -0.5 * Math.PI, "north-west": -0.25 * Math.PI, north: 0, "north-east": 0.25 * Math.PI };

test("facing away, we see the back of his head, and still one eye, peeking over its crown", () => {
  for (const h of [VIEWS.north, VIEWS["north-west"], VIEWS["north-east"]]) {
    const R = rig(dog(h), 0);
    assert.equal(eyesSeen(cam, R), 0, `eyes face us at heading ${h.toFixed(2)}`);
    const shown = eyesShown(cam, R);
    assert.ok(shown.length === 1 && shown[0].peek, `no eye peeks at heading ${h.toFixed(2)}`);
  }
  // The back of his head shows above his back.
  const R = rig(dog(VIEWS.north), 0), top = (p, r) => cam.project([p[0], p[1] + r, p[2]]).y;
  assert.ok(top(R.skull.c, R.skull.r) < Math.min(...R.body.map((b) => top(b.c, b.r))), "his head is hidden behind his back");
});

test("side on, one eye; three quarters toward us, both", () => {
  assert.equal(eyesSeen(cam, rig(dog(VIEWS.west), 0)), 1);
  assert.equal(eyesSeen(cam, rig(dog(VIEWS["south-west"]), 0)), 2);
});

test("every view between south-west and north-east draws: all his parts in front of the camera", () => {
  for (let h = -0.75 * Math.PI; h <= 0.25 * Math.PI + 1e-9; h += Math.PI / 16) for (const posture of ["lying", "move", "stand"]) {
    const R = rig(dog(h, posture), 0);
    const pts = [...R.body.map((b) => b.c), R.skull.c, ...R.legs.flatMap((l) => l.pts), ...R.tail, ...R.ears.flat()];
    assert.ok(pts.every((p) => cam.project(p)), `heading ${h.toFixed(2)} ${posture}`);
    // Standing or lying, his paws are on the ground and his head above them.
    assert.ok(R.legs.every((l) => l.pts[l.pts.length - 1][1] < 0.06) && R.skull.c[1] > 0.3, `heading ${h.toFixed(2)} ${posture}`);
  }
});
