// The editor's cut (crew/editor.mjs): every scene in it is one the card
// has, by its name, and the reel fades through black between scenes only, but
// where a scene is cut straight in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCENES } from "../scenes/index.mjs";
import { CUT, FADE, reel, at } from "../crew/editor.mjs";

test("every scene in the cut is one of the card's, by its own name", () => {
  for (const n of CUT) assert.equal(SCENES[n]?.name, n, n);
});

// Two clips of 10 frames a second: 5 s and 3 s.
const clip = (name, seconds) => ({ name, dt: 0.1, seconds, frames: Array.from({ length: seconds * 10 + 1 }, (_, k) => ({ name, k })) });
const r = reel([clip("a", 5), clip("b", 3)]);

test("the clips play end to end, each from its own first frame", () => {
  assert.equal(r.seconds(), 8);
  assert.deepEqual(at(r, 2).frame, { name: "a", k: 20 });
  assert.deepEqual(at(r, 5).frame, { name: "b", k: 0 });
  assert.deepEqual(at(r, 8).frame, { name: "b", k: 30 });
});

test("black only at the join: clear at the reel's start and end, black where one scene meets the next", () => {
  assert.equal(at(r, 0).black, 0);
  assert.equal(at(r, 8).black, 0);
  assert.equal(at(r, 2.5).black, 0);
  assert.equal(at(r, 5 - 1e-9).black > 0.99, true);
  assert.equal(at(r, 5).black, 1);
  assert.equal(at(r, 5 - FADE).black, 0);
  assert.equal(at(r, 5 + FADE).black, 0);
});

test("a straight cut: no black either side of the join into a clip that doesn't fade in", () => {
  const s = reel([clip("a", 5), { ...clip("b", 3), fade: false }]);
  for (const m of [5 - FADE / 2, 5 - 1e-9, 5, 5 + FADE / 2]) assert.equal(at(s, m).black, 0, `at ${m} s`);
  assert.deepEqual(at(s, 5).frame, { name: "b", k: 0 });
});

// A clip with a split partner (a scene's `split`): the partner from the frame after the cue, in
// the left half, from its own start; holding its last frame once it is cut.
test("a split: the partner plays in the left half from the frame after the cue, and holds its last frame", () => {
  const partner = { ...clip("p", 1), shootTo() {} };
  const a = { ...clip("a", 5), split: { cue: "now", clip: partner } };
  a.frames[12] = { ...a.frames[12], events: [{ name: "now" }] };
  const s = reel([a]);
  assert.equal(at(s, 1.2).partner, undefined);
  assert.deepEqual(at(s, 1.3).partner.frame, { name: "p", k: 0 });
  assert.deepEqual(at(s, 1.8).partner.frame, { name: "p", k: 5 });
  assert.deepEqual(at(s, 4).partner.frame, { name: "p", k: 10 });
  assert.deepEqual(at(s, 4).frame, { name: "a", k: 40 });
});

test("a box that grows: from the partner's frame that makes the cue, all the way over its seconds, steadily", () => {
  const partner = { ...clip("p", 3), shootTo() {} };
  partner.frames[10] = { ...partner.frames[10], events: [{ name: "lands" }] };
  const a = { ...clip("a", 5), split: { cue: "now", clip: partner, place: "inset", grows: { cue: "lands", seconds: 0.5 } } };
  a.frames[0] = { ...a.frames[0], events: [{ name: "now" }] };
  const s = reel([a]), grow = (m) => at(s, m).partner.grow;
  // (The partner's frame k shows at clip second 0.1 + k / 10.)
  assert.equal(grow(1.0), 0);
  assert.equal(grow(1.1), 0);
  assert.ok(Math.abs(grow(1.3) - 0.4) < 1e-9);
  assert.equal(grow(1.6), 1);
  assert.equal(grow(3), 1);
});

test("a partner's cue cuts the clip: it ends on the frame the partner makes it, the next clip after it; a take done before it fails", () => {
  const shot = (name, seconds) => ({ ...clip(name, seconds), take: { done: true }, shootTo() {} });
  const partner = shot("p", 3);
  partner.frames[10] = { ...partner.frames[10], events: [{ name: "pounce" }] };
  const a = { ...shot("a", 5), split: { cue: "now", clip: partner, place: "inset", cut: "pounce" } };
  a.frames[2] = { ...a.frames[2], events: [{ name: "now" }] };
  const s = reel([a, clip("b", 3)]);
  // (The partner's frame 10 shows on the clip's frame 2 + 1 + 10.)
  assert.deepEqual(at(s, 1.28).frame, { name: "a", k: 13 });
  assert.equal(a.seconds, 1.3);
  assert.deepEqual(at(s, 1.3).frame, { name: "b", k: 0 });
  assert.deepEqual(at(s, 1.4).frame, { name: "b", k: 1 });
  const c = { ...shot("c", 2), split: { cue: "now", clip: { ...shot("q", 3) }, place: "inset", cut: "pounce" } };
  c.frames[2] = { ...c.frames[2], events: [{ name: "now" }] };
  assert.throws(() => at(reel([c]), 1), /cut before its partner's cue/);
});

test("the card ends on the emergency broadcast, cut straight in, running on past the reel's end", () => {
  assert.equal(CUT[CUT.length - 1], "emergency");
  assert.equal(SCENES.emergency.fade, false);
  assert.equal(SCENES.emergency.perpetual, true);
});
