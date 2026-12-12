// The layout's tests: pane rects, transitions and holds, and the editor's
// checks, each planted error beside a near miss that passes.
import test from "node:test";
import assert from "node:assert/strict";
import { layout, movieLength, checkEdit, LayoutError, SCREEN_ASPECT } from "../layout.mjs";

const shots = { "lawn": { room: "lawn" }, "living room": { room: "living room" }, "kitchen": { room: "kitchen" }, "aerial": {} };
const edit = () => ({
  shots,
  segments: [
    { seconds: 4, clock: { story: 10, rate: 1 }, panes: { full: "lawn" } },
    { seconds: 2, clock: { rate: 0 }, panes: { full: "living room" } },
    { seconds: 3, clock: { story: 20 }, panes: { main: "living room", box: "kitchen", corner: "lower left" }, enter: { kind: "fade", seconds: 1 } },
    { seconds: 4, panes: { left: "kitchen", right: "living room" }, enter: { kind: "reshape", seconds: 2 } },
    { seconds: 2, panes: { full: "aerial" }, enter: { kind: "slide", seconds: 1, from: "right" } },
  ],
});
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const throwsRole = (fn, role, fragment) => assert.throws(fn, (e) => e instanceof LayoutError && e.role === role && e.message.includes(fragment));

test("one full pane covers the screen, at the segment's story clock", () => {
  const l = layout(edit(), 1.5);
  assert.equal(l.panes.length, 1);
  assert.deepEqual(l.panes[0].rect, { x: 0, y: 0, w: 1, h: 1 });
  assert.equal(l.panes[0].shotName, "lawn");
  assert.equal(l.panes[0].storyTime, 11.5);
  assert.equal(l.panes[0].opacity, 1);
});

test("a hold freezes story time while movie time runs; the next clock picks up where it says", () => {
  assert.equal(layout(edit(), 4.2).panes[0].storyTime, 14);
  assert.equal(layout(edit(), 5.9).panes[0].storyTime, 14);
  // Without a story second, a segment runs on from where the one before left it.
  const e = edit(); e.segments[1].clock = { rate: 0.5 };
  assert.equal(layout(e, 5).panes[0].storyTime, 14.5);
});

test("a split is two near-square halves side by side, the kitchen on the left", () => {
  const l = layout(edit(), 12);
  assert.deepEqual(l.panes.map((p) => p.shotName), ["kitchen", "living room"]);
  assert.deepEqual(l.panes[0].rect, { x: 0, y: 0, w: 0.5, h: 1 });
  assert.deepEqual(l.panes[1].rect, { x: 0.5, y: 0, w: 0.5, h: 1 });
  const aspect = (r) => (r.w * SCREEN_ASPECT) / r.h;
  assert.ok(near(aspect(l.panes[0].rect), 8 / 9));
  // Both panes on the one shared clock.
  assert.equal(l.panes[0].storyTime, l.panes[1].storyTime);
});

test("at most two pictures outside a transition", () => {
  for (let m = 0; m < movieLength(edit()); m += 0.25) {
    const l = layout(edit(), m);
    const steady = l.panes.every((p) => p.opacity === 1) && l.panes.every((p) => p.rect.x >= 0 && p.rect.x + p.rect.w <= 1 + 1e-9);
    if (steady) assert.ok(l.panes.length <= 2, `at ${m}: ${l.panes.length} panes`);
  }
});

test("a box-in-box sits in its corner, the main picture's shape, over the main", () => {
  const l = layout(edit(), 7.5);
  assert.deepEqual(l.panes.map((p) => p.shotName), ["living room", "kitchen"]);
  const box = l.panes[1].rect;
  assert.ok(box.x < 0.1 && box.y + box.h > 0.9, "lower left");
  assert.ok(near(box.w, box.h), "16:9 like the screen");
});

test("a fade crosses the old picture into the new one", () => {
  const mid = layout(edit(), 6.5);
  assert.deepEqual(mid.panes.map((p) => [p.shotName, p.opacity]), [["living room", 1], ["living room", 0.5], ["kitchen", 0.5]]);
  // The outgoing picture's clock is its own (held at 14); the new one's at 20.5.
  assert.equal(mid.panes[0].storyTime, 14);
  assert.equal(mid.panes[1].storyTime, 20.5);
  assert.equal(layout(edit(), 7).panes.length, 2);
});

test("a reshape grows the box into the left half, then the main slides into the right", () => {
  const start = layout(edit(), 9), grow = layout(edit(), 9.5), slide = layout(edit(), 10.5), done = layout(edit(), 11);
  const r = (l, n) => l.panes.find((p) => p.shotName === n).rect;
  assert.ok(r(start, "kitchen").w < 0.4);
  assert.ok(r(grow, "kitchen").w > r(start, "kitchen").w && r(grow, "kitchen").w < 0.5);
  assert.deepEqual(r(grow, "living room"), { x: 0, y: 0, w: 1, h: 1 }, "the main holds the screen while the box grows");
  assert.ok(r(slide, "living room").x > 0 && r(slide, "living room").x < 0.5);
  assert.deepEqual(r(done, "kitchen"), { x: 0, y: 0, w: 0.5, h: 1 });
  assert.deepEqual(r(done, "living room"), { x: 0.5, y: 0, w: 0.5, h: 1 });
  // The growing box is drawn over the main picture.
  assert.deepEqual(grow.panes.map((p) => p.shotName), ["living room", "kitchen"]);
});

// The screen covered by the panes at full opacity, on a grid of points.
function uncovered(l) {
  const holes = [];
  for (let i = 0; i <= 32; i++) for (let j = 0; j <= 18; j++) {
    const x = Math.min(i / 32, 0.999), y = Math.min(j / 18, 0.999);
    if (!l.panes.some((p) => p.opacity === 1 && x >= p.rect.x && x < p.rect.x + p.rect.w && y >= p.rect.y && y < p.rect.y + p.rect.h)) holes.push([x, y]);
  }
  return holes;
}

test("planted: no black corner; through the box's growth into the split the screen is always covered", () => {
  for (let m = 9; m <= 11; m += 1 / 60) {
    const holes = uncovered(layout(edit(), m));
    assert.deepEqual(holes, [], `at movie ${m.toFixed(3)}: uncovered at ${JSON.stringify(holes.slice(0, 3))}`);
  }
  // The plant: the old way, the main sliding as fast as the box grows, leaves the upper left bare.
  const box = { x: 0.025, y: 0.635, w: 0.32, h: 0.32 }, main = { x: 0, y: 0, w: 1, h: 1 };
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k });
  const old = { panes: [{ opacity: 1, rect: lerp(main, { x: 0.5, y: 0, w: 0.5, h: 1 }, 0.5) }, { opacity: 1, rect: lerp(box, { x: 0, y: 0, w: 0.5, h: 1 }, 0.5) }] };
  assert.ok(uncovered(old).length > 0);
});

test("a slide pushes the old screen off as the new comes in from its side", () => {
  const mid = layout(edit(), 13.5);
  const aerial = mid.panes.find((p) => p.shotName === "aerial").rect;
  assert.ok(near(aerial.x, 0.5), `the aerial half in from the right, x ${aerial.x}`);
  assert.ok(mid.panes.filter((p) => p.shotName !== "aerial").every((p) => p.rect.x < 0.5 - 0.49));
});

test("the timeline: segments back to back, the last frame on the last segment", () => {
  assert.equal(movieLength(edit()), 15);
  assert.equal(layout(edit(), 4).segment, 1);
  assert.equal(layout(edit(), 15).segment, 4);
});

test("planted errors: a kitchen on the right, a missing shot, a long fade, a fade first, more fields", () => {
  const e1 = edit(); e1.segments[3].panes = { left: "living room", right: "kitchen" };
  throwsRole(() => checkEdit(e1), "director", "kitchen pane is the left one");
  const e2 = edit(); e2.segments[2].panes.corner = "lower right";
  throwsRole(() => checkEdit(e2), "director", "box sits on the left");
  const e3 = edit(); e3.segments[0].panes = { full: "garage" };
  throwsRole(() => checkEdit(e3), "editor", "no shot named");
  const e4 = edit(); e4.segments[3].enter.seconds = 5;
  throwsRole(() => checkEdit(e4), "editor", "lasts between 0 and");
  const e5 = edit(); e5.segments[0].enter = { kind: "fade", seconds: 1 };
  throwsRole(() => checkEdit(e5), "editor", "opens on a cut");
  const e6 = edit(); e6.segments[0].panes = { full: "lawn", box: "kitchen" };
  throwsRole(() => checkEdit(e6), "editor", "panes are");
  const e7 = edit(); e7.segments[0].clock = { story: -1 };
  throwsRole(() => checkEdit(e7), "editor", "0 or more");
  throwsRole(() => layout(edit(), -1), "editor", "movie time");
  // The near misses pass.
  checkEdit(edit());
});
