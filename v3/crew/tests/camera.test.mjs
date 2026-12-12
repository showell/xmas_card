// The crew's tests on the demo world: pointing north, composing for a half
// pane, the subjects in frame, the drift, the fall, and the planted errors
// (a casual west, a first-person shot, a subject cut off).
import test from "node:test";
import assert from "node:assert/strict";
import { camera, checkFraming, drift, headingOf, CrewError, COMPASS_SLACK_DEGREES } from "../camera.mjs";
import { project, boxOnScreen } from "../projection.mjs";
import { subjectBox } from "../camera.mjs";
import { demoSolved, DEMO_SHOTS } from "../../demo/demo.mjs";
import { worldAt } from "../../world/snapshot.mjs";

const solved = demoSolved(), plan = solved.plan;
const FULL = { rect: { x: 0, y: 0, w: 1, h: 1 } }, HALF = { rect: { x: 0.5, y: 0, w: 0.5, h: 1 } };
const throwsCrew = (fn, fragment) => assert.throws(fn, (e) => e instanceof CrewError && e.role === "camera crew" && e.message.includes(fragment));
const times = (a, b, step = 0.5) => { const out = []; for (let t = a; t <= b + 1e-9; t += step) out.push(t); return out; };

test("every demo shot points generally north and keeps its subjects whole, full screen and half", () => {
  const spans = { "lawn wide": [0, 6], "at the door": [4, 7], "living room": [11.5, 14.7], "kitchen": [0, 14], "from above": [10, 14] };
  for (const [name, [a, b]] of Object.entries(spans)) {
    for (const t of times(a, b)) for (const pane of [FULL, HALF]) {
      const w = worldAt(solved, t), cam = camera(DEMO_SHOTS[name], w, pane, plan);
      assert.ok(Math.abs(headingOf(cam)) <= COMPASS_SLACK_DEGREES, `${name} at ${t}: heading ${headingOf(cam)}`);
      checkFraming(DEMO_SHOTS[name], w, cam);
    }
  }
});

test("a camera composes for its pane: a half pane gets a narrower lens or steps back", () => {
  const w = worldAt(solved, 12);
  const full = camera(DEMO_SHOTS["kitchen"], w, FULL, plan), half = camera(DEMO_SHOTS["kitchen"], w, HALF, plan);
  assert.deepEqual(full.position, half.position, "the tripod stays on its wall");
  assert.ok(Math.abs(full.aspect - 16 / 9) < 1e-9 && Math.abs(half.aspect - 8 / 9) < 1e-9);
  // The same subjects fill the narrow frame across: their width on screen is
  // a similar share of each frame.
  const share = (cam) => { const p = project(cam, 900 * cam.aspect, 900); const bs = ["wife", "oven"].map((s) => boxOnScreen(p, subjectBox(w, s))); return (Math.max(...bs.map((b) => b.x1)) - Math.min(...bs.map((b) => b.x0))) / p.W; };
  assert.ok(half.fovDegrees < full.fovDegrees * 0.75, `half ${half.fovDegrees} vs full ${full.fovDegrees}`);
  assert.ok(share(half) >= share(full) - 1e-9 && share(half) < 0.95, `half ${share(half)} vs full ${share(full)}`);
  const hfull = camera(DEMO_SHOTS["lawn wide"], worldAt(solved, 2), FULL, plan), hhalf = camera(DEMO_SHOTS["lawn wide"], worldAt(solved, 2), HALF, plan);
  assert.ok(hhalf.position[2] < hfull.position[2], "the handheld steps back for a half pane");
});

test("the tripod stands with its back almost to its room's south wall, at a height below her eye level", () => {
  const cam = camera(DEMO_SHOTS["living room"], worldAt(solved, 12), FULL, plan), room = plan.rooms.get("living room");
  assert.ok(cam.position[2] > room.z0 && cam.position[2] - room.z0 < 0.3);
  assert.ok(cam.position[1] > 0.8 && cam.position[1] < 1.45);
});

test("the handheld drift is a slow breath: deterministic, a few centimetres, smooth", () => {
  assert.deepEqual(drift(3.21), drift(3.21));
  for (const t of times(0, 12, 0.1)) {
    const d = drift(t), e = drift(t + 1 / 30);
    assert.ok(Math.hypot(...d.position) < 0.05);
    assert.ok(Math.hypot(...d.position.map((v, i) => v - e.position[i])) < 0.005, "under 5 mm a frame");
  }
  const w = worldAt(solved, 2);
  assert.deepEqual(camera(DEMO_SHOTS["lawn wide"], w, FULL, plan), camera(DEMO_SHOTS["lawn wide"], w, FULL, plan));
});

test("the aerial looks down from high with north at the frame's top", () => {
  const cam = camera(DEMO_SHOTS["from above"], worldAt(solved, 12), FULL, plan);
  assert.ok(cam.position[1] > 8);
  assert.ok(Math.abs(headingOf(cam)) < 1);
  const p = project(cam, 1600, 900), south = p.project([10, 0, 10]), north = p.project([10, 0, 18]);
  assert.ok(north.y < south.y, "north is up the frame");
});

test("the knocked-over fall drops the camera, rolls it and tips its aim up", () => {
  const shot = { ...DEMO_SHOTS["lawn wide"], moves: [{ kind: "fall", at: 2, seconds: 0.6 }] };
  const before = camera(shot, worldAt(solved, 1.9), FULL, plan), after = camera(shot, worldAt(solved, 2.7), FULL, plan);
  assert.equal(before.rollRadians, 0);
  assert.ok(after.rollRadians > 1 && after.position[1] < 0.4 && after.aim[1] > before.aim[1] + 2);
});

test("a yaw turns the aim; a tighten narrows the lens", () => {
  const w = worldAt(solved, 12), base = DEMO_SHOTS["living room"];
  const yawed = camera({ ...base, moves: [{ kind: "yaw", from: 10, to: 11, degrees: 10 }] }, w, FULL, plan);
  assert.ok(Math.abs(headingOf(yawed) - headingOf(camera(base, w, FULL, plan)) - 10) < 1e-6);
  const tight = camera({ ...base, moves: [{ kind: "tighten", from: 10, to: 11, factor: 2 }] }, w, FULL, plan);
  assert.ok(tight.fovDegrees < camera(base, w, FULL, plan).fovDegrees * 0.65);
});

test("planted: a heading west without a why; a first-person camera; a subject cut off; a camera pointing south", () => {
  const w = worldAt(solved, 2);
  throwsCrew(() => camera({ ...DEMO_SHOTS["lawn wide"], heading: "west" }, w, FULL, plan), "says why");
  // Near miss: the named exception, with its why, passes the compass.
  const west = { camera: "over the shoulder", subjects: ["robot"], looksAt: [2, 3.5], framing: "medium", heading: "west", why: "he looks back toward the truck" };
  const wc = camera(west, w, FULL, plan);
  assert.ok(Math.abs(headingOf(wc) + 90) < 45);
  checkFraming(west, w, wc);
  const r = w.objects.get("robot").place.point;
  throwsCrew(() => checkFraming(DEMO_SHOTS["lawn wide"], w, { position: [r[0], 1.4, r[1]], aim: [r[0], 1.4, r[1] + 5], fovDegrees: 50, rollRadians: 0, aspect: 16 / 9 }), "first-person");
  const tight = { ...DEMO_SHOTS["lawn wide"], moves: [{ kind: "tighten", from: 0, to: 0.1, factor: 6 }] };
  throwsCrew(() => checkFraming(tight, w, camera(tight, w, FULL, plan)), "in frame");
  const cam = camera(DEMO_SHOTS["lawn wide"], w, FULL, plan);
  throwsCrew(() => checkFraming(DEMO_SHOTS["lawn wide"], w, { ...cam, aim: [cam.position[0], cam.aim[1], cam.position[2] - 5] }), "degrees from north");
  // The tripod can't frame him from its wall while he is still in the hall.
  const w9 = worldAt(solved, 9);
  throwsCrew(() => checkFraming(DEMO_SHOTS["living room"], w9, camera(DEMO_SHOTS["living room"], w9, FULL, plan)), "staging question");
});
