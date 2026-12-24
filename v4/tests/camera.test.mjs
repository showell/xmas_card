// Camera 1 on scene truck-arrival: the operator's call sheet as invariants, on every
// frame from the moment he rolls (some on every sim frame). The head moves
// smoothly, within its rate and acceleration limits; he holds the wide
// until the truck stops; the husband, and once the action is framed everyone
// outside, stays in frame head to foot; his left padding grows by half how
// far the husband walks east; the door stays in until it shuts, then slowly
// goes; all of the cat stays in until his jump is done, we see him turn to
// the dog first, and on the floor the wall hides him. Left and right are
// the viewer's; "in frame" is inside a 1600 by 900 picture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { DT } from "../world/clock.mjs";
import { PLAN } from "../world/plan.mjs";
import { lens, LIMITS } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import * as scene from "../scenes/truck_arrival.mjs";
import { turnsIn, CAMERA } from "../scenes/truck_arrival_marks.mjs";
import { isOutdoors } from "../world/places.mjs";
import { ends } from "../props/tree.mjs";
import { catHull } from "../world/hulls.mjs";
import { TALLEST } from "../actors/cat/size.mjs";
import { HEIGHT as WIFE_HEIGHT } from "../actors/wife/size.mjs";
import { shadeBottom } from "../house/windows.mjs";
import { easedRate } from "../pace/eased_axis.mjs";
import { HANDHELD } from "../crew/tripod.mjs";

const take = run(scene), ALL = take.frames;
const W = 1600, H = 900, RAD = Math.PI / 180;
const camOf = (f) => project(lens(f.camera), W, H);
const first = ALL.findIndex((f) => scene.rolling(f, camOf(f)));
const F = ALL.slice(first);
const inFrame = (cam, p) => { const q = cam.project(p); return q !== null && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H; };
const stopped = ALL.findIndex((f) => f.actors.husband.step > 0);
const dogOut = ALL.findIndex((f) => f.events.some((e) => e.name === "the dog is out the door"));

test("every move is smooth: pan, tilt and zoom change no faster than the head allows, and ease in and out", () => {
  for (let i = 1; i < ALL.length; i++) {
    const a = ALL[i - 1].camera, b = ALL[i].camera, at = `${ALL[i].t} s`;
    assert.ok(Math.abs(b.yaw - a.yaw) <= LIMITS.yawRate * RAD * DT + 1e-9, `the pan jumps at ${at}`);
    assert.ok(Math.abs(b.tilt - a.tilt) <= LIMITS.tiltRate * RAD * DT + 1e-9, `the tilt jumps at ${at}`);
    assert.ok(Math.abs(b.tiltRate - a.tiltRate) <= LIMITS.tiltAccel * RAD * DT + 1e-9, `the tilt jerks at ${at}`);
    assert.ok(Math.abs(b.fov - a.fov) <= LIMITS.fovRate * DT + 1e-9, `the zoom jumps at ${at}`);
    assert.ok(Math.abs(b.yawRate - a.yawRate) <= LIMITS.yawAccel * RAD * DT + 1e-9, `the pan jerks at ${at}`);
    assert.ok(Math.abs(b.fovRate - a.fovRate) <= LIMITS.fovAccel * DT + 1e-9, `the zoom jerks at ${at}`);
  }
});

// Steve 12-23: "start narrowing when the truck turns in".
test("he holds the whole house in the wide until the truck turns in", () => {
  const wide = CAMERA(), turned = ALL.findIndex((f) => turnsIn({ world: f }));
  assert.ok(turned > 0);
  for (const f of ALL.slice(0, turned)) assert.deepEqual([f.camera.yaw, f.camera.tilt, f.camera.fov], [wide.yaw, wide.tilt, wide.fov], `the camera moves early at ${f.t} s`);
  const cam = camOf(ALL[0]), h = PLAN.house;
  for (const p of [[h.x0, 0, PLAN.F], [h.x1, 0, PLAN.F], [h.x0, PLAN.eaves, PLAN.F], [h.x1, PLAN.eaves, PLAN.F]]) assert.ok(inFrame(cam, p));
});

// The close-in from the wide is done, at the head's own pace, before the cat notices the dog
// (Steve 12-23: "not too quickly ... not too sluggishly either").
test("the close-in from the wide has settled before the cat notices the dog", () => {
  const n = ALL.findIndex((f) => f.actors.cat.watching === "dog");
  assert.ok(n > 0);
  // The close-in is the zoom from the wide; settled: zooming no faster than a fifth of the head's top
  // rate (the pan follows him as he climbs out of the cab, as it always does).
  const c = ALL[n - 1].camera;
  assert.ok(Math.abs(c.fovRate) < LIMITS.fovRate / 5, `the zoom moves ${c.fovRate.toFixed(2)} degrees a second as the cat notices`);
});

test("the husband is always in frame, head to foot", () => {
  for (const f of F) {
    const h = f.actors.husband, cam = camOf(f);
    assert.ok(inFrame(cam, [h.x, 0, h.z]) && inFrame(cam, [h.x, 2.1, h.z]), `he is out of frame at ${f.t} s`);
  }
});

test("once he frames the action, everyone outside is in frame head to foot, feet clear of the bottom edge", () => {
  for (const f of ALL.slice(stopped)) {
    const cam = camOf(f);
    for (const [n, o] of Object.entries(f.actors)) {
      if (n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
      const foot = cam.project([o.x, 0, o.z]), head = cam.project([o.x, n === "dog" ? 0.6 : 2.1, o.z]);
      assert.ok(foot && foot.y <= H * 0.93 && head && head.y >= 0, `the ${n} is cut off at ${f.t} s (feet at ${foot?.y.toFixed(0)} of ${H})`);
    }
  }
});

test("the wife is in frame, head to foot, until she has shut the front door", () => {
  const shuts = scene.cast.wife.steps.findIndex((s) => s.do === "shuts the door"), shut = ALL.findIndex((f) => f.actors.wife.step > shuts);
  assert.ok(shut > first);
  for (const f of ALL.slice(first, shut + 1)) {
    const w = f.actors.wife, cam = camOf(f);
    assert.ok(inFrame(cam, [w.x, 0, w.z]) && inFrame(cam, [w.x, WIFE_HEIGHT, w.z]), `she is out of frame at ${f.t} s`);
  }
});

test("once the tree is off the truck, the husband, the tree and the dog are all in frame", () => {
  const off = ALL.findIndex((f) => f.events.some((e) => e.name === "the tree is off the truck"));
  assert.ok(off > 0);
  for (const f of ALL.slice(off)) {
    const cam = camOf(f), h = f.actors.husband, d = f.actors.dog, { base, tip } = ends(f.tree);
    for (const [what, p] of [["husband", [h.x, 1, h.z]], ["dog", [d.x, 0.3, d.z]], ["tree's butt", base], ["tree's tip", tip]]) assert.ok(inFrame(cam, p), `the ${what} is out of frame at ${f.t} s`);
  }
});

test("his padding on the left grows with how far he has come toward the door: half of it", () => {
  // The gap between the leftmost thing he keeps in frame (the husband's
  // left side, either end of the tree he drags, or the dog) and the frame's left
  // edge, in metres at its distance, grows by about half what he has walked
  // east since the truck stopped.
  const at = (f) => {
    const cam = camOf(f), h = f.actors.husband, d = f.actors.dog, { base, tip } = ends(f.tree);
    const p = [[h.x - 0.5, 0, h.z], [d.x - 0.5, 0, d.z], base, tip].map((q) => ({ q, s: cam.project(q) })).reduce((a, b) => (b.s.x < a.s.x ? b : a));
    return { x: h.x, px: p.s.x, mPerPx: Math.hypot(p.q[0] - cam.C[0], p.q[2] - cam.C[2]) / cam.F };
  };
  const step = scene.cast.husband.steps.findIndex((s) => s.do === "drags it");
  const carry = ALL.filter((f) => f.actors.husband.step === step), a = at(carry[0]), b = at(carry[carry.length - 1]);
  const walked = b.x - a.x, gained = (b.px - a.px) * b.mPerPx;
  assert.ok(walked > 3, `he walks ${walked.toFixed(2)} m east`);
  assert.ok(gained > 0.3 * walked && gained < 0.7 * walked, `his padding grows ${gained.toFixed(2)} m for ${walked.toFixed(2)} m walked`);
});

test("the door is in frame until it is shut; then he slowly leaves it out, trim and all, and only just", () => {
  const d = PLAN.door, opened = ALL.findIndex((f) => f.door.angle > 0), shut = ALL.findIndex((f, i) => i > opened && f.door.angle === 0);
  assert.ok(opened > 0 && shut > opened);
  for (const f of ALL.slice(first, shut + 1)) {
    const cam = camOf(f);
    for (const x of [d.a, d.b]) assert.ok(inFrame(cam, [x, 0, d.z]) && inFrame(cam, [x, d.height, d.z]), `the door leaves the frame at ${f.t} s`);
  }
  // Slowly: the door's left jamb is still in frame a second after it shuts.
  assert.ok(inFrame(camOf(ALL[shut + Math.round(1 / DT)]), [d.a, 1, d.z]), "he leaves the door out in a hurry");
  // At the cut: the door and its trim out; a metre short of it, still in.
  const cam = camOf(ALL[ALL.length - 1]);
  assert.ok(cam.project([d.a - 0.1, 1, d.z]).x > W, "the door is still in frame at the cut");
  assert.ok(inFrame(cam, [d.a - 1.0, 1, d.z]), "he leaves out more than the door");
});

test("all of the cat is in frame until his jump is done, and the sill is out of frame by the cut", () => {
  assert.ok(dogOut > first);
  const lands = ALL.findIndex((f, i) => i > 0 && f.actors.cat.y === 0 && ALL[i - 1].actors.cat.flight);
  assert.ok(lands > dogOut, "he lands");
  for (const f of ALL.slice(first, lands + 1)) {
    const c = f.actors.cat;
    for (const p of [[c.x - 0.25, c.y, c.z], [c.x + 0.25, c.y, c.z], [c.x - 0.25, c.y + 0.45, c.z], [c.x + 0.25, c.y + 0.45, c.z]]) assert.ok(inFrame(camOf(f), p), `the camera clips the cat at ${f.t} s`);
  }
  const s = PLAN.spots.sill;
  assert.ok(!inFrame(camOf(ALL[ALL.length - 1]), [s[0], PLAN.sill.y + 0.2, s[1]]), "the cat's sill is still in frame at the cut");
});
test("we see the cat get up and turn his head to the dog before he goes out of frame", () => {
  const n = ALL.findIndex((f) => f.actors.cat.watching === "dog");
  assert.ok(n > 0, "he notices the dog");
  // The turn: his head turns and dips to the dog, through the true angles to
  // the dog just below the window, and is on him within a second (turn and
  // nod within a tenth of a radian of where the dog truly is from him, his
  // eyes at his head, the dog's middle); then it keeps tracking him as he
  // runs off. (How far his head turns depends on where his owner happens to
  // be as the dog darts: a coincidence, never pinned.)
  const onDog = (f) => {
    const c = f.actors.cat, d = f.actors.dog, away = Math.hypot(d.x - c.x, d.z - c.z);
    const turn = Math.atan2(Math.sin(Math.atan2(d.x - c.x, d.z - c.z) - c.heading), Math.cos(Math.atan2(d.x - c.x, d.z - c.z) - c.heading)), nod = Math.atan2(c.y + 0.15 - 0.4, Math.max(0.5, away));
    return Math.abs(c.pose.turn - turn) < 0.1 && Math.abs(c.pose.nod - nod) < 0.1;
  };
  let m = ALL.findIndex((f, i) => i >= n && onDog(f));
  assert.ok(m > 0 && m < n + Math.round(1 / DT), "his head isn't on the dog within a second");
  // And he is up on his feet.
  const up = ALL.findIndex((f, i) => i >= n && f.actors.cat.pose.rise >= 0.98);
  assert.ok(up > 0, "he gets up");
  m = Math.max(m, up);
  // All of him in frame from the cue until a beat (a fifth of a second)
  // after the turn, and big enough to see. He's quick.
  const BEAT = Math.round(0.2 / DT);
  const c = ALL[n].actors.cat, corners = [[c.x - 0.25, c.y, c.z], [c.x + 0.25, c.y, c.z], [c.x - 0.25, c.y + 0.45, c.z], [c.x + 0.25, c.y + 0.45, c.z]];
  for (const f of ALL.slice(n, m + BEAT)) for (const p of corners) assert.ok(inFrame(camOf(f), p), `the cat leaves the frame mid-turn at ${f.t} s`);
  const cam = camOf(ALL[m]), tall = cam.project([c.x, c.y, c.z]).y - cam.project([c.x, c.y + 0.45, c.z]).y;
  assert.ok(tall > 30, `the cat is ${tall.toFixed(0)} px tall`);
  // He stays on the sill until we have seen it all.
  for (const f of ALL.slice(n, m + BEAT)) assert.deepEqual([f.actors.cat.x, f.actors.cat.z, f.actors.cat.y], [c.x, c.z, c.y], `he leaves the sill before we see him turn, at ${f.t} s`);
});

test("down on the floor, the cat is hidden by the wall below the window", () => {
  const down = ALL.findIndex((f, i) => i > 0 && f.actors.cat.y === 0 && ALL[i - 1].actors.cat.flight);
  assert.ok(down > 0, "he lands");
  // The line from the lens to the top of his head meets the front wall below the sill.
  for (const f of ALL.slice(down)) {
    const c = f.actors.cat, eye = lens(f.camera).position, top = [c.x, 0.45, c.z];
    const k = (PLAN.F - eye[2]) / (top[2] - eye[2]), y = eye[1] + k * (top[1] - eye[1]);
    assert.ok(y < PLAN.sill.y, `the cat shows over the sill at ${f.t} s`);
  }
});

// Steve 12-23: "The shade basically needs to clear the max height of the cat by just a smidge."
// The cat's height (actors/cat/size.mjs) is what his hull reaches on the sill, within 2 cm; the
// shade's edge is above it, by no more than a smidge.
test("the shade just clears the cat on his sill, and his height is what his hull reaches", () => {
  let top = 0;
  for (const f of ALL) { const c = f.actors.cat; if (Math.abs((c.y ?? 0) - PLAN.sill.y) > 0.01) continue; top = Math.max(top, ...catHull(c, f.t, true).pts.map((p) => p[1])); }
  const reach = top - PLAN.sill.y, edge = shadeBottom(PLAN.windows[1]);
  assert.ok(reach <= TALLEST && reach >= TALLEST - 0.02, `his hull reaches ${reach.toFixed(3)} m above the sill; TALLEST is ${TALLEST}`);
  assert.ok(edge > top && edge - top <= 0.08, `the shade's edge is ${(edge - top).toFixed(3)} m above the cat`);
});

test("a head never passes its target within a frame, however quick, from a rate it can brake from in one (the handheld camera chattered across it: scene mischief, Steve 12-24)", () => {
  const top = HANDHELD.yawRate * RAD, accel = HANDHELD.yawAccel * RAD, brakes = accel * DT;
  for (const gap of [1e-4, 1e-3, 0.01, 0.1, 1].flatMap((g) => [g, -g])) for (const rate of [0, 0.25, -0.25, 1, -1].map((k) => k * brakes)) {
    const r = easedRate(rate, gap, top, accel);
    assert.ok(Math.sign(r) !== Math.sign(gap) || Math.abs(r * DT) <= Math.abs(gap) + 1e-12, `from rate ${rate}, ${gap} short, it moves ${(r * DT).toFixed(5)}`);
  }
});
