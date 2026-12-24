// The painter's order by construction (docs/depth-order.md), on scene truck-arrival:
// every frame can be painted in the cover order (no two hulls pass into
// each other, no circle, no two groups interleave: each would stop the
// frame), and a body beside the truck is painted over it or under it as
// geometry says: over it from its near side, under it from its far side;
// and at the front door she is painted every frame, the step under her feet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { paintOrder } from "../draw/draw.mjs";
import { groupFigure } from "../draw/group.mjs";
import { onPane } from "../draw/cover_order.mjs";
import { truckHulls, truckPartNames, robotHull } from "../world/hulls.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { project } from "../crew/projection.mjs";
import { lens } from "../crew/tripod.mjs";
import * as arrival from "../scenes/truck_arrival.mjs";
import { isOutdoors } from "../world/places.mjs";

const W = 1600, H = 900;
const F = run(arrival).frames;

test("scene truck-arrival: every frame is painted in the cover order", () => {
  for (const f of F) assert.doesNotThrow(() => paintOrder(f, lens(f.camera), W, H), `at ${f.t} s`);
});

// From the engine cut till she has shut the door, she stands by it, steps out through it and back.
const stop = F.findIndex((f) => f.sounds.some((s) => s.name === "the truck stops"));
const shuts = arrival.cast.wife.steps.findIndex((s) => s.do === "shuts the door");
const atTheDoor = F.filter((f, i) => i >= stop && f.actors.wife.step <= shuts);

test("Steve: \"At frame 180, she completely disappears for a frame\": at the door, she is painted every frame, inside the doorway or, out on the step, over it", () => {
  assert.ok(atTheDoor.some((f) => isOutdoors([f.actors.wife.x, f.actors.wife.z])), "she never steps out");
  for (const f of atTheDoor) {
    const order = paintOrder(f, lens(f.camera), W, H), at = (n) => order.findIndex((p) => p.name === n), doorway = order[at("front doorway")];
    assert.ok(doorway, `no doorway painted at ${f.t.toFixed(3)} s`);
    if (isOutdoors([f.actors.wife.x, f.actors.wife.z])) assert.ok(at("wife") > at("front doorway"), `the doorway is painted over her at ${f.t.toFixed(3)} s`);
    else assert.ok(doorway.inside.includes("wife"), `she isn't painted in the doorway at ${f.t.toFixed(3)} s`);
  }
});

test("Steve: \"there are depth errors with her foot and the step\": out on the step, the step is under her feet every frame", () => {
  for (const f of atTheDoor) {
    if (!isOutdoors([f.actors.wife.x, f.actors.wife.z])) continue;
    const order = paintOrder(f, lens(f.camera), W, H), at = (n) => order.findIndex((p) => p.name === n);
    assert.ok(at("front step") >= 0 && at("front step") < at("wife"), `the step is painted over her at ${f.t.toFixed(3)} s`);
  }
});

// Him standing beside the parked truck's cab, `right` metres to its right (the camera's side) or its
// left, nothing else moved: for each piece of him that meets the cab on the pane, is it painted after
// (over) the cab? (Pieces that don't meet it may go either side of it.)
const meets = (p, q) => p && q && p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1;
function overTheCab(right) {
  // (The moment the truck stops, parked, the camera still on the wide.)
  const f = structuredClone(F.find((g) => g.sounds.some((s) => s.name === "the truck stops"))), t = f.truck, h = f.actors.husband;
  Object.assign(h, { riding: false, pose: { ...h.pose, hands: 0 } });
  const [fx, fz] = [Math.sin(t.heading), Math.cos(t.heading)], ahead = -0.5;
  Object.assign(h, { x: t.x + fz * right + fx * ahead, z: t.z - fx * right + fz * ahead, heading: Math.PI, speed: 0 });
  const cam = project(lens(f.camera), W, H), order = groupFigure(cam, f).order, cab = order.indexOf("truck's cab");
  const cabOnPane = onPane(cam, truckHulls(t)[truckPartNames(t).indexOf("cab")]);
  const pieces = robotHull(h, robotPose("husband", h, SCALE), SCALE, false).filter((b) => meets(onPane(cam, b), cabOnPane));
  assert.ok(pieces.length > 0, "the case is set up: he and the cab meet on the pane");
  const part = (b) => order.findIndex((n) => n.startsWith("husband's") && n.endsWith(b.name.replace(/foot$/, "shin")));
  return pieces.map((b) => order[part(b)] !== undefined && part(b) > cab);
}

test("a body beside the truck's near side is painted over its cab", () => {
  assert.ok(overTheCab(1.6).every(Boolean), "some of him is painted under the cab");
});

test("a body beside the truck's far side, the cab between him and the camera, is painted under it", () => {
  assert.ok(overTheCab(-1.6).every((over) => !over), "some of him is painted over the cab");
});

test("scene truck-arrival: getting out of the cab, on its far side from the camera, he is painted under the truck", () => {
  const out = F.filter((f) => f.actors.husband.gettingOut);
  assert.ok(out.length > 0, "he gets out");
  for (const f of out) {
    const order = groupFigure(project(lens(f.camera), W, H), f).order, last = Math.max(...order.map((n, i) => (n.startsWith("truck's") ? i : -1)));
    assert.ok(order.every((n, i) => !n.startsWith("husband's") || i < last), `some of him is painted over the truck at ${f.t} s`);
  }
});
