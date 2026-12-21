// The painter's order by construction (draw/cover_order.mjs,
// world/boxes.mjs), on boxes set out by hand: who covers whom, when
// neither can, and the three faults it refuses (overlap in space, objects
// that can't be ordered whole, a circle).
import { test } from "node:test";
import assert from "node:assert/strict";
import { box, apart } from "../world/boxes.mjs";
import { covers, coverOrder, sortCovers } from "../draw/cover_order.mjs";
import { project } from "../crew/projection.mjs";

const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// A box standing on the ground at [x, z], w wide, h high, d deep.
const block = (x, z, w = 0.4, h = 1.8, d = 0.4) => box([x, h / 2, z], AXES, [w / 2, h / 2, d / 2]);
// A camera 10 m south of the origin, eye high, looking north.
const cam = project({ position: [0, 1.6, -10], aim: [0, 1, 0], fovDegrees: 50 }, 1600, 900);
const names = (objs) => objs.map((o) => o.name);

test("the nearer of two boxes in line covers the further, so it is painted after it", () => {
  assert.equal(covers(cam.C, block(0, 0), block(0, 5)), "a");
  assert.deepEqual(names(coverOrder(cam, [{ name: "near", pieces: [block(0, 0)] }, { name: "far", pieces: [block(0, 5)] }])), ["far", "near"]);
});

test("boxes apart on the pane get no order between them; the further is painted first only to be steady", () => {
  const order = coverOrder(cam, [{ name: "left", pieces: [block(-3, 0)] }, { name: "right", pieces: [block(3, 4)] }]);
  assert.deepEqual(names(order), ["right", "left"]);
});

test("with the eye between two boxes, neither can cover the other", () => {
  assert.equal(covers([0, 1, 0], block(0, -5), block(0, 5)), null);
});

test("two boxes that touch, seen along where they meet, can't cover each other", () => {
  // A wall on a bed and a wheel outside it below, touching along one edge (as the truck's bed side
  // and its rear wheel): from above and outside, one plane between them has the eye on the wall's
  // side (above), another on the wheel's (outside).
  const wall = box([-0.84, 1.0, 0], AXES, [0.06, 0.2, 0.5]), wheel = box([-1.0, 0.4, 0], AXES, [0.1, 0.4, 0.5]);
  assert.equal(covers([-3, 3, 0], wall, wheel), null);
});

test("two objects overlapping in space stop the order, named", () => {
  assert.throws(() => coverOrder(cam, [{ name: "him", pieces: [block(0, 0)] }, { name: "truck", pieces: [block(0.2, 0.1)] }]), /him and truck overlap in space/);
});

test("two objects that can't be ordered whole stop the order, named", () => {
  // Each has a piece in front of a piece of the other, in line from the camera.
  const A = { name: "A", pieces: [block(-1, 0), block(1, 10)] }, B = { name: "B", pieces: [block(-1, 5), block(1, 5)] };
  assert.throws(() => coverOrder(cam, [A, B]), /A and B can't be ordered whole/);
});

test("an order in a circle stops, naming it", () => {
  assert.throws(() => sortCovers(["a", "b", "c"], [["a", "b"], ["b", "c"], ["c", "a"]], () => 0), /circle: a is covered by b is covered by c is covered by a/);
});

test("two boxes whose plain bounds overlap, one turned, are still found apart along the diagonal", () => {
  const s = Math.SQRT1_2, turned = box([1, 0, 1], [[s, 0, s], [0, 1, 0], [-s, 0, s]], [0.5, 0.5, 0.5]);
  const r = apart(box([0, 0, 0], AXES, [0.5, 0.5, 0.5]), turned);
  assert.ok(r, "found apart");
  assert.ok(Math.abs(Math.abs(r.axis[0]) - s) < 1e-9 && Math.abs(Math.abs(r.axis[2]) - s) < 1e-9, `along the diagonal, not ${r.axis}`);
  assert.equal(apart(box([0, 0, 0], AXES, [0.5, 0.5, 0.5]), box([0.9, 0, 0], AXES, [0.5, 0.5, 0.5])), null);
});
