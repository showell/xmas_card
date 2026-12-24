// The player's lengths (crew/lengths.mjs, its slider in frames) are each
// scene's as it plays now: a scene that changes length fails here till
// tools/lengths.mjs writes them again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCENES } from "../scenes/index.mjs";
import { movie } from "../crew/editor.mjs";
import { FRAMES } from "../crew/lengths.mjs";

test("every scene's length in frames is the player's (else: node v4/tools/lengths.mjs)", () => {
  assert.deepEqual(Object.keys(FRAMES).sort(), Object.keys(SCENES).sort());
  for (const n of Object.keys(SCENES)) assert.equal(movie(SCENES[n], { playback: true }, SCENES).frames.length, FRAMES[n], n);
});
