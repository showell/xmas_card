// The dog's rig (draw/dog3d.mjs) seen from the camera: every angle shows
// what it should. Facing away, the back of his head and no face; side on,
// one eye; three quarters toward us, both; lying, his head above his back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rig, eyesSeen } from "../draw/dog3d.mjs";
import { lens, start, POSITION } from "../crew/tripod.mjs";
import { project } from "../../v3/crew/projection.mjs";

const cam = project(lens(start()), 1600, 900);
const at = [POSITION[0], POSITION[2] + 25];
const dog = (heading, posture = "lying") => ({ x: at[0], z: at[1], heading, speed: 0, odometer: 0, posture, pose: { wag: 0, down: posture === "lying" ? 1 : 0 }, look: null });
// The camera is due south of him: heading pi faces it.
const VIEWS = { "south-west": -0.75 * Math.PI, west: -0.5 * Math.PI, "north-west": -0.25 * Math.PI, north: 0, "north-east": 0.25 * Math.PI };

test("facing away, we see the back of his head and no face", () => {
  for (const h of [VIEWS.north, VIEWS["north-west"], VIEWS["north-east"]]) assert.equal(eyesSeen(cam, rig(dog(h), 0)), 0, `eyes seen at heading ${h.toFixed(2)}`);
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
