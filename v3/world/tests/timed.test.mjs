// Timed events: anchors, named pauses, laws of motion and consequence
// events. Each rule is proven by a planted error beside a near miss.

import { test } from "node:test";
import assert from "node:assert/strict";
import { solveStory } from "../events.mjs";
import { buildLaw, PAUSE_SECONDS } from "../laws.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { assertWorldError, buildStory } from "./helpers.mjs";

const world = buildStory(doorwayStory());
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} isn't ${expected}`);

// The first sproing as one act: his snip, and the sproing and his fall as
// its consequences.
function sproingAct() {
  return [
    { name: "the third snip", actor: "robot", at: 0, moves: ["rope: around the bag -> on the lawn, short"] },
    { name: "the sproing", actor: "robot", of: "the third snip", with: "the third snip", law: "spring",
      moves: [{ move: "tree: on the lawn, bagged -> open on the lawn", at: "start" }] },
    { name: "he is thrown back", actor: "robot", of: "the third snip", with: "the sproing", law: "fall",
      moves: [{ move: "robot body: standing -> thrown back", at: "start" }, { move: "robot body: thrown back -> lying", at: "#impact" }] },
    { name: "he sits up", actor: "robot", after: "he is thrown back", plus: "a beat", law: "pause", args: { pause: "a beat" },
      moves: ["robot body: lying -> sitting, dazed"] },
  ];
}
const solveWith = (change) => () => { const events = sproingAct(); change(events); return solveStory(world, events); };
const named = (events, name) => events.find((e) => e.name === name);

test("times follow from the first event's 0, the anchors and the laws", () => {
  const solved = solveStory(world, sproingAct());
  const times = (name) => solved.events.get(name);
  close(times("the third snip").endSeconds, 0);
  close(times("the sproing").endSeconds, buildLaw("spring").lengthSeconds);
  const fallSeconds = buildLaw("fall").lengthSeconds, beat = PAUSE_SECONDS["a beat"];
  close(times("he sits up").startSeconds, fallSeconds + beat);
  close(times("he sits up").endSeconds, fallSeconds + 2 * beat);
  // A move at a mark: he lands at the fall's impact.
  const impact = buildLaw("fall").marks["#impact"];
  assert.equal(solved.stateAt("robot body", impact - 1e-6), "thrown back");
  assert.equal(solved.stateAt("robot body", impact), "lying");
  assert.equal(solved.stateAt("robot body", fallSeconds + 2 * beat), "sitting, dazed");
  assert.equal(solved.stateAt("tree", 0), "open on the lawn");
});

test("with an event's mark: the moment its law publishes it", () => {
  const solved = solveStory(world, [...sproingAct(), { name: "a grunt", actor: "robot", with: "he is thrown back#impact" }]);
  close(solved.events.get("a grunt").startSeconds, buildLaw("fall").marks["#impact"]);
  assertWorldError(() => solveStory(world, [...sproingAct(), { name: "a grunt", actor: "robot", with: "he is thrown back#bang" }]), "director", "but he is thrown back's law publishes #impact");
  assertWorldError(() => solveStory(world, [...sproingAct(), { name: "a grunt", actor: "robot", after: "he is thrown back#impact" }]), "director", "a mark is a moment, so write with");
});

test("only the first event says at, and it says 0", () => {
  assertWorldError(solveWith((e) => { delete named(e, "he sits up").after; delete named(e, "he sits up").plus; named(e, "he sits up").at = 0; }), "director", 'says "at"; only the first event does');
  assertWorldError(solveWith((e) => { e[0].at = 1.5; }), "director", "the first event is at 0, got 1.5");
});

test("a pause is named, never written seconds", () => {
  assertWorldError(solveWith((e) => { named(e, "he sits up").plus = 0.5; }), "director", "plus is a named pause, never written seconds, got 0.5");
  assertWorldError(solveWith((e) => { named(e, "he sits up").plus = "a long beat"; }), "director", 'the pause law names a pause (a beat, ');
  solveWith((e) => { named(e, "he sits up").plus = "a beat"; })();
});

test("every event has exactly one anchor, on another event, with no cycle", () => {
  assertWorldError(solveWith((e) => { delete named(e, "he sits up").after; }), "director", "has no anchor");
  assertWorldError(solveWith((e) => { named(e, "he sits up").with = "the sproing"; }), "director", "2 anchors (after, with)");
  assertWorldError(solveWith((e) => { named(e, "he sits up").after = "he stands"; }), "director", 'names "he stands", which isn\'t an event');
  assertWorldError(solveWith((e) => { named(e, "he sits up").after = "he sits up"; }), "director", "is anchored on itself");
  assertWorldError(solveWith((e) => { e.push({ name: "a", actor: "wife", after: "b" }, { name: "b", actor: "wife", after: "a" }); }), "director", "is in an anchor cycle: a -> b -> a");
  assertWorldError(solveWith((e) => { e.push({ ...named(e, "he sits up") }); }), "director", 'event "he sits up" is named twice');
});

test("after an instant event is refused: write with for simultaneous", () => {
  // The third snip is instant, so "after" it would silently be "with" it.
  const afterSnip = (e) => { const sproing = named(e, "the sproing"); delete sproing.with; sproing.after = "the third snip"; };
  assertWorldError(solveWith(afterSnip), "director", 'is after "the third snip", whose law is instant (no length), so the two would be simultaneous; write with for simultaneous');
  // The near miss: after the sproing, which has a length.
  solveWith((e) => { const fall = named(e, "he is thrown back"); delete fall.with; fall.after = "the sproing"; fall.moves[0].at = "start"; })();
});

test("an event's law is a known law with its args", () => {
  assertWorldError(solveWith((e) => { named(e, "the sproing").law = "bounce"; }), "director", 'unknown law "bounce"');
  assertWorldError(solveWith((e) => { named(e, "the sproing").args = { seconds: 2 }; }), "director", "the spring law takes no args, got seconds");
});

test("a move lands at its event's start, end or a mark of its law", () => {
  assertWorldError(solveWith((e) => { named(e, "the sproing").moves[0].at = "#bang"; }), "director", 'is at "#bang"; a move is at "start", "end" or a mark of its law (none)');
  solveWith((e) => { named(e, "the sproing").moves[0].at = "end"; named(e, "he is thrown back").after = "the sproing"; delete named(e, "he is thrown back").with; })();
});

test("a consequence is the causing character's event (G8)", () => {
  assertWorldError(solveWith((e) => { named(e, "the sproing").actor = "wife"; }), "director", 'is a consequence of "the third snip", so its actor is robot, the causing character, not wife');
  assertWorldError(solveWith((e) => { named(e, "the sproing").of = "the fourth snip"; }), "director", 'is "of" "the fourth snip", which isn\'t an event');
});

test("a consequence is anchored inside its act", () => {
  const withUnrelated = (e) => { e.push({ name: "she watches", actor: "wife", with: "the third snip" }); };
  assertWorldError(solveWith((e) => { withUnrelated(e); named(e, "he is thrown back").with = "she watches"; }), "director", 'is a consequence of "the third snip", but it is anchored on "she watches", outside that act');
  // The near miss: anchored on another consequence of the same act.
  solveWith((e) => { withUnrelated(e); named(e, "he is thrown back").with = "the sproing"; })();
});

test("ties hold across an act's consequences, and not across acts (G5)", () => {
  // The sproing as a consequence of another act, not of the snip (his fall
  // then anchored on the snip, inside its act).
  const sproingAlone = (e) => {
    e.push({ name: "he steps back", actor: "robot", with: "the third snip" });
    Object.assign(named(e, "the sproing"), { of: "he steps back", with: "he steps back" });
    named(e, "he is thrown back").with = "the third snip";
  };
  assertWorldError(solveWith(sproingAlone), "director", "rope: around the bag -> on the lawn, short forces tree: on the lawn, bagged -> open on the lawn, which its act doesn't make");
  // His fall as an event of its own: the sproing's act leaves it out.
  assertWorldError(solveWith((e) => { delete named(e, "he is thrown back").of; }), "director", "forces robot body: standing -> thrown back, which its act doesn't make");
});

test("a forced move comes at or after its forcing move", () => {
  // The tree opens at the sproing's end, but his fall starts with the snip.
  const fallsFirst = (e) => { named(e, "the sproing").moves[0].at = "end"; named(e, "he is thrown back").with = "the third snip"; };
  assertWorldError(solveWith(fallsFirst), "director", "robot body: standing -> thrown back is forced by tree: on the lawn, bagged -> open on the lawn, which comes later");
  // The near miss: his fall starts at the sproing's end.
  solveWith((e) => { named(e, "the sproing").moves[0].at = "end"; named(e, "he is thrown back").after = "the sproing"; delete named(e, "he is thrown back").with; })();
});

test("laws are closed form: any moment on its own, the same every time", () => {
  const walk = buildLaw("walk", { path: [[0, 0], [3.3, 0]] });
  close(walk.lengthSeconds, 3);
  assert.deepEqual(walk.at(0.5), walk.at(0.5));
  close(walk.at(0.5).point[0], 1.65);
  close(walk.at(0.5).facingRadians, Math.PI / 2);
  assert.throws(() => buildLaw("walk", { path: [[0, 0]] }), /a path needs two points/);
  assert.throws(() => buildLaw("swing", { length: 2 }), /takes no args/);
});
