// Planted errors for each lane-1 check: every refused case next to an
// accepted near miss. Each case edits a fresh copy of scenes 1 and 2 and
// looks for one message (or its absence) naming the planted event.
//   node v2/tools/check.test.mjs
import { load } from "./load.mjs";
import { check } from "./check.mjs";

const ev = (S, id) => {
  for (const n of Object.keys(S.scenes)) { const e = S.scenes[n].events.find((x) => x.id === id); if (e) return e; }
  throw new Error(`no event ${id}`);
};
const setAnchor = (e, kind, ref) => { delete e.after; delete e.with; e[kind] = ref; };

// The messages after an edit: errors and warnings together.
function messages(edit) {
  const g = load();
  edit(g.Story);
  const { errors, warnings } = check(g);
  return [...errors, ...warnings];
}

let passed = 0, failed = 0;
// `refuse` must produce a message matching `pattern`; `accept`, the near
// miss, must not.
function plant(name, pattern, refuse, accept) {
  const bad = messages(refuse).filter((m) => pattern.test(m));
  const good = messages(accept).filter((m) => pattern.test(m));
  if (bad.length && !good.length) { passed++; console.log(`ok   ${name}: ${bad[0]}`); }
  else { failed++; console.log(`FAIL ${name}: refused ${bad.length ? "found" : "NOT found"}; near miss ${good.length ? "WRONGLY refused: " + good[0] : "accepted"}`); }
}
const none = () => {};

// anchors
plant("a cycle", /^anchors: 1\.[23] is in an anchor cycle: /,
  (S) => setAnchor(ev(S, "1.2"), "after", "1.3"), (S) => setAnchor(ev(S, "1.2"), "after", "1.1"));
plant("no anchor", /^anchors: 1\.4 has no anchor/, (S) => { delete ev(S, "1.4").after; }, none);
plant("two anchors", /^anchors: 1\.4 has 2 anchors/, (S) => { ev(S, "1.4").with = "1.1"; }, none);
plant("an unknown anchor", /^anchors: 1\.4 after names an unknown event "1\.99"/,
  (S) => setAnchor(ev(S, "1.4"), "after", "1.99"), (S) => setAnchor(ev(S, "1.4"), "after", "1.1"));
plant("after a mark", /^anchors: 1\.17 is after a mark/,
  (S) => setAnchor(ev(S, "1.17"), "after", "1.16#pull2"), (S) => setAnchor(ev(S, "1.17"), "with", "1.16#pull2"));
plant("a negative plus", /^anchors: 1\.19 has plus -0\.1/, (S) => { ev(S, "1.19").plus = -0.1; }, (S) => { ev(S, "1.19").plus = 0; });

// hand timing: the boundary is 0.5 s
plant("hand timing over 0.5", /^hand timing: 1\.19 /, (S) => { ev(S, "1.19").plus = 0.51; }, (S) => { ev(S, "1.19").plus = 0.5; });

// layers
plant("two body events at once", /^layers: 1\.19 is a body event of dog overlapping 1\.17/,
  (S) => { ev(S, "1.17").layer = "body"; ev(S, "1.19").layer = "body"; }, (S) => { ev(S, "1.17").layer = "body"; });

// moves and guards
plant("an illegal move", /^moves: 1\.24 scissors: bent -> in the hatch isn't an allowed move/,
  (S) => { ev(S, "1.24").changes = ["scissors: bent -> in the hatch"]; }, none);
plant("a move from the wrong state", /^moves: 1\.28 moves shears from "in the truck bed", but it is "in his hands"/,
  (S) => { ev(S, "1.28").changes = ["netting: tight on the tree -> heap", "shears: in the truck bed -> on the lawn"]; }, none);
plant("a failed guard: frustrated -> hasty on a choice", /^moves: 1\.25 robot mood: frustrated -> hasty needs a reply to another actor/,
  (S) => { ev(S, "1.25").changes = ["robot mood: frustrated -> hasty"]; }, none);
plant("a mood move on the dog's event", /^moves: 1\.22 robot mood moves only by robot's events/,
  (S) => { ev(S, "1.22").changes = ["robot mood: frustrated -> resourceful"]; delete ev(S, "1.25").changes; }, none);
plant("the setback guard: no failed attempt behind it", /^moves: 1\.21 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { delete ev(S, "1.20").attempts; }, none);
plant("the setback guard: an attempt that solves is no setback", /^moves: 2\.24 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { ev(S, "2.23").solves = "tangled in the netting"; delete ev(S, "2.26").solves; }, (S) => { delete ev(S, "2.26").solves; });
plant("the setback guard: a problem he doesn't own", /^moves: 2\.24 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { S.problems["tangled in the netting"].owner = "dog"; }, none);
plant("an attempt at a problem not raised yet", /^problems: 1\.20 attempts "the door is shut", which no earlier event raises/,
  (S) => { ev(S, "1.20").attempts = "the door is shut"; }, none);
plant("the front door moved by an actor", /^moves: 1\.3 front door moves only by front door's events/,
  (S) => { ev(S, "1.3").changes = ["front door: shut -> open"]; delete ev(S, "1.3a").changes; }, none);

// kinds
plant("no kind", /^kinds: 1\.4 declares no kind/, (S) => { delete ev(S, "1.4").reason; }, none);
plant("two kinds", /^kinds: 1\.4 declares 2 kinds/, (S) => { ev(S, "1.4").answers = "1.2"; }, none);
plant("a trait not his", /^kinds: 1\.4 gives the reason "sensible"/,
  (S) => { ev(S, "1.4").reason = "sensible: tidy"; }, (S) => { ev(S, "1.4").reason = "hasty: quick"; });
plant("a reason with no words", /^kinds: 1\.4 has reason "hasty"/, (S) => { ev(S, "1.4").reason = "hasty"; }, none);
plant("a reply to its own actor", /^kinds: 1\.11 answers 1\.9, its own actor's event/,
  (S) => { ev(S, "1.11").answers = "1.9"; }, none);
plant("a reply to a later event", /^kinds: 1\.11 answers 1\.13, which starts later/,
  (S) => { ev(S, "1.11").answers = "1.13"; }, none);
plant("a consequence of another character", /^kinds: 1\.6a is of 1\.5, another character's event/,
  (S) => { ev(S, "1.6a").of = "1.5"; }, none);
plant("a prop's choice", /^kinds: 1\.29 is a prop's event, so it must be a consequence/,
  (S) => { delete ev(S, "1.29").of; ev(S, "1.29").reason = "hasty: pop"; }, none);

// doors
plant("a path through the shut door", /^doors: 1\.5 crosses the front door at [\d.]+ while it is shut/,
  (S) => setAnchor(ev(S, "1.5"), "with", "1.3"), (S) => setAnchor(ev(S, "1.5"), "after", "1.3"));
plant("a door swung by nobody at it", /^doors: 1\.3a swings the front door, but robot \(1\.4\) is at/,
  (S) => { ev(S, "1.3a").of = "1.4"; }, none);

// walls
plant("a walk through the truck", /^walls: 1\.8 passes through the parked truck/,
  (S) => { ev(S, "1.8").parts[0].path = ["tailgate"]; }, none);
plant("a walk through a wall", /^walls: 1\.7b passes through the (hall|study)'s wall/,
  (S) => { ev(S, "1.7b").path = ["fridge"]; }, none);

// continuity
plant("a path starting elsewhere", /^continuity: 1\.10 starts at greet/,
  (S) => { ev(S, "1.10").from = "greet"; }, none);
plant("a path into a room with no place change", /^continuity: 2\.30 ends in the hall, but robot place is "outdoors" \(no place change\)/,
  (S) => { ev(S, "2.30").changes = ["tree: lying bagged -> carried bagged"]; }, none);

// problems
plant("a solve with no problem", /^problems: 1\.28 solves "the knot", which no earlier event raises/,
  (S) => { delete ev(S, "1.16").problem; }, none);
plant("a problem never solved", /^problems: 2\.21 raises "tangled in the netting", which is never solved/,
  (S) => { delete ev(S, "2.26").solves; }, none);
plant("a solved problem broken before its until", /^problems: 2\.31a breaks "the door is shut"/,
  (S) => { S.problems["the door is shut"].until = { after: "2.31a" }; }, (S) => { S.problems["the door is shut"].until = { after: "2.31" }; });

// holds
plant("overlapping holds", /^holds: 1\.21 \+0\.3 starts at [\d.]+, inside the hold at 1\.21/,
  (S) => { S.scenes[1].holds.push({ with: "1.21", plus: 0.3, for: 0.5, rate: 0.5 }); },
  (S) => { S.scenes[1].holds.push({ with: "1.21", plus: 0.4, for: 0.5, rate: 0.5 }); });

console.log(`check tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
