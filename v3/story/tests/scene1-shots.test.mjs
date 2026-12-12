// Scene 1's shots and edit list: the edit list passes the editor's checks
// and covers the story; every pane of every frame passes the crew's checks
// (the compass, subjects whole, nobody cut off, all legible), except the
// knocked-over cameraman's frames from his fall (roles.md: the one
// exception, kept on playback); and every frame draws, with scene 1's props
// and gestures drawn rather than captioned.
import test from "node:test";
import assert from "node:assert/strict";
import { story, SCENE1_EDIT } from "../scene1-shots.mjs";
import { movieOf, frameAt } from "../../screen/screen.mjs";
import { checkEdit, movieLength } from "../../layout/layout.mjs";
import { checkFraming } from "../../crew/camera.mjs";
import { draw } from "../../draw/draw.mjs";

const movie = movieOf(story);
const times = (step) => { const out = []; for (let m = 0; m <= movie.seconds + 1e-9; m += step) out.push(Math.min(m, movie.seconds)); return out; };

test("the edit list passes the editor's checks; its length is the sum of its segments, each from its story span and rate", () => {
  checkEdit(SCENE1_EDIT);
  assert.equal(movie.seconds, movieLength(SCENE1_EDIT));
  for (const s of SCENE1_EDIT.segments) if (s.clock.rate > 0) assert.ok(s.seconds > 0);
  // It starts in the arrival and ends on the heel kick's last second, held.
  const last = frameAt(movie, movie.seconds).panes[0];
  // (The edit's story seconds are the beat sheet's, to the millisecond.)
  assert.ok(last.storyTime >= movie.solved.endSeconds && last.storyTime - movie.solved.endSeconds < 0.001, `${last.storyTime}`);
  assert.equal(last.world.objects.get("front door").states["front door"], "shut behind him");
});

test("every pane of every scene 1 frame passes the crew's checks, but the knocked-over cameraman's", () => {
  let fallen = 0;
  for (const m of times(0.1)) for (const p of frameAt(movie, m).panes) {
    const shot = movie.edit.shots[p.shotName];
    const fall = (shot.moves ?? []).find((mv) => mv.kind === "fall");
    if (fall && p.storyTime >= fall.at) { fallen++; continue; }
    try { checkFraming(shot, p.world, p.camera, movie.solved.plan); } catch (e) { throw new Error(`movie ${m.toFixed(1)}, ${p.shotName}: ${e.message}`); }
  }
  assert.ok(fallen > 0 && fallen < 15, `the fall's frames are few: ${fallen}`);
});

test("the dog startles and bolts in the second sproing's wide; the close-up holds the hops, the topple, the blink and the wriggle", () => {
  const ev = (name) => [...movie.solved.events.values()].find((e) => e.event.name === name);
  const bolt = ev("the dog bolts into the house"), hops = ev("he hops twice, stiffly");
  assert.ok(ev("the dog startles").endSeconds <= bolt.startSeconds && bolt.endSeconds <= hops.startSeconds);
  const shotAt = (t) => SCENE1_EDIT.segments.find((s) => s.clock.rate > 0 && t >= s.clock.story && t < s.clock.story + s.seconds * s.clock.rate)?.panes.full;
  assert.equal(shotAt(bolt.startSeconds + 0.1), "the re-bag wide");
  assert.equal(shotAt(hops.startSeconds + 0.1), "entwined, close");
  for (const name of ["he blinks", "he wriggles free"]) assert.equal(shotAt(ev(name).startSeconds + 0.1), "entwined, looking down", name);
});

test("only the over-the-shoulder shot points west, and none south", () => {
  for (const [name, shot] of Object.entries(SCENE1_EDIT.shots)) {
    if (name === "over his shoulder") assert.equal(shot.heading, "west");
    else assert.ok(!shot.heading || shot.heading === "north", name);
  }
});

function standIn() {
  const target = { measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, inverse: () => ({ transformPoint: (q) => q }), transformPoint: (q) => q }) };
  return new Proxy(target, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
}

test("every scene 1 frame draws, its props and gestures drawn, not captioned", () => {
  const SCENE_PROPS = ["truck", "tree", "bag", "rope", "scissors"];
  for (const m of times(0.5)) for (const p of frameAt(movie, m).panes) {
    const { stubs } = draw(p.world, p.camera, { width: 960, height: 540 }, standIn(), movie.set);
    for (const s of stubs) assert.ok(!SCENE_PROPS.some((n) => s.startsWith(`${n}:`)) && !/^(robot|dog|cat|wife):/.test(s), `movie ${m}: a stub: ${s}`);
  }
});
