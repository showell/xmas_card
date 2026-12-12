// The crew's tests on the demo world: pointing north, composing for a half
// pane, every frame of the demo framed, the still tripod, the legible aerial,
// the drift, the fall, and the planted errors (a casual west, a first-person
// shot, a subject cut off, a bystander cut off, a pumping tripod, a speck).
import test from "node:test";
import assert from "node:assert/strict";
import { camera, checkFraming, drift, headingOf, tripodHold, subjectBox, CrewError, COMPASS_SLACK_DEGREES } from "../camera.mjs";
import { project, boxOnScreen } from "../projection.mjs";
import { story } from "../../demo/demo.mjs";
import { movieOf, frameAt } from "../../screen/screen.mjs";
import { worldAt } from "../../world/snapshot.mjs";

const movie = movieOf(story), solved = movie.solved, plan = solved.plan, SHOTS = movie.edit.shots;
const FULL = { rect: { x: 0, y: 0, w: 1, h: 1 } }, HALF = { rect: { x: 0.5, y: 0, w: 0.5, h: 1 } };
const throwsCrew = (fn, fragment) => assert.throws(fn, (e) => e instanceof CrewError && e.role === "camera crew" && e.message.includes(fragment));
const times = (a, b, step = 0.5) => { const out = []; for (let t = a; t <= b + 1e-9; t += step) out.push(t); return out; };

test("every pane of every demo frame passes the crew's checks: north, subjects whole, nobody cut off, all legible", () => {
  for (const m of times(0, movie.seconds, 0.1)) for (const p of frameAt(movie, m).panes) {
    const shot = SHOTS[p.shotName];
    assert.ok(Math.abs(headingOf(p.camera)) <= COMPASS_SLACK_DEGREES, `${p.shotName} at movie ${m}`);
    try { checkFraming(shot, p.world, p.camera, plan); } catch (e) { throw new Error(`movie ${m.toFixed(1)}, ${p.shotName}: ${e.message}`); }
  }
});

test("each demo shot holds full screen and half (the aerial full only: a whole house in a half pane is specks), over its story span", () => {
  const spans = { "lawn wide": [0, 6], "at the door": [4, 7], "living room": [11.5, 16], "kitchen": [11.5, 18], "from above": [16, 20] };
  for (const [name, [a, b]] of Object.entries(spans)) {
    for (const t of times(a, b)) for (const pane of name === "from above" ? [FULL] : [FULL, HALF]) {
      const w = worldAt(solved, t), cam = camera(SHOTS[name], w, pane, plan);
      checkFraming(SHOTS[name], w, cam, plan);
    }
  }
});

test("a camera composes for its pane: a half pane gets a narrower lens or steps back", () => {
  const w = worldAt(solved, 12);
  const full = camera(SHOTS["kitchen"], w, FULL, plan), half = camera(SHOTS["kitchen"], w, HALF, plan);
  assert.deepEqual(full.position, half.position, "the tripod stays on its wall");
  assert.ok(Math.abs(full.aspect - 16 / 9) < 1e-9 && Math.abs(half.aspect - 8 / 9) < 1e-9);
  const share = (cam) => { const p = project(cam, 900 * cam.aspect, 900); const bs = ["wife", "oven"].map((s) => boxOnScreen(p, subjectBox(w, s))); return (Math.max(...bs.map((b) => b.x1)) - Math.min(...bs.map((b) => b.x0))) / p.W; };
  assert.ok(half.fovDegrees < full.fovDegrees * 0.75, `half ${half.fovDegrees} vs full ${full.fovDegrees}`);
  assert.ok(share(half) >= share(full) - 1e-9 && share(half) < 0.95, `half ${share(half)} vs full ${share(full)}`);
  const hfull = camera(SHOTS["lawn wide"], worldAt(solved, 2), FULL, plan), hhalf = camera(SHOTS["lawn wide"], worldAt(solved, 2), HALF, plan);
  assert.ok(hhalf.position[2] < hfull.position[2], "the handheld steps back for a half pane");
});

test("the tripod stands with its back almost to its room's south wall, at a height below her eye level", () => {
  const cam = camera(SHOTS["living room"], worldAt(solved, 12), FULL, plan), room = plan.rooms.get("living room");
  assert.ok(cam.position[2] > room.z0 && cam.position[2] - room.z0 < 0.3);
  assert.ok(cam.position[1] > 0.8 && cam.position[1] < 1.45);
});

test("a tripod is still between its yaws: one position, aim and lens across its whole span", () => {
  for (const name of ["living room", "kitchen"]) {
    const first = camera(SHOTS[name], worldAt(solved, 11.5), FULL, plan);
    for (const t of times(11.5, 18, 0.25)) assert.deepEqual(camera(SHOTS[name], worldAt(solved, t), FULL, plan), first, `${name} at ${t}`);
  }
  // The director's explicit hold: a point and a width.
  const named = { camera: "tripod", room: "living room", subjects: ["robot"], framing: "wide", hold: { point: [14.5, 15], widthMetres: 5 } };
  const a = camera(named, worldAt(solved, 12), FULL, plan), b = camera(named, worldAt(solved, 15), FULL, plan);
  assert.deepEqual(a, b);
  assert.ok(Math.abs(a.aim[0] - 14.5) < 1e-9 && Math.abs(a.aim[2] - 15) < 1e-9);
});

test("planted: a tripod with no hold, and the old following tripod pumped its lens", () => {
  const loose = { camera: "tripod", room: "living room", subjects: ["robot", "armchair"], framing: "wide" };
  throwsCrew(() => camera(loose, worldAt(solved, 12), FULL, plan), "has no hold");
  throwsCrew(() => camera({ ...SHOTS["lawn wide"], hold: { point: [1, 1], widthMetres: 2 } }, worldAt(solved, 2), FULL, plan), "only a tripod");
  // Near miss: a hold over a single snapshot frames only that moment, so
  // two moments' holds differ; settled over the span, they are one.
  const at12 = tripodHold(loose, [worldAt(solved, 12)], plan), at15 = tripodHold(loose, [worldAt(solved, 15)], plan);
  const lens = (h) => camera({ ...loose, hold: h }, worldAt(solved, 12), FULL, plan).fovDegrees;
  assert.ok(Math.abs(lens(at12) - lens(at15)) > 1, "the per-frame framing would pump");
});

test("the handheld drift is a slow breath: deterministic, a few centimetres, smooth", () => {
  assert.deepEqual(drift(3.21), drift(3.21));
  for (const t of times(0, 12, 0.1)) {
    const d = drift(t), e = drift(t + 1 / 30);
    assert.ok(Math.hypot(...d.position) < 0.05);
    assert.ok(Math.hypot(...d.position.map((v, i) => v - e.position[i])) < 0.005, "under 5 mm a frame");
  }
  const w = worldAt(solved, 2);
  assert.deepEqual(camera(SHOTS["lawn wide"], w, FULL, plan), camera(SHOTS["lawn wide"], w, FULL, plan));
});

test("the aerial looks down from high with north at the frame's top, and every character in the house reads", () => {
  for (const t of [16, 17, 18, 19]) {
    const w = worldAt(solved, t), cam = camera(SHOTS["from above"], w, FULL, plan);
    assert.ok(cam.position[1] > 6);
    assert.ok(Math.abs(headingOf(cam)) < 1);
    const p = project(cam, 1600, 900), south = p.project([10, 0, 10]), north = p.project([10, 0, 18]);
    assert.ok(north.y < south.y, "north is up the frame");
    for (const who of ["robot", "wife"]) assert.equal(boxOnScreen(p, subjectBox(w, who)).inside, 1, `${who} in the aerial at ${t}`);
    checkFraming(SHOTS["from above"], w, cam, plan);
  }
});

test("planted: the old aerial (62 degrees down, everything a speck) fails as illegible", () => {
  const w = worldAt(solved, 17), cam = camera(SHOTS["from above"], w, FULL, plan);
  // Pulled straight back along its aim to twice the distance: the figures halve.
  const far = { ...cam, position: cam.position.map((v, i) => cam.aim[i] + 2.4 * (v - cam.aim[i])) };
  throwsCrew(() => checkFraming(SHOTS["from above"], w, far, plan), "too small to read");
});

test("the knocked-over fall drops the camera, rolls it and tips its aim up", () => {
  const shot = { ...SHOTS["lawn wide"], moves: [{ kind: "fall", at: 2, seconds: 0.6 }] };
  const before = camera(shot, worldAt(solved, 1.9), FULL, plan), after = camera(shot, worldAt(solved, 2.7), FULL, plan);
  assert.equal(before.rollRadians, 0);
  assert.ok(after.rollRadians > 1 && after.position[1] < 0.4 && after.aim[1] > before.aim[1] + 2);
});

test("a yaw turns the aim; a tighten narrows the lens", () => {
  const w = worldAt(solved, 12), base = SHOTS["living room"];
  const yawed = camera({ ...base, moves: [{ kind: "yaw", from: 10, to: 11, degrees: 10 }] }, w, FULL, plan);
  assert.ok(Math.abs(headingOf(yawed) - headingOf(camera(base, w, FULL, plan)) - 10) < 1e-6);
  const tight = camera({ ...base, moves: [{ kind: "tighten", from: 10, to: 11, factor: 2 }] }, w, FULL, plan);
  assert.ok(tight.fovDegrees < camera(base, w, FULL, plan).fovDegrees * 0.65);
});

test("planted: a character who isn't a subject, cut off at the frame's edge", () => {
  // The old "at the door": the robot and the door framed, the dog sliced at the right edge.
  const old = { camera: "handheld", subjects: ["robot", "front door"], framing: "medium", standDegrees: -20 };
  const w = worldAt(solved, 6), cam = camera(old, w, FULL, plan);
  throwsCrew(() => checkFraming(old, w, cam, plan), "dog is cut off at the frame's edge");
  // Near miss: framing him too (the demo's shot) keeps him whole.
  checkFraming(SHOTS["at the door"], w, camera(SHOTS["at the door"], w, FULL, plan), plan);
  // A character wholly out of frame is fine: tight on the door, the dog is gone.
  const tight = { camera: "handheld", subjects: ["front door"], framing: "close", standDegrees: -20 };
  const tc = camera(tight, w, FULL, plan), seen = boxOnScreen(project(tc, 800, 450), subjectBox(w, "dog"));
  if (seen.inside === 0) checkFraming(tight, w, tc, plan);
});

test("a character the shot doesn't frame may cross the frame's edge while a named yaw or tighten is under way, and only then", () => {
  // The old "at the door" cuts the dog at the right edge (above). With a
  // tighten under way at that moment, he may be on his way out of frame.
  const old = { camera: "handheld", subjects: ["robot", "front door"], framing: "medium", standDegrees: -20 };
  const w = worldAt(solved, 6), cam = camera(old, w, FULL, plan);
  checkFraming({ ...old, moves: [{ kind: "tighten", from: 5.5, to: 6.5, factor: 1 }] }, w, cam, plan);
  checkFraming({ ...old, moves: [{ kind: "yaw", from: 5.5, to: 6.5, degrees: 0 }] }, w, cam, plan);
  // Near misses: the move over, or not yet begun, he is cut off again; and a subject never may be.
  throwsCrew(() => checkFraming({ ...old, moves: [{ kind: "tighten", from: 4, to: 5, factor: 1 }] }, w, cam, plan), "dog is cut off at the frame's edge");
  throwsCrew(() => checkFraming({ ...old, moves: [{ kind: "yaw", from: 6.5, to: 7, degrees: 0 }] }, w, cam, plan), "dog is cut off at the frame's edge");
});

test("a step swings the handheld's stand and framing smoothly; a pitch looks down from as far", () => {
  const w = worldAt(solved, 6), base = SHOTS["at the door"];
  const stepped = { ...base, moves: [{ kind: "step", from: 5, to: 7, standDegrees: 30, framing: "close" }] };
  const at = (t) => camera(stepped, w, FULL, plan);
  // Before the step it is the shot as it was; half way, between; after, the new stand.
  const before = camera({ ...stepped, moves: [{ ...stepped.moves[0], from: 6.5, to: 7 }] }, w, FULL, plan), plain = camera(base, w, FULL, plan);
  assert.deepEqual(before.position, plain.position);
  const done = camera({ ...stepped, moves: [{ ...stepped.moves[0], from: 4, to: 5 }] }, w, FULL, plan);
  const target = camera({ ...base, standDegrees: 30, framing: "close" }, w, FULL, plan);
  assert.ok(done.position.every((v, i) => Math.abs(v - target.position[i]) < 1e-9));
  const mid = at(6);
  assert.ok(headingOf(mid) > Math.min(headingOf(plain), headingOf(target)) && headingOf(mid) < Math.max(headingOf(plain), headingOf(target)));
  // Looking down: the camera rises above the aim at the pitch.
  const down = camera({ ...base, pitchDegrees: 50 }, w, FULL, plan);
  const pitch = (Math.atan2(down.position[1] - down.aim[1], Math.hypot(down.position[0] - down.aim[0], down.position[2] - down.aim[2])) * 180) / Math.PI;
  assert.ok(Math.abs(pitch - 50) < 1.5, `${pitch}`);
  throwsCrew(() => camera({ ...SHOTS["living room"], pitchDegrees: 30 }, w, FULL, plan), "only a handheld pitches");
});

test("planted: a heading west without a why; a first-person camera; a subject cut off; a camera pointing south", () => {
  const w = worldAt(solved, 2);
  throwsCrew(() => camera({ ...SHOTS["lawn wide"], heading: "west" }, w, FULL, plan), "says why");
  // Near miss: the named exception, with its why, passes the compass.
  const west = { camera: "over the shoulder", subjects: ["robot"], looksAt: [2, 3.5], framing: "medium", heading: "west", why: "he looks back toward the truck" };
  const wc = camera(west, w, FULL, plan);
  assert.ok(Math.abs(headingOf(wc) + 90) < 45);
  checkFraming(west, w, wc, plan);
  const r = w.objects.get("robot").place.point;
  throwsCrew(() => checkFraming(SHOTS["lawn wide"], w, { position: [r[0], 1.4, r[1]], aim: [r[0], 1.4, r[1] + 5], fovDegrees: 50, rollRadians: 0, aspect: 16 / 9 }, plan), "first-person");
  const tight = { ...SHOTS["lawn wide"], moves: [{ kind: "tighten", from: 0, to: 0.1, factor: 6 }] };
  throwsCrew(() => checkFraming(tight, w, camera(tight, w, FULL, plan), plan), "in frame");
  const cam = camera(SHOTS["lawn wide"], w, FULL, plan);
  throwsCrew(() => checkFraming(SHOTS["lawn wide"], w, { ...cam, aim: [cam.position[0], cam.aim[1], cam.position[2] - 5] }, plan), "degrees from north");
  // The living room's tripod can't frame him while he is still on the lawn.
  throwsCrew(() => checkFraming(SHOTS["living room"], w, camera(SHOTS["living room"], w, FULL, plan), plan), "in frame");
  throwsCrew(() => checkFraming(SHOTS["lawn wide"], w, cam), "reads the floor plan");
});
