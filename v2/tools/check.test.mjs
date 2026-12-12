// Planted errors for each lane-1 check: every refused case next to an
// accepted near miss, and each near miss is itself an edited story (a
// small legal change beside the planted one, never the story as written).
// Each case edits a fresh copy of scenes 1 and 2 and looks for one message
// (or its absence) naming the planted event.
//   node v2/tools/check.test.mjs
import { load, SCRIPTS } from "./load.mjs";
import { check } from "../supervisor/check.mjs";
import { checkArt } from "./art_checks.mjs";

const ev = (S, id) => {
  for (const n of Object.keys(S.scenes)) { const e = S.scenes[n].events.find((x) => x.id === id); if (e) return e; }
  throw new Error(`no event ${id}`);
};
const del = (S, id) => { for (const n of Object.keys(S.scenes)) { const i = S.scenes[n].events.findIndex((x) => x.id === id); if (i >= 0) { S.scenes[n].events.splice(i, 1); return; } } throw new Error(`no event ${id}`); };
const ins = (S, afterId, e) => { for (const n of Object.keys(S.scenes)) { const i = S.scenes[n].events.findIndex((x) => x.id === afterId); if (i >= 0) { S.scenes[n].events.splice(i + 1, 0, e); return; } } throw new Error(`no event ${afterId}`); };
const setAnchor = (e, kind, ref) => { delete e.after; delete e.with; e[kind] = ref; };

// R10's dog: out from the living room through the front door as 2.30's
// carry ends; `plus` (after 2.30's start) is solved below so the dog crosses
// 0.3 s into 2.31a's swing, or 0.3 s before it starts.
const slipOut = (plus) => ({ id: "2.32", name: "the dog slips out", actor: "dog", with: "2.30", plus, reason: "friendly: after the snow",
  changes: ["dog place: in the living room -> in the hall -> outdoors"], law: "gallop", path: ["arch", "hall", "doorstep"] });

// Scenes 1 and 2 only: the lane-1 cases edit them and nothing after them.
const SCENES_1_2 = SCRIPTS.filter((s) => !/scene[3-9]\.js$/.test(s));
// The check's answer after an edit (of the Story, with the globals beside
// it for an edit that needs the floor plan). `all` loads every scene,
// `cut` checks with those optional groups cut, and `camera` adds the
// camera checks.
function checked(edit, { all = false, cut = [], camera = false } = {}) {
  const g = load(all ? {} : { scripts: SCENES_1_2 });
  // Scenes 1 and 2 alone: only their problems (the later scenes raise the rest).
  if (!all) {
    const raised = new Set(g.Events.gather(g.Story).map((e) => e.problem).filter(Boolean));
    for (const k of Object.keys(g.Story.problems)) if (!raised.has(k)) delete g.Story.problems[k];
  }
  edit(g.Story, g);
  return check(g, { cut, camera });
}

const R10 = (() => {
  const r = checked((S) => S.scenes[2].events.push(slipOut(0)));
  if (!r.solved) throw new Error(`R10's setup doesn't solve: ${r.errors[0]}`);
  const s = r.solved, d = s.byId.get("2.32");
  const lag = d.marks["@front door"] - d.start, carry = s.byId.get("2.30").start, swing = s.byId.get("2.31a").start;
  return { plusInSwing: +(swing + 0.3 - lag - carry).toFixed(3), plusBeforeSwing: +(swing - 0.3 - lag - carry).toFixed(3) };
})();

let passed = 0, failed = 0;
// `refuse` must produce a message (an error or a warning) matching
// `pattern`; `accept`, the near miss, must pass: no error at all, and no
// message matching `pattern`.
// `opts` goes to `checked`; `opts.onlyItsCheck`: the near miss need only
// pass the planted check (for a plant whose near miss moves a camera that
// other shots share).
function plant(name, pattern, refuse, accept, opts = {}) {
  const onlyItsCheck = !!opts.onlyItsCheck;
  const r = checked(refuse, opts), a = checked(accept, opts);
  const bad = [...r.errors, ...r.warnings].filter((m) => pattern.test(m));
  const its = pattern.source.match(/^\^([a-z -]+):/)[1];
  const wrong = [...a.errors.filter((m) => !onlyItsCheck || m.startsWith(`${its}:`)), ...a.warnings.filter((m) => pattern.test(m))];
  if (bad.length && !wrong.length) { passed++; console.log(`ok   ${name}: ${bad[0]}`); }
  else { failed++; console.log(`FAIL ${name}: refused ${bad.length ? "found" : "NOT found"}; near miss ${wrong.length ? "WRONGLY refused: " + wrong[0] : "accepted"}`); }
}
// `f` (given fresh globals) must throw a message matching `pattern`;
// `nearMiss` must not throw.
function refuses(name, pattern, f, nearMiss) {
  const threw = (fn) => { try { fn(load({ scripts: SCENES_1_2 })); return null; } catch (x) { return x.message; } };
  const bad = threw(f), good = threw(nearMiss);
  if (bad && pattern.test(bad) && good === null) { passed++; console.log(`ok   ${name}: ${bad}`); }
  else { failed++; console.log(`FAIL ${name}: refused ${bad ? (pattern.test(bad) ? "found" : "with another message: " + bad) : "NOT found"}; near miss ${good ? "WRONGLY refused: " + good : "accepted"}`); }
}

// anchors and the format
plant("a cycle", /^anchors: 1\.[23] is in an anchor cycle: /,
  (S) => setAnchor(ev(S, "1.2"), "after", "1.3"), (S) => { ev(S, "1.2").plus = 2.1; });
plant("no anchor", /^anchors: 1\.4 has no anchor/, (S) => { delete ev(S, "1.4").after; }, (S) => setAnchor(ev(S, "1.4"), "after", "1.2"));
plant("two anchors", /^anchors: 1\.4 has 2 anchors/, (S) => { ev(S, "1.4").with = "1.1"; }, (S) => { ev(S, "1.4").plus = 0.2; });
plant("an unknown anchor", /^anchors: 1\.4 after names an unknown event "1\.99"/,
  (S) => setAnchor(ev(S, "1.4"), "after", "1.99"), (S) => setAnchor(ev(S, "1.4"), "after", "1.2"));
plant("after a mark", /^anchors: 1\.17 is after a mark/,
  (S) => setAnchor(ev(S, "1.17"), "after", "1.16#pull2"), (S) => setAnchor(ev(S, "1.17"), "with", "1.16#pull1"));
plant("a negative plus", /^anchors: 1\.19 has plus -0\.1/, (S) => { ev(S, "1.19").plus = -0.1; }, (S) => { ev(S, "1.19").plus = 0; });
plant("from on a seq", /^anchors: 2\.29 has from on a seq law/,
  (S) => { ev(S, "2.29").from = "bag tip"; }, (S) => { ev(S, "1.26").from = "lawn spot"; });
plant("a computed place named like a mark", /^solve: scene 2 computes "hall", which is already a mark/,
  (S) => { S.scenes[2].computed.hall = { at: "2.8" }; }, (S) => { S.scenes[2].computed["flung again"] = { at: "2.8" }; });

plant("a skip note that isn't words", /^anchors: 1\.26 has skip true: a skip note is words/,
  (S) => { ev(S, "1.26").skip = true; }, (S) => { ev(S, "1.26").skip = "the walk to the truck and back"; });

// hand timing: the boundary is 0.5 s
plant("hand timing over 0.5", /^hand timing: 1\.19 /, (S) => { ev(S, "1.19").plus = 0.51; }, (S) => { ev(S, "1.19").plus = 0.5; });

// layers, and moves only on the body layer
plant("two body events at once", /^layers: 1\.19 is a body event of dog overlapping 1\.17/,
  (S) => { ev(S, "1.17").layer = "body"; ev(S, "1.19").layer = "body"; }, (S) => { ev(S, "1.17").layer = "body"; });
plant("a path on the head layer (review T5)", /^solve: 1\.17 moves dog on the head layer/,
  (S) => { const a = ev(S, "1.17"); a.law = "trot"; a.path = ["greet"]; delete a.length; },
  (S) => { const a = ev(S, "1.17"); a.law = "trot"; a.path = ["greet"]; delete a.length; a.layer = "body"; });

// kinds, and causes in the anchor chain within the window
plant("no kind", /^kinds: 1\.4 declares no kind/, (S) => { delete ev(S, "1.4").reason; }, (S) => { ev(S, "1.4").reason = "hasty: out at once"; });
plant("two kinds", /^kinds: 1\.4 declares 2 kinds/, (S) => { ev(S, "1.4").answers = "1.2"; }, (S) => { const e = ev(S, "1.4"); delete e.reason; e.of = "1.1"; e.does = "falls"; });
plant("a trait not his", /^kinds: 1\.4 gives the reason "sensible"/,
  (S) => { ev(S, "1.4").reason = "sensible: tidy"; }, (S) => { ev(S, "1.4").reason = "hasty: quick"; });
plant("a reason with no words", /^kinds: 1\.4 has reason "hasty"/, (S) => { ev(S, "1.4").reason = "hasty"; }, (S) => { ev(S, "1.4").reason = "hasty: x"; });
plant("a reply to its own actor", /^kinds: 1\.11 answers 1\.9, its own actor's event/,
  (S) => { ev(S, "1.11").answers = "1.9"; }, (S) => { ev(S, "1.11").length = 0.6; });
plant("a reply to a later event", /^kinds: 1\.1[14] answers 1\.13, which starts later/,
  (S) => { ev(S, "1.11").answers = "1.13"; }, (S) => { ev(S, "1.13").length = 2.0; });
plant("a consequence of another character", /^kinds: 1\.6a is of 1\.5, another character's event/,
  (S) => { delete ev(S, "1.6a").because; ev(S, "1.6a").of = "1.5"; }, (S) => { ev(S, "1.6a").length = 0.6; });
plant("a prop's choice", /^kinds: 1\.29 is a prop's event, so it must be a consequence/,
  (S) => { delete ev(S, "1.29").of; ev(S, "1.29").reason = "hasty: pop"; }, (S) => { ev(S, "1.29").plus = 0.2; });
plant("a cause outside the anchor chain", /^kinds: 1\.6 answers 1\.5, which isn't in its anchor chain/,
  (S) => { ev(S, "1.6").answers = "1.5"; }, (S) => { ev(S, "1.6").answers = "1.1"; });
const blink = (of) => ({ id: "2.30x", name: "he blinks", actor: "robot", after: "2.30", of, does: "blinks", layer: "face", length: 0.4 });
plant("a consequence of an old event (review T1)", /^kinds: 2\.30x is of 1\.1, which (isn't in its anchor chain|ended)/,
  (S) => ins(S, "2.30", blink("1.1")), (S) => ins(S, "2.30", blink("2.30")));
plant("a choice written as a consequence (review M3: 1.24)", /^kinds: 1\.24 is a consequence \(of 1\.23\), so it must be an involuntary act/,
  (S) => { const e = ev(S, "1.24"); delete e.reason; e.of = "1.23"; },
  (S) => { const e = ev(S, "1.24"); delete e.reason; e.of = "1.23"; e.does = "blinks"; e.layer = "face"; delete e.changes; });
plant("a glare written as a consequence (review N3: 2.27)", /^kinds: 2\.27 is a consequence \(of 2\.26\), so it must be an involuntary act \(does: .*\), not "glares"/,
  (S) => { const e = ev(S, "2.27"); delete e.reason; e.of = "2.26"; e.does = "glares"; },
  (S) => { const e = ev(S, "2.27"); delete e.reason; e.of = "2.26"; e.does = "blinks"; });
plant("frustration 30 s after its setback, through an of chain (review R1)", /^moves: 2\.32 robot mood: hasty -> frustrated needs at a setback to him: its setback, 2\.23, ended/,
  (S) => {
    for (const id of ["2.25", "2.26", "2.27", "2.28", "2.29", "2.30", "2.31"]) { const e = ev(S, id); delete e.reason; e.of = e.after; }
    S.scenes[2].events.push({ id: "2.32", name: "he fumes, for no reason", actor: "robot", after: "2.31a", of: "2.31", does: "fumes", changes: ["robot mood: hasty -> frustrated"], length: 1.0 });
  },
  (S) => { ev(S, "2.5").length = 2.5; });
plant("the setback walk is bounded as a whole: 3.5 s refused, 2.5 s accepted", /^moves: 2\.6 robot mood: hasty -> frustrated needs at a setback to him: its setback, 2\.4, ended 3\.50 s/,
  (S) => { ev(S, "2.5").length = 3.5; }, (S) => { ev(S, "2.5").length = 2.5; });
plant("frustration long after its setback (review T2)", /^kinds: 2\.32 is of 1\.20/,
  (S) => { S.scenes[2].events.push({ id: "2.32", name: "he fumes", actor: "robot", after: "2.31a", of: "1.20", does: "fumes", changes: ["robot mood: hasty -> frustrated"], length: 1.0 }); },
  (S) => { S.scenes[2].events.push({ id: "2.32", name: "he blinks", actor: "robot", after: "2.31a", of: "2.31", does: "blinks", length: 0.5, layer: "face" }); });
plant("the cause window: over 3 s refused, under accepted", /^kinds: 1\.34 is of 1\.29, which ended [\d.]+ s before it starts/,
  (S) => { ev(S, "1.33").length = 4.0; }, (S) => { ev(S, "1.33").length = 3.5; });

plant("a cause that is a held state, not held (review S4)", /^kinds: 1\.6a is because "front door: shut", but front door is "open" at its start/,
  (S) => { ev(S, "1.6a").because = "front door: shut"; }, (S) => { ev(S, "1.6a").because = "truck: parked"; });
plant("a held-state cause naming no machine", /^kinds: 1\.6a is because "snow: falling", but there is no machine "snow"/,
  (S) => { ev(S, "1.6a").because = "snow: falling"; }, (S) => { ev(S, "1.6a").because = "wife doing: at the door"; });

// moves and guards
plant("an illegal move", /^moves: 1\.24 scissors: bent -> in the hatch isn't an allowed move/,
  (S) => { ev(S, "1.24").changes = ["scissors: bent -> in the hatch"]; },
  (S) => { ev(S, "1.24").changes = ["scissors: bent -> in the hatch"]; S.machines.find((m) => m.name === "scissors").moves.push("bent -> in the hatch"); });
plant("a move from the wrong state", /^moves: 1\.28 moves shears from "in the truck bed", but it is "in his hands"/,
  (S) => { ev(S, "1.28").changes = ["netting: tight on the tree -> heap", "shears: in the truck bed -> on the lawn"]; },
  (S) => { delete ev(S, "1.26").changes; ev(S, "1.28").changes = ["netting: tight on the tree -> heap", "shears: in the truck bed -> in his hands -> on the lawn"]; });
plant("a failed guard: frustrated -> hasty on a choice", /^moves: 1\.25 robot mood: frustrated -> hasty needs a reply to another actor/,
  (S) => { ev(S, "1.25").changes = ["robot mood: frustrated -> hasty"]; },
  (S) => {
    ins(S, "1.24", { id: "1.24d", name: "the dog whines", actor: "dog", with: "1.24", plus: 0.5, answers: "1.24", length: 0.6, layer: "voice" });
    const e = ev(S, "1.25"); e.changes = ["robot mood: frustrated -> hasty"]; delete e.reason; e.answers = "1.24d"; setAnchor(e, "after", "1.24d");
    ev(S, "1.30").changes = ["robot body: standing -> lying"];
    // Hasty, the fall is quicker, so the open tree's still hold would run into the daze's.
    S.scenes[1].holds = S.scenes[1].holds.filter((h) => h.after !== "1.29");
  });
plant("a mood move on the dog's event", /^moves: 1\.22 robot mood moves only by robot's events/,
  (S) => { ev(S, "1.22").changes = ["robot mood: frustrated -> resourceful"]; delete ev(S, "1.25").changes; },
  (S) => { ev(S, "1.24").changes = ["scissors: bent -> on the lawn", "robot mood: frustrated -> resourceful"]; delete ev(S, "1.25").changes; });
plant("the setback guard: no failed attempt behind it", /^moves: 1\.21 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { delete ev(S, "1.20").attempts; }, (S) => { delete ev(S, "1.20").attempts; ev(S, "1.21").of = "1.16"; });
plant("the setback guard: an attempt that solves is no setback", /^moves: 2\.24 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { ev(S, "2.23").solves = "tangled in the netting"; delete ev(S, "2.26").solves; },
  (S) => { delete ev(S, "2.26").solves; ev(S, "2.27").solves = "tangled in the netting"; });
plant("the setback guard: a problem he doesn't own", /^moves: 2\.24 robot mood: hasty -> frustrated needs at a setback to him/,
  (S) => { S.problems["tangled in the netting"].owner = "dog"; }, (S) => { S.problems["the door is shut"].owner = "dog"; });
plant("the front door moved by an actor", /^moves: 1\.3 front door moves only by front door's events/,
  (S) => { ev(S, "1.3").changes = ["front door: shut -> open"]; delete ev(S, "1.3a").changes; }, (S) => { ev(S, "1.3").length = 0.3; });

// doors
plant("a path through the shut door", /^doors: 1\.5 takes dog through the front door at [\d.]+ while it is shut/,
  (S) => setAnchor(ev(S, "1.5"), "with", "1.2"), (S) => { ev(S, "1.5").plus = 0.1; });
plant("a path through the door as it swings open (review R4)", /^doors: 1\.5 takes dog through the front door at [\d.]+ while it swings \(1\.3a/,
  (S) => { const e = ev(S, "1.5"); setAnchor(e, "with", "1.3a"); e.law = "gallop"; }, (S) => { ev(S, "1.5").law = "gallop"; });
plant("a door's change moved to its swing's start (review R4)", /^solve: 1\.3a changes front door at "start": a door's change takes effect at its swing's end/,
  (S) => { ev(S, "1.3a").changes = [{ change: "front door: shut -> open", at: "start" }]; },
  (S) => { ev(S, "1.3a").changes = [{ change: "front door: shut -> open" }]; });
plant("the dog through the door as it swings shut (review R10)", /^doors: 2\.32 takes dog through the front door at [\d.]+ while it swings \(2\.31a/,
  (S) => S.scenes[2].events.push(slipOut(R10.plusInSwing)), (S) => S.scenes[2].events.push(slipOut(R10.plusBeforeSwing)));
plant("a door opened as he runs up, with no act on it (review R3)", /^doors: 1\.37a swings the front door because of 1\.36, which doesn't act on it/,
  (S) => { del(S, "1.37"); setAnchor(ev(S, "1.37a"), "after", "1.36"); ev(S, "1.37a").of = "1.36"; },
  (S) => { del(S, "1.37"); setAnchor(ev(S, "1.37a"), "after", "1.36"); ev(S, "1.37a").of = "1.36"; Object.assign(ev(S, "1.36"), { acts: "front door", does: "shoves" }); });
plant("a door opened because she waved (review R3b)", /^doors: 1\.3a swings the front door because of 1\.6, which doesn't act on it/,
  (S) => { del(S, "1.3"); const d = ev(S, "1.3a"); setAnchor(d, "after", "1.6"); d.of = "1.6"; ev(S, "1.7b").changes = ["wife place: in the hall -> in the kitchen"]; },
  (S) => { del(S, "1.3"); const d = ev(S, "1.3a"); setAnchor(d, "after", "1.6"); d.of = "1.6"; ev(S, "1.7b").changes = ["wife place: in the hall -> in the kitchen"]; Object.assign(ev(S, "1.6"), { acts: "front door", does: "opens" }); setAnchor(ev(S, "1.6a"), "after", "1.5"); });
plant("a door act the wrong way", /^doors: 1\.7a swings the front door shut, but 1\.7 opens it, which makes it open/,
  (S) => { ev(S, "1.7").does = "opens"; }, (S) => { ev(S, "1.7").does = "heels"; });
plant("an act on a door that isn't a door act", /^doors: 1\.37 acts on the front door but does "waves"/,
  (S) => { ev(S, "1.37").does = "waves"; }, (S) => { ev(S, "1.37").does = "opens"; });
plant("an act on a door with no swing", /^doors: 1\.36 shoves the front door, but no swing of it is a consequence of 1\.36/,
  (S) => { Object.assign(ev(S, "1.36"), { acts: "front door", does: "shoves" }); },
  (S) => { Object.assign(ev(S, "1.36"), { acts: "front door", does: "shoves" }); del(S, "1.37"); setAnchor(ev(S, "1.37a"), "after", "1.36"); ev(S, "1.37a").of = "1.36"; });
plant("a fall through the shut door (review T4)", /^doors: 1\.36x takes robot through the front door/,
  (S) => { ins(S, "1.36", { id: "1.36x", name: "he trips", actor: "robot", after: "1.36", reason: "hasty: trips on the step", law: "fall", args: { back: 1.5, toward: "hall" } }); setAnchor(ev(S, "1.37"), "after", "1.36x"); },
  (S) => { ins(S, "1.36", { id: "1.36x", name: "he trips", actor: "robot", after: "1.36", reason: "hasty: trips on the step", law: "fall", args: { back: 0.3, toward: "hall" } }); setAnchor(ev(S, "1.37"), "after", "1.36x"); });
plant("a door opened because the dog barked (review T3)", /^doors: 1\.3a swings the front door because of dog/,
  (S) => { del(S, "1.3"); const d = ev(S, "1.3a"); d.after = "1.2"; d.of = "1.2"; Object.assign(ev(S, "1.2"), { acts: "front door", does: "opens" }); ev(S, "1.7b").changes = ["wife place: in the hall -> in the kitchen"]; },
  (S) => setAnchor(ev(S, "1.3"), "with", "1.2"));
plant("a door's cause that isn't its anchor", /^doors: 1\.3a swings the front door; its cause must be its own anchor/,
  (S) => { ev(S, "1.3a").plus = 0.1; }, (S) => { ev(S, "1.3").length = 0.3; });
plant("a door swung by nobody at it", /^doors: 1\.37a swings the front door, but robot \(1\.35\) is at/,
  (S) => { const d = ev(S, "1.37a"); d.after = "1.35"; d.of = "1.35"; Object.assign(ev(S, "1.35"), { acts: "front door", does: "shoves" }); }, (S) => { ev(S, "1.37").length = 0.4; });

// walls
plant("a walk through the truck", /^walls: 1\.8 takes robot through the parked truck/,
  (S) => { ev(S, "1.8").parts[0].path = ["tailgate"]; }, (S) => { ev(S, "1.8").parts[1].length = 1.0; });
plant("a walk through a wall", /^walls: 1\.7b takes wife through the (hall|study)'s wall/,
  (S) => { const e = ev(S, "1.7b"); e.path = ["fridge"]; e.changes = [{ change: "wife place: in the hall -> in the kitchen", at: "@fridge" }]; },
  (S) => { const e = ev(S, "1.7b"); e.path = ["hall", "kitchen door", "fridge"]; e.changes = [{ change: "wife place: in the hall -> in the kitchen", at: "@kitchen door" }]; });
// A path corner `depth` metres past a wall or into an obstacle (negative:
// short of it), at the floor plan's mark "spike".
const spiked = (S, g, place, path) => { g.FloorPlan.marks.spike = place; ev(S, path.id).path = path.points; };
plant("a corner 1 cm through the hall's wall (review R7a)", /^walls: 2\.22 takes dog through the hall's wall at x 11\.6/,
  (S, g) => spiked(S, g, [11.6 - 0.01, 17.5], { id: "2.22", points: ["doorstep", "hall", "spike", "arch", "rug"] }),
  (S, g) => spiked(S, g, [11.6 + 0.01, 17.5], { id: "2.22", points: ["doorstep", "hall", "spike", "arch", "rug"] }));
plant("a corner 1 cm into the parked truck (review R7b)", /^walls: 2\.2 takes dog through the parked truck/,
  (S, g) => spiked(S, g, [4.0 - 0.01, 12.0], { id: "2.2", points: ["spike", "doorside"] }),
  (S, g) => spiked(S, g, [4.0 + 0.01, 12.0], { id: "2.2", points: ["spike", "doorside"] }));
plant("the carried tree's end through a wall (review T8)", /^walls: 2\.30 takes the tree's (base|tip) through the (hall|living room)'s wall/,
  (S) => { ev(S, "2.30").path = ["doorstep", "hall", "door east"]; }, (S) => { ev(S, "2.30").path = ["push spot", "doorstep", "hall", "hall in"]; });

// continuity and places
plant("a path starting elsewhere", /^continuity: 1\.10 starts at greet/,
  (S) => { ev(S, "1.10").from = "greet"; }, (S) => { delete ev(S, "1.10").from; });
plant("a path into a room with no place change", /^continuity: 2\.30 has robot in the hall/,
  (S) => { ev(S, "2.30").changes = ["tree: lying bagged -> carried bagged"]; },
  (S) => { ev(S, "2.30").changes = [{ change: "tree: lying bagged -> carried bagged", at: "start" }, { change: "robot place: outdoors -> in the hall", at: "@front door" }]; });
plant("in the cab while he walks the lawn (review R2)", /^continuity: 1\.4 has robot outdoors at [\d.]+, but robot place is "in the cab" \(in the cab\)/,
  (S) => { ev(S, "1.4").changes = []; ev(S, "1.35").changes = ["robot body: sitting -> standing", "robot place: in the cab -> outdoors"]; },
  (S) => { ev(S, "1.4").changes = [{ change: "robot place: in the cab -> outdoors", at: "@the cab" }]; });
plant("a dip into the hall with no place change (review R9)", /^continuity: 2\.2 has dog in the hall at [\d.]+, but dog place is "outdoors"/,
  (S) => { ev(S, "2.2").path = ["doorstep", "hall", "doorstep", "doorside"]; },
  (S) => { const e = ev(S, "2.2"); e.path = ["doorstep", "hall", "doorstep", "doorside"]; e.changes = ["dog place: outdoors -> in the hall -> outdoors"]; });
plant("a place changed while standing still", /^continuity: 2\.31 has robot in the hall at [\d.]+, but robot place is "in the living room"/,
  (S) => { ev(S, "2.31").changes = ["robot place: in the hall -> in the living room"]; },
  (S) => { S.scenes[2].events.push({ id: "2.32", name: "he goes through", actor: "robot", after: "2.31a", reason: "hasty: in with it", changes: ["robot place: in the hall -> in the living room"], law: "walk", path: ["arch"] }); });
plant("a character's start outside its first place", /^continuity: - has cat in the living room at 0\.00, but cat place is "on the sill" \(in the front window sill\)/,
  (S) => { S.characters.cat.start = "rug"; },
  (S) => { S.characters.cat.start = "rug"; S.machines.find((m) => m.name === "cat place").initial = "floor"; });
plant("a place state with no region", /^continuity: - cat place's states "on the mantel" name no region/,
  (S) => { const m = S.machines.find((x) => x.name === "cat place"); m.states.push("on the mantel"); m.moves.push("floor -> on the mantel"); },
  (S) => { const m = S.machines.find((x) => x.name === "cat place"); m.states.push("on the mantel"); m.moves.push("floor -> on the mantel"); S.placeRegions["cat place"]["on the mantel"] = "living room"; });
plant("a list of at, one short", /^solve: 2\.22 changes dog place in 2 steps but gives 1 at/,
  (S) => { ev(S, "2.22").changes = [{ change: "dog place: outdoors -> in the hall -> in the living room", at: ["@front door"] }, { change: "dog attitude: startled -> bolting -> frightened", at: "start" }]; },
  (S) => { ev(S, "2.22").changes = [{ change: "dog place: outdoors -> in the hall -> in the living room", at: ["@front door", "@the arch"] }, { change: "dog attitude: startled -> bolting -> frightened", at: "start" }]; });
plant("a place changed before the crossing (review T6)", /^continuity: 2\.22 has dog outdoors at [\d.]+, but dog place is "in the (hall|living room)"/,
  (S) => { ev(S, "2.22").changes = [{ change: "dog place: outdoors -> in the hall -> in the living room", at: ["start", "start"] }, { change: "dog attitude: startled -> bolting -> frightened", at: "start" }]; },
  (S) => { ev(S, "2.22").changes = [{ change: "dog place: outdoors -> in the hall -> in the living room", at: ["@front door", "@the arch"] }, { change: "dog attitude: startled -> bolting -> frightened", at: "start" }]; });

// the solver's audit: a mood read before an event solved later changed it
// A small story of its own: the dog starts on the lawn, and W, a setback
// (it raises "x", which Q solves), makes him frustrated.
const smallStory = (S, wAnchor) => {
  S.characters.dog.start = "path";
  S.machines.find((m) => m.name === "dog place").initial = "outdoors";
  S.problems = { x: { owner: "robot", stays: { machine: "truck", is: "driving" }, until: "the end" } };
  S.scenes = { 1: { events: [
    { id: "a", name: "a", actor: "robot", at: 0, reason: "hasty: x", length: 1 },
    { id: "P", name: "P", actor: "dog", with: "a", reason: "friendly: x", law: "trot", from: "path", path: ["greet", "cab"], until: { with: "Q" } },
    { id: "b", name: "b", actor: "robot", after: "a", reason: "hasty: x", length: 3 },
    { id: "Q", name: "Q", actor: "robot", after: "b", reason: "hasty: x", solves: "x", length: 1 },
    { id: "W", name: "W", actor: "robot", with: wAnchor, reason: "hasty: x", problem: "x", layer: "voice", changes: ["robot mood: hasty -> frustrated"], length: 0.2 },
  ] } };
};
plant("a tempo the finished story contradicts (review order.mjs)", /^solve: Q read robot mood as "hasty" at [\d.]+, but in the solved story it is "frustrated"/,
  (S) => smallStory(S, "P@greet"), (S) => smallStory(S, "b"));

// The fall's aim (review R6): F falls away from the dog, but W, the dog's
// trot, is solved only when P publishes @hall (P ends at its until, Q), so
// F read where the dog was before W moved him.
const fallStory = (S, wAnchor) => {
  S.problems = {};
  S.scenes = { 1: { events: [
    { id: "a", name: "a", actor: "robot", at: 0, reason: "hasty: x", length: 1 },
    { id: "P", name: "P", actor: "wife", with: "a", reason: "sensible: x", law: "walk", path: ["hall", "kitchen door"], until: { with: "Q" } },
    { id: "b", name: "b", actor: "robot", after: "a", reason: "hasty: x", length: 3 },
    { id: "F", name: "F", actor: "robot", after: "b", reason: "hasty: x", law: "fall", args: { back: 0.1, awayFrom: "dog" }, changes: ["robot body: standing -> lying"] },
    { id: "Q", name: "Q", actor: "robot", after: "F", reason: "hasty: x", length: 1 },
    { id: "W", name: "W", actor: "dog", with: wAnchor, reason: "friendly: x", law: "trot", path: ["arch", "rug"], changes: ["dog place: in the hall -> in the living room"] },
  ] } };
};
plant("a fall aimed where the dog was (review R6)", /^solve: F read dog at [\d., ]+ at [\d.]+, but in the solved story dog is at/,
  (S) => fallStory(S, "P@hall"), (S) => fallStory(S, "a"));

// who: a character's event moves its own body; a prop's, only whom it may
plant("the tree's event moves the dog (review R5)", /^solve: 2\.22 is the tree's event and moves dog, but the tree may move only robot/,
  (S) => { const e = ev(S, "2.22"); e.actor = "tree"; delete e.answers; e.of = "2.20"; e.args = { who: "dog" }; },
  (S) => { const e = ev(S, "2.22"); e.actor = "tree"; delete e.answers; e.of = "2.20"; e.args = { who: "dog" }; S.propMovers.tree.push("dog"); });
plant("his choice walks the wife to the kitchen (review R5b)", /^solve: 1\.7b is robot's event but moves wife: a character's event moves only its own body/,
  (S) => { const e = ev(S, "1.7b"); e.actor = "robot"; e.reason = "hasty: wills it"; e.args = { who: "wife" }; e.changes = ["wife place: in the hall -> in the kitchen"]; },
  (S) => { const e = ev(S, "1.7b"); e.args = { who: "wife" }; e.changes = ["wife place: in the hall -> in the kitchen"]; });

// problems
plant("a solve with no problem", /^problems: 1\.28 solves "the knot", which no earlier event raises/,
  (S) => { delete ev(S, "1.16").problem; }, (S) => { delete ev(S, "1.16").problem; ev(S, "1.20").problem = "the knot"; delete ev(S, "1.20").attempts; });
plant("a problem never solved", /^problems: 2\.21 raises "tangled in the netting", which is never solved/,
  (S) => { delete ev(S, "2.26").solves; }, (S) => { delete ev(S, "2.26").solves; ev(S, "2.27").solves = "tangled in the netting"; });
plant("a solved problem broken at its until", /^problems: 2\.31a breaks "the door is shut"/,
  (S) => { S.problems["the door is shut"].until = { after: "2.31a" }; }, (S) => { S.problems["the door is shut"].until = { after: "2.31" }; });
plant("an attempt at a problem not raised yet", /^problems: 1\.20 attempts "the door is shut", which no earlier event raises/,
  (S) => { ev(S, "1.20").attempts = "the door is shut"; }, (S) => { ev(S, "1.36").attempts = "the door is shut"; });

// holds
plant("overlapping holds", /^holds: 1\.21 \+0\.3 starts at [\d.]+, inside the hold at 1\.21/,
  (S) => { S.scenes[1].holds.push({ with: "1.21", plus: 0.3, for: 0.5, rate: 0.5 }); },
  (S) => { S.scenes[1].holds.push({ with: "1.21", plus: 0.4, for: 0.5, rate: 0.5 }); });
plant("a hold with a negative plus", /^holds: - the hold at 1\.4 .*has plus -0\.1: it must not be negative/,
  (S) => { S.scenes[1].holds.push({ with: "1.4", plus: -0.1, for: 0.5, rate: 0.5 }); },
  (S) => { S.scenes[1].holds.push({ with: "1.4", plus: 0.1, for: 0.5, rate: 0.5 }); });
const clockHolds = (secondAt) => [{ at: 1, for: 1, rate: 0.5, anchor: { with: "a" } }, { at: secondAt, for: 1, rate: 0.5, anchor: { with: "b" } }];
refuses("Clock.make refuses overlapping holds", /^the hold at b starts inside the hold at a$/,
  (g) => g.Clock.make(clockHolds(1.2)), (g) => g.Clock.make(clockHolds(1.6)));
plant("a hold with no rate", /^holds: - the hold at 1\.4 has no rate/,
  (S) => { S.scenes[1].holds.push({ with: "1.4", for: 0.5 }); }, (S) => { S.scenes[1].holds.push({ with: "1.4", for: 0.5, rate: 0 }); });

// doorways: no door swings with anything in its doorway, still or moving.
plant("the door shut on the carried tree's tip", /^doorways: 2\.31a swings the front door while the tree \(base [\d., ]+, tip 12\.60, 15\.80\) is in its doorway/,
  (S) => { ev(S, "2.30").path = ["doorstep", "hall"]; }, (S) => { ev(S, "2.31").length = 0.5; });
plant("the door swung with him standing in the doorway", /^doorways: 1\.37a swings the front door while robot is in its doorway at 12\.60, 15\.70/,
  (S, g) => spiked(S, g, [12.6, 15.7], { id: "1.36", points: ["spike"] }),
  (S, g) => spiked(S, g, [12.6, 15.6], { id: "1.36", points: ["spike"] }));

// Scenes 3 to 8: these load every scene (`all`).
const ALL = { all: true }, CUT_GAG = { all: true, cut: ["the blame gag"] };
plant("carry-over: a declared start the scenes before don't leave", /^carry-over: scene 3 starts tree "lying open", but the scenes before it leave it "carried bagged"/,
  (S) => { S.scenes[3].starts.tree = "lying open"; }, (S) => { S.scenes[3].starts.truck = "parked"; }, ALL);
plant("carry-over: a machine changed with no declared start", /^carry-over: scene 3 changes stand screws but doesn't declare its start/,
  (S) => { delete S.scenes[3].starts["stand screws"]; }, (S) => { S.scenes[3].starts["cat paw"] = "clean"; }, ALL);
const loosen = { id: "3.32", name: "the screws work loose", actor: "tree", with: "3.28", of: "3.27", changes: ["stand screws: uneven -> loose"], length: 0.2 };
plant("carry-over: an earlier scene changes a machine after this scene has", /^carry-over: 3\.32 changes stand screws at [\d.]+, after scene 3 has \(3\.10/,
  (S) => { S.machines.find((m) => m.name === "stand screws").moves.push("uneven -> loose"); S.scenes[2].events.push({ ...loosen }); },
  (S) => { S.machines.find((m) => m.name === "stand screws").moves.push("uneven -> loose"); S.scenes[3].events.push({ ...loosen }); }, ALL);
plant("whenCut naming no optional group", /^anchors: 3\.29 whenCut names "the dance", which no event declares optional/,
  (S) => { ev(S, "3.29").whenCut = { "the dance": { changes: ["dog attitude: alert -> watching"] } }; },
  (S) => { ev(S, "3.29").whenCut["the blame gag"].reason = "loyal: back to his rug"; }, ALL);
plant("the cut version's own changes (whenCut) are checked", /^moves: 3\.29 moves dog attitude from "blamed", but it is "alert"/,
  (S) => { delete ev(S, "3.29").whenCut; }, (S) => { ev(S, "3.29").whenCut["the blame gag"].reason = "loyal: back to his rug"; }, CUT_GAG);
const hop = (S, law, to) => ([
  { id: "3.32", name: "the cat hops down", actor: "cat", with: "3.30", reason: "mischievous: a stretch", changes: ["cat place: armchair -> floor"], law, path: [to] },
  { id: "3.33", name: "the cat hops back up", actor: "cat", after: "3.32", reason: "cunning: back on watch", changes: ["cat place: floor -> armchair"], law: "leap", path: ["armchair"] },
]);
plant("a gallop through the armchair; a leap clears it", /^walls: 3\.32 takes cat through armchair: seat/,
  (S) => S.scenes[3].events.push(...hop(S, "gallop", "off the chair")), (S) => S.scenes[3].events.push(...hop(S, "leap", "off the chair")), ALL);
plant("a leap never clears a wall", /^walls: 3\.32 takes cat through the living room's wall/,
  (S) => S.scenes[3].events.push(...hop(S, "leap", "kitchen side")), (S) => S.scenes[3].events.push(...hop(S, "leap", "chair front")), ALL);
plant("a walk that meets someone who isn't in its way", /^solve: 3\.12 : never comes within 0\.45 m of wife/,
  (S) => { ev(S, "3.12").args.meets = "wife"; }, (S) => { ev(S, "3.15").length = 1.7; }, ALL);

// A solved problem stays solved: no magnetic effect after he turns it off.
const after412 = (extra) => ({ id: "4.13", name: "the orange one stirs", actor: "orange", after: "4.12", length: 1.0, ...extra });
plant("a creep toward him after the magnetism is off", /^kinds: 4\.13 is because "magnetism: on", but magnetism is "off" at its start/,
  (S) => S.scenes[4].events.push(after412({ because: "magnetism: on", law: "swing" })),
  (S) => S.scenes[4].events.push(after412({ of: "4.12", law: "swing" })), ALL);
plant("an ornament stuck to him after the magnetism is off", /^moves: 4\.13 orange: hung low -> stuck to him needs "magnetism: on", but magnetism is off/,
  (S) => S.scenes[4].events.push(after412({ of: "4.12", changes: ["orange: hung low -> stuck to him"] })),
  (S) => S.scenes[4].events.push(after412({ of: "4.12" })), ALL);
plant("the chest plate glowing after the magnetism is off", /^moves: 4\.13 chest plate: dark -> glowing needs "magnetism: on"/,
  (S) => S.scenes[4].events.push(after412({ of: "4.12", changes: ["chest plate: dark -> glowing"] })),
  (S) => S.scenes[4].events.push(after412({ of: "4.12" })), ALL);

// The magnetism goes on where we see it (2.16a), by his own hand, and
// nothing magnetic happens before; after the fix it never goes on again.
plant("the shears clink up before he switches the magnetism on", /^moves: 2\.16b shears: on the lawn -> in his hands needs "magnetism: on", but magnetism is off/,
  (S) => { ev(S, "2.16a").changes = []; ev(S, "2.16c").changes.push("magnetism: off -> on"); },
  (S) => { ev(S, "2.16a").changes = []; ev(S, "2.16").changes.push("magnetism: off -> on"); });
plant("the magnetism switched by the dog", /^moves: 2\.9 magnetism moves only by robot's events/,
  (S) => { ev(S, "2.16a").changes = []; ev(S, "2.9").changes = ["magnetism: off -> on"]; },
  (S) => { ev(S, "2.16a").changes = []; ev(S, "2.10").changes.push("magnetism: off -> on"); });
const slideOn = (changes) => ({ id: "4.13", name: "he slides it on again", actor: "robot", after: "4.12", reason: "hasty: back on", changes, length: 0.4, layer: "head" });
plant("the magnetism switched on again after the fix", /^problems: 4\.13 breaks "his magnetism is on"/,
  (S) => S.scenes[4].events.push(slideOn(["magnetism: off -> on"])), (S) => S.scenes[4].events.push(slideOn([])), ALL);

// The cat's swipes go with kitchen noises; one spoken line; no smile before content.
plant("a swipe on no noise", /^cover: 6\.11 swipes with 6\.10, which is no sound/,
  (S) => setAnchor(ev(S, "6.11"), "with", "6.10"), (S) => { ev(S, "6.11").plus = 0.05; }, ALL);
plant("a swipe on a noise outside the kitchen", /^cover: 6\.16 swipes with 6\.15a#bang \("BANG"\), but oven door isn't in the kitchen/,
  (S) => { S.kitchenProps = ["fridge door"]; }, (S) => { S.kitchenProps = ["oven door"]; }, ALL);
plant("a second spoken line", /^words: 5\.8 says "Dear! The turkey!", but the card's one spoken line is 3\.19's/,
  (S) => { ev(S, "3.19").says = "Oh no!"; }, (S) => { ev(S, "3.19").sounds = { start: "!" }; }, ALL);
plant("a full smile anywhere but the ending", /^smiles: 3\.28 smiles while he is hasty, but the card's full smile is 8\.11's/,
  (S) => { ev(S, "3.28").does = "smiles"; }, (S) => { ev(S, "3.28").does = "tiptoes"; }, ALL);

// The camera checks (camera_checks.mjs): each planted error beside a near
// miss that passes every check, lane 1's and the camera's.
const shotOf = (S, id) => {
  for (const n of Object.keys(S.scenes)) { const s = (S.scenes[n].shots || []).find((x) => x.id === id); if (s) return s; }
  throw new Error(`no shot ${id}`);
};
const cam = (name, pattern, refuse, accept, onlyItsCheck = false) => plant(name, pattern, refuse, accept, { camera: true, onlyItsCheck });

// The director's rules (lettering, startle, faces; and in art_checks.mjs
// gaze, framing, blocking, gait), each planted beside a near miss.
plant("lettering: an entry with no why", /^lettering: 1\.29 letters "SPROING!" with no why/,
  (S) => { S.lettering.find((l) => l.id === "1.29").why = ""; }, (S) => { S.lettering.find((l) => l.id === "1.29").why = "a plant's near miss"; });
plant("lettering: a second cry", /^lettering: 6\.4 letters "OW!" as a cry, but the card's one cry is 6\.4's/,
  (S) => S.lettering.push({ id: "6.4", at: "#pull4", text: "OW!", kind: "cry", why: "a plant" }),
  (S) => S.lettering.push({ id: "6.4", at: "#pull4", text: "OW!", kind: "noise", why: "a plant" }), ALL);
plant("lettering: a key the event doesn't have", /^lettering: 2\.8 letters "SPROING!" at "#bang", which isn't a key/,
  (S) => { S.lettering.find((l) => l.id === "2.8").at = "#bang"; }, (S) => { S.lettering.find((l) => l.id === "2.8").at = "#impact"; });
plant("startle: a bolt with no startle first", /^startle: 2\.22 takes dog attitude to "bolting" from "watching"/,
  (S) => { del(S, "2.21s"); Object.assign(ev(S, "2.22"), { with: "2.20", plus: 0.15 }); delete ev(S, "2.22").after; ev(S, "2.22").changes[1] = { change: "dog attitude: watching -> bolting -> frightened", at: "start" }; },
  (S) => { ev(S, "2.21s").length = 0.7; });
plant("startle: a bolt too soon after the startle", /^startle: 2\.22 flees 0\.30 s after the startle \(2\.21s\)/,
  (S) => { delete ev(S, "2.22").after; Object.assign(ev(S, "2.22"), { with: "2.21s", plus: 0.3 }); },
  (S) => { delete ev(S, "2.22").after; Object.assign(ev(S, "2.22"), { with: "2.21s", plus: 0.6 }); });
plant("startle: a startle off its cause", /^startle: 2\.21s startles dog, but not on its cause/,
  (S) => { ev(S, "2.21s").plus = 0.4; }, (S) => { ev(S, "2.21s").plus = 0.2; });

// The art checks, over the drawn poses: each case loads every script
// (the drawing ones too), edits, and looks for the planted message; the
// near miss must not draw it (other checks are judged elsewhere).
function drawn(edit) {
  const g = load({ page: true });
  edit(g.Story, g);
  const errors = [];
  checkArt(g, {}, (c, id, msg) => errors.push(`${c}: ${id} ${msg}`));
  return errors;
}
function artPlant(name, pattern, refuse, accept) {
  const bad = drawn(refuse).filter((m) => pattern.test(m)), wrong = drawn(accept).filter((m) => pattern.test(m));
  if (bad.length && !wrong.length) { passed++; console.log(`ok   ${name}: ${bad[0]}`); }
  else { failed++; console.log(`FAIL ${name}: refused ${bad.length ? "found" : "NOT found"}; near miss ${wrong.length ? "WRONGLY refused: " + wrong[0] : "accepted"}`); }
}
artPlant("lettering: a gesture's grunt not on the list", /^lettering: 2\.27 letters "hmm\.\.\." from its gesture/,
  (S, g) => { g.Gestures.TABLE["2.27"].letters = [{ at: 0.4, text: "hmm...", kind: "grunt" }]; },
  (S, g) => { S.lettering.push({ id: "2.27", at: 0.4, text: "hmm...", kind: "noise", why: "a plant's near miss" }); });
artPlant("lettering: a \"!\" over him", /^lettering: 1\.34 puts "!" over him from its gesture/,
  (S, g) => { g.Gestures.TABLE["1.34"].bang = "!"; }, (S, g) => { g.Gestures.TABLE["1.34"].up = true; });
artPlant("faces: a mild smile at an unlisted moment", /^faces: 1\.18 smiles at movie/,
  (S, g) => { g.Gestures.TABLE["1.18"].smile = "mild"; }, (S, g) => { g.Gestures.TABLE["1.18"].smile = "mild"; S.faces.mild["1.18"] = "a plant's near miss"; });
artPlant("faces: a frown away from a setback", /^faces: 1\.12 frowns at movie/,
  (S, g) => { g.Gestures.TABLE["1.12"] = { g: "fume" }; }, (S, g) => { g.Gestures.TABLE["1.12"] = { g: "fume" }; S.faces.cross["1.12"] = "a plant's near miss"; });
// The dog's head turned away by a pose bug for 1.5 story seconds (refused) or 0.6 (a glance's length).
const turnedAway = (from, len) => (S, g) => { const dog = g.Poses.dog; g.Poses.dog = (solved, s, m) => { const o = dog(solved, s, m); if (s >= from && s < from + len) o.a = { ...o.a, dir: [-o.a.dir[0], -o.a.dir[1]] }; return o; }; };
artPlant("gaze: the dog looks away for 1.5 s", /^gaze: 2\.\d+ has the dog looking away from it/, turnedAway(58.5, 1.5), turnedAway(58.5, 0.6));
artPlant("gait: a trot whose paws slide", /^gait: 1\.5 slides dog's planted feet/,
  (S, g) => { g.Poses.PET_GAITS["dog trot"].half = 0.45; }, (S, g) => { g.Poses.PET_GAITS["dog trot"].half = 0.185; });
// He stops dead in the arch: a fixed aim a metre and a half off him (refused), or on him (passes); the follow does it for itself.
const aimed = (dz) => (S) => { const s = shotOf(S, "7b3"); delete s.follow; s.aim = [14.3, 0.8, 18.6 + dz]; };
artPlant("framing: he stops dead at the frame's edge", /^framing: 7b3 has its subject, robot/, aimed(2.2), aimed(0));
artPlant("framing: her walk to the tree cut at the frame's edge", /^framing: 8f wife cuts wife \(8\.15\)/,
  (S) => { const s = shotOf(S, "8f"); delete s.follow; Object.assign(s, { aim: [17.29, 1.0, 23.99], fov: 43.2, move: { with: "8.15", to: { with: "8.15@at the tree" }, aim: [18.71, 1.3, 23.67], fov: 28.8 } }); },
  (S) => { shotOf(S, "8f").fov = 46; });
artPlant("size: the lecture pulled back past 20%", /^size: 7d has its subject, robot \(\S+\), \d+% of the frame's height .* \(at least 20%\)/,
  (S) => { shotOf(S, "7d").fov = 110; }, (S) => { shotOf(S, "7d").fov = 80; });
artPlant("size: an establishing wide held to 15%", /^size: 7d has its subject, robot \(\S+\), \d+% .*, an establishing wide\)/,
  (S) => { S.crew.wides = { "7d": "a plant" }; shotOf(S, "7d").fov = 125; }, (S) => { S.crew.wides = { "7d": "a plant" }; shotOf(S, "7d").fov = 98; });
// The director's group framing: the lecture's two fill 40% to 75% of the frame.
artPlant("size: a group lost in a wide frame", /^size: 7d has its group \(robot, dog\) filling \d+%/,
  (S) => { shotOf(S, "7d").fov = 140; }, (S) => { shotOf(S, "7d").fov = 55; });
artPlant("size: a group spread past three quarters of the frame", /^size: 7d has its group \(robot, dog\) spanning \d+%/,
  (S) => { shotOf(S, "7d").fov = 24; }, (S) => { shotOf(S, "7d").fov = 34; });
// In a group shot the acting one may sit off the middle third, but not past the middle 60%.
artPlant("framing: the lecturer pushed out of the group's middle", /^framing: 7d has its subject, robot \(7\.8\), centred at \d+% across .* outside the middle 60% \(a group shot\)/,
  (S) => { const s = shotOf(S, "7d"); s.follow = { who: ["dog"] }; s.fov = 34; }, (S) => { const s = shotOf(S, "7d"); s.follow = { who: ["robot", "dog"] }; s.fov = 34; });
artPlant("size: more than three establishing wides", /^size: - lists 4 establishing wides/,
  (S) => { S.crew.wides = { "1a": "a plant", "1c": "a plant", "3a": "a plant", "8a": "a plant" }; },
  (S) => { S.crew.wides = { "1a": "a plant", "1c": "a plant", "3a": "a plant" }; });
artPlant("blocking: a walk to a place nothing uses", /^blocking: 7\.5 walks him to/,
  (S, g) => { g.Gestures.TABLE["7.5a"] = { g: "stop" }; delete g.Gestures.TABLE["7.6"].look; delete g.Gestures.TABLE["7.6"].on; },
  (S, g) => { g.Gestures.TABLE["7.5a"] = { g: "stop", look: "cat" }; delete g.Gestures.TABLE["7.6"].look; delete g.Gestures.TABLE["7.6"].on; });

// A fixed aim (no follow) swung north of the robot, so he sits at the frame's left edge, or short of it.
const SWING_OUT = 1.2, SWING_IN = 0.8;
const swung = (dz) => (S) => { const s = shotOf(S, "2a"); delete s.follow; s.aim = [12.4, 0.8, 14.6 + dz]; };
cam("shows: the robot at the frame's edge", /^shows: 2a claims robot, which is [1-5]\d% inside the frame/, swung(SWING_OUT), swung(SWING_IN), true);
cam("shows: a thing the stage doesn't know", /^shows: 1b shows "snowman"/,
  (S) => shotOf(S, "1b").shows.push("snowman"), (S) => shotOf(S, "1b").shows.push("truck"));
// 1b2 from north of the two of them: the cut back to 1b3 swaps them.
cam("line: 1b2 shot from the far side", /^line: 1b3 swaps dog and robot left and right across the cut from 1b2/,
  (S) => { Object.assign(shotOf(S, "1b2"), { camera: [8.4, 2.4, 15.8], fov: 75 }); },
  (S) => { Object.assign(shotOf(S, "1b2"), { camera: [8.4, 2.4, 15.8], fov: 75 }); shotOf(S, "1b3").crosses = "the plant's near miss"; }, true);
// The cameras are free, so a move is limited only by sanity: 1a's camera
// carried east over 1.1 (2.46 story s), 8 m (refused) or 3 m (passes).
const carried = (dx, more = {}) => (S) => { const s = shotOf(S, "1a"); s.move = { with: "1.1", to: { after: "1.1" }, camera: [s.camera[0] + dx, s.camera[1], s.camera[2]], ...more }; };
cam("camera moves: a camera that jumps or lurches within a shot", /^camera moves: 1a (moves its camera at|changes its camera's speed by) [\d.]+ m\/s/, carried(8), carried(3), true);
cam("camera moves: a zoom too fast to read", /^camera moves: 1a zooms 2\d degrees a second/, carried(0, { fov: 30 + 40 }), carried(0, { fov: 30 + 25 }), true);
cam("holds: a skip that lands on no cut", /^holds: 1\.26 \+0\.5 skips the story at movie [\d.]+, where no shot starts/,
  (S) => { shotOf(S, "1d").plus = 0.3; }, (S) => { shotOf(S, "1d").plus = 0; }, true);
// Readable across cuts: cut away from the door as it opens (refused), or
// to another angle on it (passes: the seconds add up across the cut).
cam("two seconds: the door cut away from as it opens", /^two seconds: 1\.37a has front door on screen [\d.]+ movie s in all/,
  (S) => { S.scenes[1].shots.push({ id: "1g", title: "the lawn", after: "1.37a", camera: [6.0, 5.6, -15.8], aim: [6.6, 0.4, 11.3], fov: 20, technique: "wide", why: "a plant", shows: ["truck"] }); },
  (S) => { S.scenes[1].shots.push({ id: "1g", title: "the door", after: "1.37a", camera: [12.6, 1.6, 9.0], aim: [12.6, 1.0, 16.0], fov: 30, technique: "wide", why: "a plant", shows: ["front door"] }); }, true);
cam("off screen: the dog's fright at the end of his bolt, unseen", /^off screen: 2\.22 changes dog attitude \(bolting -> frightened\)/,
  (S) => { ev(S, "2.22").changes[1] = "dog attitude: startled -> bolting -> frightened"; },
  (S) => { ev(S, "2.22").changes[1] = { change: "dog attitude: startled -> bolting -> frightened", at: "@doorstep" }; });
cam("off screen: her walk to the kitchen, unmarked", /^off screen: 1\.7b changes wife place/,
  (S) => { delete ev(S, "1.7b").offscreen; }, (S) => { delete ev(S, "1.7b").offscreen; ev(S, "1.7b").heard = "her steps, behind the shut door"; });
cam("overlap: the dog watches from too close", /^overlap: dog\/robot are 0\.\d+ m apart|^overlap: dog stands inside the tree's footprint/,
  (S, g) => { g.FloorPlan.marks.watch = [7.0, 12.0]; }, (S, g) => { g.FloorPlan.marks.watch = [10.0, 12.6]; });
cam("adapter: a front-door swing world.js can't draw", /^adapter: .*1\.3a swings for 0\.50 s/,
  (S) => { ev(S, "1.3a").length = 0.5; }, (S) => { ev(S, "1.3a").length = 0.45; ev(S, "1.3").length = 0.25; });

// The house's walls and glass (Stage.hidden), and the split's panes.
const ALL_CAM = { all: true, camera: true };
// A long lens on the cat on the front window's sill, from the lawn, as the door shuts.
const sillShot = { id: "2i", title: "the sill", after: "2.31a", camera: [15.83, 1.35, 7.35], aim: [14.7, 1.2, 16.0], fov: 24, technique: "insert", why: "a plant", shows: ["cat"] };
cam("shows: a wall hides the cat; the front window's glass doesn't", /^shows: 2i claims cat, which is hidden behind a building/,
  (S, g) => { S.scenes[2].shots.push({ ...sillShot }); Object.assign(g.World.INSIDE.windows[0], { a: 15.5, b: 16.9 }); },
  (S, g) => { S.scenes[2].shots.push({ ...sillShot }); Object.assign(g.World.INSIDE.windows[0], { a: 14.1, b: 15.5 }); }, true);
const paneOf = (S, id, name) => shotOf(S, id).panes.find((p) => p.name === name);
plant("shows: a pane's claim is held to its own pane", /^shows: 5c\/kitchen claims ornament box, which (is hidden|is behind|is \d+% inside)/,
  (S) => paneOf(S, "5c", "kitchen").shows.push("ornament box"), (S) => paneOf(S, "5c", "living room").shows.push("ornament box"), { ...ALL_CAM, onlyItsCheck: true });
plant("two seconds: a pane easing open shows only part of its picture", /^two seconds: 5\.2 has wife on screen/,
  (S) => { shotOf(S, "5a").opens = 3.0; }, (S) => { shotOf(S, "5a").opens = 0.8; }, { ...ALL_CAM, onlyItsCheck: true });
plant("shots: a split whose panes don't tile the frame", /^shots: - shot 5a has panes that don't tile the frame left to right \(one starts at 0\.55, not 0\.5\)/,
  (S) => { paneOf(S, "5a", "living room").at = [0.55, 1]; },
  (S) => { paneOf(S, "5a", "living room").at = [0.55, 1]; paneOf(S, "5a", "kitchen").at = [0, 0.55]; }, { ...ALL_CAM, onlyItsCheck: true });
plant("shots: a split whose panes share a name", /^shots: - shot 5a names two panes alike/,
  (S) => { paneOf(S, "5a", "living room").name = "kitchen"; },
  (S) => { paneOf(S, "5a", "living room").name = "the tree"; }, { ...ALL_CAM, onlyItsCheck: true });
// The track: a dolly on his route, from a point, behind or ahead of him (one of them).
plant("shots: a track neither behind nor ahead", /^shots: - shot 7a tracks no one, or not from one distance/,
  (S) => { paneOf(S, "7a", "hall").track.ahead = 1.0; },
  (S) => { delete paneOf(S, "7a", "hall").track.behind; paneOf(S, "7a", "hall").track.ahead = 2.0; }, { ...ALL_CAM, onlyItsCheck: true });

// covered: Stage.coverage on a stage made for the case (a camera looking
// north at the robot, 6 m off, and a box or a wall slab beside his line),
// then the check over the story with a shot that hides its actor.
{
  const g = load({ scripts: SCENES_1_2 });
  const solved = g.Movie.make(g.Story, {}).solved;   // the movie sets up world.js's card (the door) too
  // The stage: the first half second he stands on the lawn with nothing
  // else within 3 m either side of the camera's line to him (6 m south of
  // him) and no building between (in the cab, the truck's bed hides half of him).
  const clear = (story) => {
    if (g.Events.stateAt(solved, "robot place", story) !== "outdoors" || g.Events.stateAt(solved, "robot body", story) !== "standing") return false;
    const m = g.Stage.centreOf(g.Stage.bounds(solved, "robot", story));
    if (g.Stage.hidden([m[0], m[1], m[2] - 6], m, story)) return false;
    const near = (b) => b.x1 > m[0] - 3 && b.x0 < m[0] + 3 && b.z1 > m[2] - 7 && b.z0 < m[2] + 1;
    return g.Stage.THINGS.every((n) => n === "robot" || !near(g.Stage.bounds(solved, n, story) || { x0: 1e9, x1: 1e9, z0: 1e9, z1: 1e9 }))
      && g.Stage.treeBoxes(solved, story).every((b) => !near(b)) && !near(g.Stage.bounds(solved, "truck", story));
  };
  let story = 0;
  while (!clear(story)) { story += 0.5; if (story > solved.end) throw new Error("covered tests: no story second with him alone on the lawn"); }
  const robot = g.Stage.bounds(solved, "robot", story), mid = g.Stage.centreOf(robot);
  const view = (pos, at, fov) => g.Camera.make({ pos, at, fov }, 960, 540);
  const looking = (dx) => view([mid[0] + dx, mid[1], mid[2] - 6], [mid[0] + dx, mid[1], mid[2]], 30);
  const measure = (cam, extra) => {
    const saved = g.World.INSIDE.furniture;
    g.World.INSIDE.furniture = [...saved, ...extra];
    try { return g.Stage.coverage(cam, solved, "robot", story); } finally { g.World.INSIDE.furniture = saved; }
  };
  // A slab 1 m nearer than him, from west of him to the camera's line through `share` of his front's width.
  const C0 = looking(0).C, onLine = (x, z) => C0[0] + ((x - C0[0]) * (z - C0[2])) / (robot.z0 - C0[2]);
  const slab = (share, name = "a crate") => ({ name, parts: [{ x0: robot.x0 - 2, x1: onLine(robot.x0 + (robot.x1 - robot.x0) * share, robot.z0 - 1.0), y0: 0, y1: 3, z0: robot.z0 - 1.2, z1: robot.z0 - 1.0 }] });
  const pass = (name, ok, said) => { if (ok) passed++; else { failed++; console.log(`FAIL ${name}: ${said}`); } };
  const covered = (c) => `${(c.covered * 100).toFixed(0)}% covered, ${(c.out * 100).toFixed(0)}% out`;
  // The rays run through the middles of 9 columns of him: a slab over 60% of him hides 5 of them, over 35%, 3.
  let c = measure(looking(0), [slab(0.6)]);
  pass("covered: a slab over half of him", c.covered > 0.4 && c.by === "a crate", covered(c));
  c = measure(looking(0), [slab(0.35)]);
  pass("covered: a near miss, a slab over 35% or less of him", c.covered >= 0.3 && c.covered <= 0.4, covered(c));
  c = measure(looking(0), [{ ...slab(0.6, "fireplace") }]);
  pass("covered: a wall slab (the chimney breast's kind) names itself", c.covered > 0.4 && c.by === "fireplace", covered(c));
  // Cropped: aimed so the frame's edge cuts him; the near miss, aimed nearer him.
  // His front (what the frame's edge cuts) is nearer than his middle by half his depth.
  const across = (share) => { const half = (6 - (robot.z1 - robot.z0) / 2) * Math.tan((30 * Math.PI) / 360); return looking(half + (robot.x1 - robot.x0) * (0.5 - share)); };
  c = measure(across(0.5), []);
  pass("cropped: half of him past the frame's edge", c.out > 0.4 && c.out < 0.6 && c.covered === 0, covered(c));
  c = measure(across(0.65), []);
  pass("cropped: a near miss, 35% past the edge", c.out >= 0.3 && c.out <= 0.4 && c.covered === 0, covered(c));
  c = measure(looking(0), []);
  pass("covered: nothing nearer, nothing out", c.covered === 0 && c.out === 0, covered(c));
  // The boundaries. A slab nearer than him whose edge is on the camera's
  // line through his middle hides half of him (the middle column of rays
  // grazes it and isn't hidden: 4 of 9).
  const cut = (x1, name = "a crate") => ({ name, parts: [{ x0: robot.x0 - 2, x1, y0: 0, y1: 3, z0: robot.z0 - 1.2, z1: robot.z0 - 1.0 }] });
  c = measure(looking(0), [cut(mid[0])]);
  pass("covered: half of him behind a nearer box", Math.abs(c.covered - 4 / 9) < 1e-9 && c.out === 0 && c.by === "a crate", covered(c));
  // Its edge on the line from the camera to his west edge: it touches him on screen and hides none of him.
  const C = looking(0).C, edgeAt = (z) => C[0] + ((robot.x0 - C[0]) * (z - C[2])) / (robot.z0 - C[2]);
  c = measure(looking(0), [cut(edgeAt(robot.z0 - 1.0))]);
  pass("covered: a box whose edge meets his on screen hides none of him", c.covered === 0 && c.out === 0, covered(c));
  // A board seen exactly edge on, along the camera's line to his middle: no thickness on screen.
  c = measure(looking(0), [{ name: "a board", parts: [{ x0: mid[0], x1: mid[0], y0: 0, y1: 3, z0: robot.z0 - 3, z1: robot.z0 - 1 }] }]);
  pass("covered: a board seen edge on hides none of him", c.covered === 0, covered(c));
  // Behind him, a box hides nothing; around his middle, it is part of him.
  c = measure(looking(0), [{ name: "a wall behind", parts: [{ x0: robot.x0 - 2, x1: robot.x1 + 2, y0: 0, y1: 3, z0: robot.z1 + 0.5, z1: robot.z1 + 0.7 }] }]);
  pass("covered: a box behind him hides none of him", c.covered === 0, covered(c));
  // The tree's tiers (the drawn frusta): a segment through the middle enters at the near rim's side, one past the rim misses.
  const fr = { a: [0, 0, 0], b: [0, 1, 0], ra: 0.5, rb: 0.25 };
  const thru = g.Stage.segmentThroughFrustum([-2, 0.5, 0], [2, 0.5, 0], fr), past = g.Stage.segmentThroughFrustum([-2, 0.9, 0.4], [2, 0.9, 0.4], fr);
  pass("covered: a ray through a tree tier enters at its side", thru && Math.abs(thru.t0 - (2 - 0.375) / 4) < 1e-9, JSON.stringify(thru));
  pass("covered: a ray past a tree tier's rim misses it", past === null, JSON.stringify(past));
  const up = g.Stage.segmentThroughFrustum([0.1, -1, 0], [0.1, 3, 0], fr);
  pass("covered: a ray up a tree tier's axis enters at its base", up && Math.abs(up.t0 - 0.25) < 1e-9 && Math.abs(up.t1 - 0.5) < 1e-9, JSON.stringify(up));
}
// The check over the story: 1b shot past the truck's cab at him on the
// lawn, at head height (the cab hides him) and from up a ladder (he shows over it).
const behindCab = (y) => (S) => { Object.assign(shotOf(S, "1b"), { camera: [1.0, y, 15.2], aim: [6.57, 0.8, 11.31], fov: 50, crosses: "a plant" }); delete shotOf(S, "1b").follow; };
cam("covered: 1b's robot behind the truck's cab", /^covered: (1\.\S+ has robot|1b claims robot,) \d+% covered \(most by truck\)/, behindCab(1.4), behindCab(5.0), true);

console.log(`check tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
