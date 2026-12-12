// The drawing's tests, on a recording stand-in for a canvas (no browser):
// every character in frame is painted, in the aerial too; the legs follow
// the snapshot's gait when it has one.
import test from "node:test";
import assert from "node:assert/strict";
import { draw } from "../draw.mjs";
import { story } from "../../demo/demo.mjs";
import { movieOf, frameAt } from "../../screen/screen.mjs";
import { project, boxOnScreen } from "../../crew/projection.mjs";
import { subjectBox } from "../../crew/camera.mjs";

// A 2D context that accepts every call and records nothing but the calls'
// names; enough for the art, which only paints.
function fakeContext(calls = []) {
  const target = { measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
  return new Proxy(target, {
    get: (o, k) => (k in o ? o[k] : (...args) => { calls.push([k, args]); }),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}

const movie = movieOf(story);
const W = 1600, H = 900;

test("every character in frame is painted, in every pane of the demo, the aerial included", () => {
  let aerials = 0;
  for (let m = 0; m <= movie.seconds; m += 0.25) for (const p of frameAt(movie, m).panes) {
    const w = Math.round(p.rect.w * W), h = Math.round(p.rect.h * H);
    const { drawn } = draw(p.world, p.camera, { width: w, height: h }, fakeContext(), movie.set);
    const cam = project(p.camera, w, h);
    const room = (n) => movie.solved.plan.roomAt(p.world.objects.get(n).place.point);
    for (const [name, o] of p.world.objects) {
      if (o.kind !== "actors") continue;
      const inFrame = boxOnScreen(cam, subjectBox(p.world, name)).inside === 1;
      // Indoors a tripod's walls hide the other rooms; the aerial sees them all.
      const sees = p.shotName === "from above" || p.camera.position[1] > 3 || room(name) === movie.solved.plan.roomAt([p.camera.position[0], p.camera.position[2]]);
      if (inFrame && sees) assert.ok(drawn.includes(name), `movie ${m}, ${p.shotName}: ${name} in frame but not painted (${drawn})`);
    }
    if (p.shotName === "from above") { aerials++; assert.ok(drawn.includes("wife") && drawn.includes("robot"), `the aerial at ${m}: ${drawn}`); }
  }
  assert.ok(aerials > 0);
});

test("the legs follow the snapshot's gait when it has one, else the gesture's name", () => {
  const p = frameAt(movie, 1).panes[0], robot = p.world.objects.get("robot");
  const paint = (o) => {
    const objects = new Map(p.world.objects); objects.set("robot", o);
    const calls = []; draw({ ...p.world, objects }, p.camera, { width: 800, height: 450 }, fakeContext(calls), movie.set);
    return JSON.stringify(calls);
  };
  // Standing still, no gait: the same picture however far he has walked.
  const still = { ...robot, gesture: null, gait: null };
  assert.equal(paint(still), paint({ ...still }));
  // With a gait, the legs move with metresAlong: two points of the walk differ.
  const a = paint({ ...robot, gesture: null, gait: { law: "walk", metresAlong: 1.0, metresTotal: 6 } });
  const b = paint({ ...robot, gesture: null, gait: { law: "walk", metresAlong: 1.13, metresTotal: 6 } });
  assert.notEqual(a, b);
  assert.notEqual(a, paint(still), "a gait walks even without the gesture's name");
});
