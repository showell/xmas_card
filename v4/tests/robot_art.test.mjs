// The robots' rigs (draw/robot/) seen from the camera: every angle draws,
// and draws truly: her face (glasses, apron) only when she is turned to
// us, her back panel only when turned away; and a pose the art can't show
// truly is refused, not drawn wrong.
import { test } from "node:test";
import assert from "node:assert/strict";
import { figure } from "../draw/figures.mjs";
import { canDraw } from "../draw/robot/build.mjs";
import { project } from "../../v3/crew/projection.mjs";

const cam = project({ position: [0, 1.6, -4.2], aim: [0, 0.9, 0], fovDegrees: 30 }, 400, 300);
const POSES = {
  wife: { reach: 0, headTilt: 0.2, lean: 0 },
  husband: { hip: 52, lean: 0, hands: 0, h0x: 0, h0y: -40, h0s: -22, h1x: 0, h1y: -40, h1s: 22, droop: 0 },
};
// A canvas that writes down the colours it is given.
function colours() {
  const used = new Set();
  const ctx = new Proxy({}, { get: () => () => {}, set: (_, k, v) => { if (k === "fillStyle" || k === "strokeStyle") used.add(v); return true; } });
  return { ctx, used };
}
const drawn = (name, heading, speed = 0) => { const c = colours(); figure(cam, name, { x: 0, z: 0, heading, speed, odometer: 0.3, pose: POSES[name] }, 0).draw(c.ctx); return c.used; };

test("both robots draw at every sixteenth of a turn, standing and walking", () => {
  for (const name of ["wife", "husband"]) for (const speed of [0, 1]) for (let i = 0; i < 16; i++) assert.doesNotThrow(() => drawn(name, (i / 16) * 2 * Math.PI, speed), `${name} at ${i}/16`);
});

test("her face and apron show only when she is turned to us; her back panel only when turned away", () => {
  // The camera is due south: heading pi faces it.
  const glasses = "#2b2b2b", apron = "#fffaf0", back = "#86b5a5";
  const toUs = drawn("wife", Math.PI), away = drawn("wife", 0);
  assert.ok(toUs.has(glasses) && toUs.has(apron), "facing us, no face or apron");
  assert.ok(!away.has(glasses) && !away.has(apron), "facing away, her face or apron shows");
  assert.ok(away.has(back), "facing away, no back panel");
});

test("a pose the 3-D robots can't show truly is refused", () => {
  for (const bad of [{ tilt: 1.2 }, { steam: 0.5 }, { mood: "cross" }, { mitts: true }]) assert.throws(() => canDraw("husband", { mood: "calm", ...bad }), /can't be drawn/);
});
