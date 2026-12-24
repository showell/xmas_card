// A split screen never shows a frozen half (Steve 12-23: "You can't just show half a screen with a
// character completely frozen in time. That's unacceptable."). For every scene with a split partner
// (its `split`, crew/editor.mjs, in the left half or in a box): the partner, from the frame after the
// cue, lasts as long as the scene does, so the editor never holds its last frame; and in each picture,
// no actor in it is still, every number of him (body, head, hands, eyes), for more than STILL seconds
// while both show, unless he is speaking (or wagging: his tail swings with the time): Steve 12-24, "every
// actor should be somewhat engaged". A box covers no
// one in the picture it is in (Steve 12-24: "there is enough dead space in frame").
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { SCENES } from "../scenes/index.mjs";
import { inPicture } from "../crew/in_picture.mjs";
import { partnerOf, movie } from "../crew/editor.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { project } from "../crew/projection.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";
import { insetBox } from "../draw/split.mjs";

const STILL = 1.5;
// How much an actor moved between two frames: every number of his, nested ones too (his place,
// heading, pose, the dog's gaze, the cat's ears), but his directions' bookkeeping.
const SKIP = new Set(["mem", "step", "cuedAt", "heardSoFar", "saw", "lastHeard"]);
function moved(a, b) {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b);
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return 0;
  let d = 0;
  for (const k of Object.keys(a)) if (!SKIP.has(k)) d += moved(a[k], b[k]);
  return d;
}
// Is an actor in his half's picture (some of him, as the camera frames it)?
const shows = (f, n) => { const a = f.actors[n]; return inPicture(f.camera, [0.05, 0.8].map((y) => [a.x, (a.y ?? 0) + y, a.z])); };
// The longest stretch (seconds) any of `names` is still, over frames F, speech excepted, and where.
function stillest(F, names, dt) {
  let worst = { s: 0, at: null, who: null };
  for (const n of names) {
    let run0 = 0;
    for (let i = 1; i < F.length; i++) {
      const speaking = F[i].speech?.by === n;
      // (A wagging tail swings with the time, its numbers still: actors/dog/rig.mjs tailSide.)
      const wagging = (F[i].actors[n].pose?.wag ?? 0) > 0.05;
      if (speaking || wagging || !shows(F[i], n) || moved(F[i].actors[n], F[i - 1].actors[n]) > 1e-4) { run0 = 0; continue; }
      run0 += dt;
      if (run0 > worst.s) worst = { s: run0, at: F[i].t, who: n };
    }
  }
  return worst;
}

for (const scene of Object.values(SCENES).filter((s) => s.split)) {
  // (As the editor cuts it: where a partner cuts it, there: crew/editor.mjs.)
  const main = movie(scene, undefined, SCENES), M = main.frames, cue = M.findIndex((f) => (f.events ?? []).some((e) => e.name === scene.split.cue));
  const { name: other, place } = partnerOf(scene.split), partner = run(SCENES[other]), P = partner.frames, shown = M.length - cue - 1;
  test(`${scene.name}'s split: ${other} lasts as long as it shows, never held on its last frame`, () => {
    assert.ok(cue > 0, "the split's cue never comes");
    assert.ok(P.length >= shown, `${other} ends ${((shown - P.length) * main.dt).toFixed(1)} s before ${scene.name}: its last frame would be held`);
  });
  test(`${scene.name}'s split: no one in either picture is still for more than ${STILL} s`, () => {
    for (const [F, names, which] of [[M.slice(cue + 1), Object.keys(M[0].actors), scene.name], [P.slice(0, shown), Object.keys(P[0].actors), other]]) {
      const w = stillest(F, names, main.dt);
      assert.ok(w.s <= STILL, `in ${which}, the ${w.who} is still for ${w.s.toFixed(1)} s, to ${w.at?.toFixed(1)} s`);
    }
  });
  if (place === "inset") test(`${scene.name}'s box covers no one in its picture`, () => {
    for (const f of M.slice(cue + 1)) {
      const [W, H] = pane(f.camera), P = project(lens(f.camera), W, H), b = insetBox(W, H);
      for (const n of Object.keys(f.actors)) for (const p of pointsOf(f, n)) {
        const q = P.project(p);
        assert.ok(!q || q.x < b.x || q.y > b.y + b.h, `the box covers the ${n} at ${(f.t - M[0].t).toFixed(2)} s`);
      }
    }
  });
}
