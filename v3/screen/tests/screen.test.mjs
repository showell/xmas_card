// The screen's tests on the demo: every frame comes from the movie second
// alone, the screen is always covered (no black corner), and each tripod's
// hold is settled once over the story span it is on screen.
import test from "node:test";
import assert from "node:assert/strict";
import { story } from "../../demo/demo.mjs";
import { movieOf, frameAt, storySpans, settleEdit } from "../screen.mjs";

const movie = movieOf(story);

test("a frame is a function of the movie second alone: reached in any order, the same", () => {
  const forward = [], back = [], n = Math.floor(movie.seconds / 0.7);
  for (let k = 0; k <= n; k++) forward.push(frameAt(movie, k * 0.7));
  for (let k = n; k >= 0; k--) back.unshift(frameAt(movie, k * 0.7));
  const strip = (f) => f.panes.map((p) => [p.shotName, p.rect, p.opacity, p.storyTime, p.camera]);
  assert.equal(forward.length, back.length);
  forward.forEach((f, i) => assert.deepEqual(strip(f), strip(back[i])));
});

test("the screen is always covered by panes at full opacity: no black corner, every frame of the demo", () => {
  for (let m = 0; m <= movie.seconds; m += 1 / 30) {
    const panes = frameAt(movie, m).panes.filter((p) => p.opacity === 1);
    for (let i = 0; i <= 32; i++) for (let j = 0; j <= 18; j++) {
      const x = Math.min(i / 32, 0.999), y = Math.min(j / 18, 0.999);
      assert.ok(panes.some((p) => x >= p.rect.x && x < p.rect.x + p.rect.w && y >= p.rect.y && y < p.rect.y + p.rect.h), `movie ${m.toFixed(3)}: (${x}, ${y}) uncovered`);
    }
  }
});

test("each tripod's hold is settled over the story seconds it is on screen; a named hold is kept", () => {
  const spans = storySpans(movie.edit);
  const living = spans.get("living room");
  assert.ok(living[0] <= 11.5 + 1e-9 && living[living.length - 1] >= 14, `living room on screen ${living[0]} to ${living[living.length - 1]}`);
  assert.ok(movie.edit.shots["living room"].hold.box, "settled");
  const named = { ...story.edit, shots: { ...story.edit.shots, kitchen: { ...story.edit.shots.kitchen, hold: { point: [5, 16], widthMetres: 4 } } } };
  assert.deepEqual(settleEdit(named, movie.solved).shots.kitchen.hold, { point: [5, 16], widthMetres: 4 });
});
