// Each law's own test (engine-design.md section 2, the laws table), and the
// same u giving the same answer twice. Run: node v2/tools/laws.test.mjs
import { load, SCRIPTS } from "./load.mjs";

// The laws need only the world (for the floor plan) and themselves.
const { Laws, Mood } = load({ scripts: SCRIPTS.filter((s) => /(motion|world|floorplan|laws|mood)\.js$/.test(s)) });
// Float arithmetic: two numbers this close are the same number.
const EPS = 1e-9;
let passed = 0, failed = 0;
function test(name, f) {
  try { f(); passed++; console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const near = (a, b) => Math.abs(a - b) <= EPS;
const nearPt = (p, q) => near(p[0], q[0]) && near(p[1], q[1]);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const us = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

// The largest move of `f(u)` between neighbouring samples, n steps.
function biggestStep(f, n) {
  let worst = 0;
  for (let i = 1; i <= n; i++) worst = Math.max(worst, f((i - 1) / n, i / n));
  return worst;
}

const STRAIGHT_2M = [[0, 0], [0, 2]];
const BENT = [[10, 10], [12, 10], [12, 13], [15, 14]];

for (const gait of ["walk", "trot", "run", "gallop"]) {
  test(`${gait}: ends at the path's ends`, () => {
    const law = Laws[gait]({ path: BENT }, 1);
    assert(nearPt(law.at(0).pos, BENT[0]), `starts at ${law.at(0).pos}`);
    assert(nearPt(law.at(1).pos, BENT[3]), `ends at ${law.at(1).pos}`);
  });
  test(`${gait}: length is the path's length over speed x tempo`, () => {
    const law = Laws[gait]({ path: STRAIGHT_2M }, 1.3);
    assert(near(law.length, 2 / (Laws.GAITS[gait].speed * 1.3)), `length ${law.length}`);
  });
  test(`${gait}: no jump over 2 cm per 0.01 of u on a 2 m path`, () => {
    const law = Laws[gait]({ path: STRAIGHT_2M }, 1);
    const step = biggestStep((a, b) => dist(law.at(a).pos, law.at(b).pos), 100);
    assert(step <= 0.02 + EPS, `a step of ${step} m`);
  });
  test(`${gait}: on a longer bent path, no step longer than its share of the length`, () => {
    const law = Laws[gait]({ path: BENT }, 1);
    const step = biggestStep((a, b) => dist(law.at(a).pos, law.at(b).pos), 1000);
    assert(step <= law.path.length / 1000 + EPS, `a step of ${step} m`);
  });
}

test("walk: publishes @ for named points and for openings it crosses", () => {
  const law = Laws.walk({ path: [[12.6, 15.3], [12.6, 16.8], [13.6, 17.8]], names: ["doorstep", "hall", "arch"] }, 1);
  const keys = Object.keys(law.marks).sort().join(", ");
  assert(keys === "@arch, @front door, @hall, @the arch", keys);
  assert(near(law.marks["@front door"], 0.7 / 1.1), `@front door at ${law.marks["@front door"]}`);
  assert(near(law.marks["@arch"], law.marks["@the arch"]), "the arch mark sits on the arch's line");
});

for (const gait of ["drag", "carry"]) {
  for (const holds of ["base", "tip", "middle"]) for (const tree of ["ahead", "behind"]) {
    test(`${gait}, holding the ${holds}, tree ${tree}: as walk, and the tree keeps its length`, () => {
      const law = Laws[gait]({ path: BENT, holds, tree }, 1);
      assert(nearPt(law.at(0).pos, BENT[0]) && nearPt(law.at(1).pos, BENT[3]), "ends");
      for (const u of us(200)) {
        const a = law.at(u), L = dist(a.base, a.tip);
        assert(near(L, Laws.TREE_LENGTH), `at u ${u} the tree is ${L} m`);
      }
      const step = biggestStep((a, b) => dist(law.at(a).pos, law.at(b).pos), 1000);
      assert(step <= law.path.length / 1000 + EPS, `a step of ${step} m`);
    });
  }
}
test("carry: the base goes first", () => {
  const a = Laws.carry({ path: STRAIGHT_2M, holds: "middle", tree: "ahead" }, 1).at(0.5);
  assert(a.base[1] > a.tip[1], `base ${a.base}, tip ${a.tip}`);
});

test("swing: ends, continuous, #bang at its end", () => {
  const law = Laws.swing({ from: 0, to: 1, length: 0.45 }, 1);
  assert(near(law.at(0).angle, 0) && near(law.at(1).angle, 1), "ends");
  const step = biggestStep((a, b) => Math.abs(law.at(a).angle - law.at(b).angle), 100);
  assert(step <= 1.5 / 100 + EPS, `a step of ${step}`);
  assert(law.marks["#bang"] === law.length && law.length === 0.45, `#bang at ${law.marks["#bang"]}`);
});

test("spring: at(0) is 0, settled within 2% of 1 by u 1", () => {
  const law = Laws.spring({}, 1);
  assert(law.at(0).value === 0, `at(0) ${law.at(0).value}`);
  assert(Math.abs(law.at(1).value - 1) <= 0.02, `at(1) ${law.at(1).value}`);
  assert(law.length === 0.9, `length ${law.length}`);
});
test("spring: overshoots (a spring, not an ease)", () => {
  const law = Laws.spring({}, 1);
  assert(us(100).some((u) => law.at(u).value > 1.02), "never past 1.02");
});

test("fall: ends, and the body never below the ground: never tips past flat, never sinks", () => {
  const law = Laws.fall({ back: 1.5, dir: [0, -1], from: [12.6, 14.0] }, 1);
  assert(nearPt(law.at(0).pos, [12.6, 14.0]) && nearPt(law.at(1).pos, [12.6, 12.5]), "ends");
  assert(law.at(0).angle === 0 && near(law.at(1).angle, Math.PI / 2), "upright to flat");
  // The body's lowest point is lift + min(0, height x cos(angle)): above
  // the ground exactly when the angle stays within [0, pi/2] and the lift
  // is never negative.
  for (const u of us(1000)) {
    const a = law.at(u);
    assert(a.angle >= 0 && a.angle <= Math.PI / 2 + EPS, `at u ${u} the angle is ${a.angle}`);
    assert(a.lift >= 0, `at u ${u} the lift is ${a.lift}`);
  }
  assert(us(1000).some((u) => law.at(u).lift > 0), "no bounce");
  assert(nearPt(law.end, [12.6, 12.5]), `end ${law.end}`);
});

test("tug: #pull1..n in order, slack between pulls, the pose continuous", () => {
  const law = Laws.tug({ n: 4 }, 0.75);
  const pulls = [1, 2, 3, 4].map((k) => law.marks[`#pull${k}`]);
  for (let k = 1; k < 4; k++) assert(pulls[k] > pulls[k - 1], `pull ${k + 1} not after pull ${k}`);
  assert(pulls[3] < law.length && near(law.length, 4 * 0.55 / 0.75), `length ${law.length}`);
  for (let k = 0; k <= 4; k++) assert(near(law.at(k / 4).strain, 0), `no slack after pull ${k}`);
  assert(us(400).every((u) => !("pos" in law.at(u))), "a tug moves its thing");
  const step = biggestStep((a, b) => Math.abs(law.at(a).strain - law.at(b).strain), 1000);
  assert(step <= (Math.PI * 4) / 1000 + EPS, `a strain step of ${step}`);
});
test("tug: each #pull is a peak of the strain", () => {
  const law = Laws.tug({ n: 3 }, 1);
  for (let k = 1; k <= 3; k++) assert(near(law.at(law.marks[`#pull${k}`] / law.length).strain, 1), `pull ${k}`);
});

test("snap: continuous through the creep, a jump only in the last 0.1", () => {
  const law = Laws.snap({ creep: 1.5 }, 1), n = 1600;
  assert(near(law.length, 1.6), `length ${law.length}`);
  assert(law.at(0).value === 0 && near(law.at(1).value, 1), "ends");
  let creepStep = 0, jumpFirst = null;
  for (let i = 1; i <= n; i++) {
    const a = (i - 1) / n, b = i / n, d = law.at(b).value - law.at(a).value;
    if (b * law.length <= 1.5) creepStep = Math.max(creepStep, d);
    else if (jumpFirst === null) jumpFirst = a * law.length;
  }
  assert(creepStep <= 0.15 * 2 / n * (law.length / 1.5) + EPS, `a creep step of ${creepStep}`);
  assert(jumpFirst >= 1.5 - EPS, `the jump starts at ${jumpFirst}`);
  const jumpStep = law.at(1).value - law.at((1.5 + 0.05) / 1.6).value;
  assert(jumpStep > 0.3, "the jump isn't a jump");
});

test("seq: lengths add and marks shift", () => {
  const s = Laws.seq([Laws.written({ length: 1 }, 1), Laws.tug({ n: 2 }, 1)]);
  assert(near(s.length, 2.1), `length ${s.length}`);
  assert(near(s.marks["#pull1"], 1 + 0.275), `#pull1 ${s.marks["#pull1"]}`);
  assert(s.at(0.25).part === 0 && s.at(0.9).part === 1, "parts");
});
test("seq: a mark published twice fails", () => {
  let threw = false;
  try { Laws.seq([Laws.tug({ n: 1 }, 1), Laws.tug({ n: 1 }, 1)]); } catch { threw = true; }
  assert(threw, "two #pull1 accepted");
});
test("truncate: cut short, the marks it reaches, its end where it stopped", () => {
  const law = Laws.walk({ path: [[0, 0], [0, 4]], names: [null, "far"] }, 1), cut = Laws.truncate(law, 1.1);
  assert(nearPt(cut.end, [0, 1.21]), `end ${cut.end}`);
  assert(!("@far" in cut.marks), "a mark past the cut");
  let threw = false;
  try { Laws.truncate(law, law.length + 0.01); } catch { threw = true; }
  assert(threw, "cut past its own end accepted");
});

test("truncate a seq: its parts' marks and crossings it reaches, its end where it stopped", () => {
  const s = Laws.seq([Laws.written({ length: 1 }, 1), Laws.walk({ path: [[12.6, 15.0], [12.6, 17.0]], names: [null, "in"] }, 1)], [12.6, 15.0]);
  const cut = Laws.truncate(s, 1 + 1.5 / 1.1);
  assert(cut.crossings.length === 1 && cut.crossings[0].name === "front door", JSON.stringify(cut.crossings));
  assert(!("@in" in cut.marks) && "@front door" in cut.marks, Object.keys(cut.marks).join(", "));
  assert(nearPt(cut.end, [12.6, 16.5]), `end ${cut.end}`);
  const before = Laws.truncate(s, 1 + 0.5 / 1.1);
  assert(before.crossings.length === 0 && !("@front door" in before.marks), `cut before the door: ${JSON.stringify(before.crossings)}`);
});
test("truncate: a cut a hair past the end is the end; a real overrun fails", () => {
  const law = Laws.walk({ path: [[0, 0], [0, 1.1]] }, 1);
  assert(Laws.truncate(law, law.length + 1e-12).length === law.length, "not clamped");
  let threw = false;
  try { Laws.truncate(law, law.length + 1e-6); } catch { threw = true; }
  assert(threw, "an overrun of 1e-6 s accepted");
});
test("track: a path law's track is its path; a fall's is its slide, with its crossings timed exactly", () => {
  const w = Laws.walk({ path: BENT }, 1);
  assert(w.track.points === BENT && near(w.distanceAt(0.5), w.track.length / 2), "walk track");
  const f = Laws.fall({ back: 1.0, dir: [0, 1], from: [12.6, 15.5] }, 1), c = f.crossings[0];
  assert(f.crossings.length === 1 && c.name === "front door" && c.machine === "front door", JSON.stringify(f.crossings));
  assert(near(f.at(c.time / f.length).pos[1], 16), `the fall is at z ${f.at(c.time / f.length).pos[1]} at its crossing`);
  assert(near(f.marks["@front door"], c.time) && nearPt(f.track.points[1], [12.6, 16.5]), "fall marks and track");
});
test("track: a seq's track is its moving parts' end to end; a cut one stops where it stops", () => {
  const s = Laws.seq([Laws.walk({ path: [[0, 0], [0, 2]] }, 1), Laws.written({ length: 1 }, 1), Laws.walk({ path: [[0, 2], [3, 2]] }, 1)], [0, 0]);
  assert(JSON.stringify(s.track.points) === "[[0,0],[0,2],[3,2]]", JSON.stringify(s.track.points));
  for (const u of us(50)) { const d = s.distanceAt(u), p = s.at(u).pos, q = s.track.points; const on = d <= 2 ? [0, d] : [d - 2, 2]; assert(nearPt(p, on), `at u ${u}: ${p} vs ${on}`); }
  const cut = Laws.truncate(s, s.length * 0.9);
  assert(nearPt(cut.track.points[cut.track.points.length - 1], cut.at(1).pos) && cut.track.points.length === 3, JSON.stringify(cut.track.points));
  const early = Laws.truncate(s, 0.5);
  assert(early.track.points.length === 2 && nearPt(early.track.points[1], early.at(1).pos), JSON.stringify(early.track.points));
});
test("walk: an opening crossed twice is published twice", () => {
  const law = Laws.walk({ path: [[12.6, 15.0], [12.6, 17.0], [12.6, 15.0]] }, 1);
  assert("@front door" in law.marks && "@front door 2" in law.marks && law.crossings.length === 2, Object.keys(law.marks).join(", "));
});

// Scenes 3 to 8: tiptoe, meets, leap, roll, hang, climb.
test("tiptoe: ends at the path's ends; length is the path over 0.5 m/s x tempo", () => {
  const law = Laws.tiptoe({ path: BENT }, 1.3);
  assert(nearPt(law.at(0).pos, BENT[0]) && nearPt(law.at(1).pos, BENT[3]), "ends");
  assert(near(law.length, law.path.length / (0.5 * 1.3)), `length ${law.length}`);
  const step = biggestStep((a, b) => dist(law.at(a).pos, law.at(b).pos), 1000);
  assert(step <= law.path.length / 1000 + EPS, `a step of ${step} m`);
});
test("meets: a walk stops where it first comes within reach of a point, and publishes @name there", () => {
  const C = [0, 3], law = Laws.walk({ path: [[0, 0], [0, 5]], names: [null, "far"], meets: { at: C, name: "dog", within: 0.45 } }, 1);
  assert(nearPt(law.end, [0, 2.55]) && nearPt(law.at(1).pos, [0, 2.55]), `ends at ${law.end}`);
  assert(near(law.marks["@dog"], law.length) && !("@far" in law.marks), Object.keys(law.marks).join(", "));
  // Round a corner: the first approach on the second piece.
  const bent = Laws.walk({ path: [[0, 0], [2, 0], [2, 2]], meets: { at: [1.5, 1.5], name: "dog", within: 0.6 } }, 1);
  assert(near(dist(bent.end, [1.5, 1.5]), 0.6) && near(bent.end[0], 2), `round the corner, ends at ${bent.end}`);
  let threw = null;
  try { Laws.walk({ path: [[0, 0], [0, 5]], meets: { at: [3, 3], name: "dog", within: 0.45 } }, 1); } catch (x) { threw = x.message; }
  assert(/never comes within 0.45 m of dog/.test(threw || ""), `a path that never meets: ${threw}`);
  threw = null;
  try { Laws.walk({ path: [[0, 0], [0, 5]], meets: { at: [0, 0.2], name: "dog", within: 0.45 } }, 1); } catch (x) { threw = x.message; }
  assert(/starts within/.test(threw || ""), `a path that starts at him: ${threw}`);
});
test("leap: ends, a parabola from take-off to landing, airborne, its length from its distance", () => {
  const law = Laws.leap({ path: [[14.25, 24.2], [15.0, 23.9]], names: [null, "off the chair"], up: 0.45, down: 0, rise: 0.3 }, 1.15);
  assert(nearPt(law.at(0).pos, [14.25, 24.2]) && nearPt(law.at(1).pos, [15.0, 23.9]), "ends");
  assert(near(law.at(0).height, 0.45) && near(law.at(1).height, 0), `heights ${law.at(0).height}, ${law.at(1).height}`);
  assert(near(law.at(0.5).height, 0.225 + 0.3), `top ${law.at(0.5).height}`);
  assert(law.airborne === true && near(law.length, (0.3 + law.path.length / 5) / 1.15), `length ${law.length}`);
  assert(near(law.marks["@off the chair"], law.length), "@ at the landing");
  assert(law.crossings.some((c) => c.name === "the armchair"), JSON.stringify(law.crossings));
  let threw = false;
  try { Laws.leap({ path: [[0, 0], [1, 0], [2, 0]] }, 1); } catch { threw = true; }
  assert(threw, "a leap through three points accepted");
  threw = false;
  try { Laws.seq([Laws.leap({ path: [[0, 0], [1, 0]] }, 1)]); } catch { threw = true; }
  assert(threw, "a leap inside a seq accepted");
});
test("roll: ends, slows evenly to a stop, length twice the path over its starting speed", () => {
  const law = Laws.roll({ path: [[0, 0], [0, 1.2]] }, 1);
  assert(nearPt(law.at(0).pos, [0, 0]) && nearPt(law.at(1).pos, [0, 1.2]), "ends");
  assert(near(law.length, 2), `length ${law.length}`);
  const early = dist(law.at(0).pos, law.at(0.1).pos), late = dist(law.at(0.9).pos, law.at(1).pos);
  assert(early > late * 5, `not slowing: ${early} then ${late}`);
});
test("hang: n hangs, #hangk and #hookk in order, the pauses between, nothing moved on the floor", () => {
  const law = Laws.hang({ n: 4, between: 0.5 }, 0.75), one = 1.1 / 0.75, gap = 0.5 / 0.75;
  assert(near(law.length, 4 * one + 3 * gap), `length ${law.length}`);
  for (let k = 1; k <= 4; k++) {
    assert(near(law.marks[`#hang${k}`], (k - 1) * (one + gap)), `#hang${k} at ${law.marks[`#hang${k}`]}`);
    assert(near(law.marks[`#hook${k}`] - law.marks[`#hang${k}`], 0.6 * one), `#hook${k}`);
  }
  assert(us(400).every((u) => !("pos" in law.at(u))), "a hang moves him on the floor");
  assert(law.at(0).hang === 1 && law.at(1).hang === 4 && law.at(1).hooked, "ends");
  assert(near(Laws.hang({}, 1).length, 1.1) && "#hook1" in Laws.hang({}, 1).marks, "one hang");
});
test("hang: slowing makes each hang, and the sigh before it, slower than the last by the factor", () => {
  const law = Laws.hang({ n: 4, between: 0.5, slowing: 0.8 }, 1.3);
  const span = (k) => law.marks[`#hang${k + 1}`] - law.marks[`#hang${k}`];
  for (let k = 1; k <= 2; k++) assert(near(span(k + 1), span(k) / 0.8), `hang ${k + 1} isn't 1/0.8 of hang ${k}: ${span(k)}, ${span(k + 1)}`);
  assert(near(law.marks["#hook1"], 0.6 * 1.1 / 1.3), "the first hang at the full tempo");
  assert(near(law.length, [0, 1, 2, 3].reduce((s, k) => s + (1.1 + (k ? 0.5 : 0)) / (1.3 * 0.8 ** k), 0)), `length ${law.length}`);
  const hangs = us(400).map((u) => law.at(u).hang);
  assert(hangs.every((h, i) => i === 0 || h >= hangs[i - 1]) && law.at(1).hang === 4 && law.at(1).hooked, "the hangs in order, ending hooked");
  assert(near(Laws.hang({ n: 4, between: 0.5, slowing: 1 }, 1.3).length, Laws.hang({ n: 4, between: 0.5 }, 1.3).length), "slowing 1 is no slowing");
  let threw = null; try { Laws.hang({ n: 2, slowing: 1.2 }, 1); } catch (x) { threw = x.message; }
  assert(threw && /slowing/.test(threw), "a slowing over 1 (each faster) is refused");
});
test("climb: the feet on the floor or a branch at u 0 and 1, eased between", () => {
  const law = Laws.climb({ from: 0.8, to: 1.9 }, 1.15);
  assert(near(law.at(0).height, 0.8) && near(law.at(1).height, 1.9), "ends");
  assert(near(law.length, 1.1 / (0.8 * 1.15)), `length ${law.length}`);
  const step = biggestStep((a, b) => Math.abs(law.at(a).height - law.at(b).height), 1000);
  assert(step <= 1.5 * 1.1 / 1000 + EPS, `a step of ${step}`);
  let threw = false;
  try { Laws.climb({ from: 1, to: 1 }, 1); } catch { threw = true; }
  assert(threw, "a climb of no height accepted");
});

test("the same u gives the same answer twice, every law", () => {
  const laws = {
    written: Laws.written({ length: 1 }, 1.3), drive: Laws.drive({ length: 3.2 }, 1.3),
    walk: Laws.walk({ path: BENT }, 1), trot: Laws.trot({ path: BENT }, 1), run: Laws.run({ path: BENT }, 1), gallop: Laws.gallop({ path: BENT }, 1),
    drag: Laws.drag({ path: BENT, holds: "tip", tree: "ahead" }, 1), carry: Laws.carry({ path: BENT, holds: "middle", tree: "ahead" }, 1),
    swing: Laws.swing({ length: 0.45 }, 1), spring: Laws.spring({}, 1), fall: Laws.fall({ back: 1, dir: [1, 0] }, 1),
    tug: Laws.tug({ n: 3 }, 1), snap: Laws.snap({ creep: 1 }, 1), ongoing: Laws.ongoing(),
    tiptoe: Laws.tiptoe({ path: BENT }, 1.3), leap: Laws.leap({ path: [[0, 0], [1, 1]], up: 0.5 }, 1.15), roll: Laws.roll({ path: BENT }, 1),
    hang: Laws.hang({ n: 3, between: 0.4 }, 0.75), climb: Laws.climb({ to: 1.8 }, 1.15),
    meets: Laws.walk({ path: BENT, meets: { at: [12, 12], name: "dog", within: 0.45 } }, 1),
  };
  for (const name of Object.keys(Laws.LAWS)) assert(name in laws, `no same-u test for ${name}`);
  for (const [name, law] of Object.entries(laws)) for (const u of [0, 0.13, 0.5, 0.77, 1]) {
    // Scramble any shared state between the two calls.
    law.at(1 - u);
    const a = JSON.stringify(law.at(u)), b = JSON.stringify(law.at(u));
    assert(a === b, `${name} at ${u}: ${a} then ${b}`);
  }
});

test("mood: tempos, and only content allows a smile", () => {
  assert(Mood.tempo("hasty") === 1.3 && Mood.tempo("frustrated") === 0.75 && Mood.tempo("resourceful") === 0.6, "tempos");
  for (const m of Object.keys(Mood.TEMPO)) assert(Mood.manner(m, 1.0, 0.5).smileAllowed === (m === "content"), m);
});
test("mood: a frustrated sigh every 2.5 movie seconds", () => {
  const sighing = (t) => Mood.manner("frustrated", t, null).sigh > 0;
  assert(sighing(0.3) && !sighing(1.5) && sighing(2.8) && !sighing(4.0), "the sigh's rhythm");
});
test("mood: an unknown mood fails", () => {
  let threw = false;
  try { Mood.tempo("cheerful"); } catch { threw = true; }
  assert(threw, "cheerful accepted");
});

console.log(`laws: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
