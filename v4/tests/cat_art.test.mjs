// The cat's figure (draw/cat/, a quadruped's) seen from a camera due south
// of him. Its invariants: he draws without throwing in every shape (lying,
// arched, gathered, in the air, landed) at every sixteenth of a turn; and he
// draws truly: his face (eyes, nose) only when his head is turned to us.
// A canvas that writes down the fill colours it is given tells which parts
// were drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { catFigure } from "../draw/cat/figure.mjs";
import { project } from "../crew/projection.mjs";

const cam = project({ position: [0, 1.4, -1.6], aim: [0, 0.15, 0], fovDegrees: 30 }, 400, 300);
const SHAPES = { lying: { rise: 0 }, arched: { rise: 1 }, gathered: { leap: 0.4 }, flying: { leap: 0.85 }, landed: { leap: 1 } };
function colours(heading, pose) {
  const used = new Set();
  const ctx = new Proxy({}, { get: () => () => {}, set: (_, k, v) => { if (k === "fillStyle") used.add(v); return true; } });
  catFigure(cam, { x: 0, z: 0, y: 0, heading, pose: { eye: 1, flick: 0.5, twitch: 0, nod: 0, turn: 0, rise: 0, leap: 0, ...pose } }, 0).draw(ctx);
  return used;
}

test("he draws in every shape at every sixteenth of a turn", () => {
  for (const [name, pose] of Object.entries(SHAPES)) for (let i = 0; i < 16; i++) assert.doesNotThrow(() => colours((i / 16) * 2 * Math.PI, pose), `${name} at ${i}/16`);
});

test("his face shows only when his head is turned to us", () => {
  // The camera is due south: heading pi faces it.
  const eye = "#c9d85a", nose = "#e9a3ad";
  assert.ok(colours(Math.PI, {}).has(eye) && colours(Math.PI, {}).has(nose), "facing us, no face");
  assert.ok(!colours(0, {}).has(eye) && !colours(0, {}).has(nose), "facing away, his face shows");
  assert.ok(colours(0, { turn: 2.0 }).has(eye), "his head turned round to us, no eye");
});
