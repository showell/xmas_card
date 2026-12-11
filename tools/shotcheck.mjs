// shotcheck.mjs checks the words on every shot in script.js (CARD.shots):
// each has `camera` (plain words: where we watch from), `technique` (an id
// from CARD.techniques) and `why` (one sentence, on one line, ending with a
// full stop). Where the numbers settle the technique, the two must agree:
// a shot with `panes` is a split screen or a box in a box and nothing else
// is; a `cutaway` shot is a cutaway and nothing else is; a `follow` shot is
// a tracking shot; a tracking shot moves (`follow`, or `camTo` with a `pos`);
// a pan turns (`camTo` with an `at`); a push-in moves in (`camTo`, or a hold
// in the shot with a `cam`). It can't tell whether the words are right;
// that's the camera persona's job (docs/review-personas.md). Prints each
// problem and exits 1, or prints one line and exits 0.
//
//   node tools/shotcheck.mjs
import { loadCard } from "./card.mjs";

const CARD = loadCard();
const ids = new Set(CARD.techniques.map((t) => t.id));
const problems = [];
const say = (shot, what) => problems.push(`shot at story ${shot.start} "${shot.name}": ${what}`);
const words = (v) => typeof v === "string" && v.trim() !== "";

CARD.shots.forEach((shot, i) => {
  for (const field of ["camera", "technique", "why"]) if (!words(shot[field])) say(shot, `no ${field}`);
  if (words(shot.technique) && !ids.has(shot.technique)) say(shot, `technique "${shot.technique}" is not on the list (CARD.techniques)`);
  if (words(shot.why) && (shot.why.includes("\n") || !shot.why.trim().endsWith("."))) say(shot, "why is not one sentence on one line, ending with a full stop");
  const tech = shot.technique;
  const next = CARD.shots[i + 1];
  const held = CARD.holds.some((h) => h.cam && h.at >= shot.start && (!next || h.at < next.start));
  const split = tech === "split-screen" || tech === "box-in-box";
  if (!!shot.panes !== split) say(shot, shot.panes ? `has panes, so its technique is split-screen or box-in-box, not "${tech}"` : `is "${tech}" but has no panes`);
  if (!!shot.cutaway !== (tech === "cutaway")) say(shot, shot.cutaway ? `is a cutaway shot, so its technique is cutaway, not "${tech}"` : `is "cutaway" but not a cutaway shot`);
  if (shot.follow && tech !== "tracking") say(shot, `follows him, so its technique is tracking, not "${tech}"`);
  if (tech === "tracking" && !shot.follow && !(shot.camTo && shot.camTo.pos)) say(shot, "is tracking but its camera doesn't move (no follow, no camTo.pos)");
  if (tech === "pan" && !(shot.camTo && shot.camTo.at)) say(shot, "is a pan but its camera doesn't turn (no camTo.at)");
  if (tech === "push-in" && !shot.camTo && !held) say(shot, "is a push-in but its camera doesn't move in (no camTo, no hold with cam)");
});

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`shotcheck: ${problems.length} problems in ${CARD.shots.length} shots`);
  process.exit(1);
}
console.log(`shotcheck: all ${CARD.shots.length} shots have their camera, technique and why`);
