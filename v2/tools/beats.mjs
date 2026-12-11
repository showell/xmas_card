// beats.mjs prints the v2 card's beat sheet, worked out from the events:
// each scene's heading; each beat (story/beats.js) with its movie and story
// seconds and its screenplay text (engine/screenplay.js, the same text
// director's mode shows); under it each shot that starts in the beat, with
// its seconds on both clocks, its length on screen and its words (operator,
// position, aim, lens, technique, why, shows), and the holds and skips that
// fall in the beat. A shot under 2 s on screen is marked "under 2 s"; every
// event whose `plus` is over 0.5 s is listed as hand timing.
//
//   node v2/tools/beats.mjs
import { load, SCRIPTS } from "./load.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const V2 = join(dirname(fileURLToPath(import.meta.url)), "..");
const { Story, Movie, Clock, Screenplay, Events } = load({ scripts: [...SCRIPTS, join(V2, "story/beats.js"), join(V2, "engine/screenplay.js")] });
const movie = Movie.make(Story);
const sp = Screenplay.make(movie);

const s1 = (x) => x.toFixed(1);
const s2 = (x) => x.toFixed(2);
const what = (x) => (typeof x === "string" ? x : x.what);
const take = (t) => `${t.operator} at ${t.position}, aim ${t.aim.map((v) => v.toFixed(1)).join(", ")}, fov ${t.fov}${t.move ? " (moves)" : ""}; shows ${t.shows.map(what).join(", ")}`;

const out = [];
out.push("# The Christmas card, v2: the beat sheet", "");
out.push("Worked out from the events by `node v2/tools/beats.mjs`; never edit a copy by hand.");
out.push(`Movie seconds are the player's clock, holds included; story seconds are the solver's. ${sp.beats.length} beats, ${movie.crew.shots.length} shots, movie ${s1(movie.length)} s.`, "");
let scene = null;
sp.beats.forEach((b, i) => {
  if (b.scene !== scene) { scene = b.scene; out.push(`# Scene ${scene}. ${b.heading}`, ""); }
  out.push(`## ${i + 1}. ${b.title}: movie ${s1(b.movieStart)} to ${s1(b.movieEnd)}, story ${s2(b.storyStart)} to ${s2(b.storyEnd)}`, "");
  out.push(b.text, "");
  const shots = movie.crew.shots.filter((s) => s.movieStart >= b.movieStart && s.movieStart < b.movieEnd);
  const before = movie.crew.liveAt(b.movieStart).shot;
  if (!shots.includes(before)) out.push(`- (shot ${before.id}, *${before.title}*, runs on from the beat before)`);
  for (const s of shots) {
    const len = s.movieEnd - s.movieStart;
    out.push(`- **${s.id} ${s1(s.movieStart)} to ${s1(s.movieEnd)}** (${s1(len)} s${len < 2 ? ", under 2 s" : ""}; story ${s2(s.storyStart)} to ${s2(s.storyEnd)}): *${s.title}*`);
    for (const t of s.takes) out.push(`  - ${s.panes ? `pane ${t.pane + 1}: ` : ""}${take(t)}`);
    out.push(`  - technique: ${s.technique}`);
    out.push(`  - why: ${s.why}`);
  }
  const holds = movie.clock.holds.filter((h) => h.at >= b.storyStart - 1e-9 && h.at < b.storyEnd - 1e-9);
  for (const h of holds) out.push(`- ${h.skip ? `skip ${s2(h.skip)} story s` : `hold for ${h.for} movie s at rate ${h.rate}`} at ${Clock.describe(h.anchor)} (story ${s2(h.at)}): ${h.why || ""}`);
  const hand = b.events.filter((e) => (e.plus || 0) > Events.HAND_TIMING);
  if (hand.length) out.push(`- hand timing: ${hand.map((e) => `${e.id} plus ${e.plus}`).join(", ")}`);
  out.push("");
});
console.log(out.join("\n").trimEnd());
