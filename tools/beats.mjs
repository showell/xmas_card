// beats.mjs prints the card's beat sheet, worked out from script.js: each
// beat with what we see, and under it each shot that starts in it, with its
// movie seconds (the player's clock, holds included), its length on screen,
// its story seconds (script.js's), and its words: camera, technique, why.
// Nothing here is written by hand: the times are the clocks' (CARD.shownAt,
// CARD.movieAt) and the words are the shots' own, so the sheet is always the
// cut the player plays. A shot under 2 s on screen is marked "(under 2 s)",
// the house rule in docs/review-personas.md.
//
//   node tools/beats.mjs
import { loadCard, shotSpans } from "./card.mjs";

const CARD = loadCard();
const s1 = (x) => x.toFixed(1);
const s2 = (x) => x.toFixed(2);
const technique = (id) => (CARD.techniques.find((t) => t.id === id) || { name: `${id} (not on the list)` }).name;
const spans = shotSpans(CARD);
const CUT = CARD.cut;
const cutAt = CUT ? CARD.movieAt(CUT.end) : null;

const out = [];
out.push("# The Christmas card: the beat sheet", "");
out.push("Worked out from script.js by `node tools/beats.mjs`; never edit a copy by hand.");
out.push("Movie seconds are the player's clock, holds included; story seconds are script.js's.");
if (CUT) out.push(`The cut: the story stops at story ${s2(CUT.end)}, movie ${s1(cutAt)}; that frame holds to ${s1(cutAt + CUT.hold)}, then "to be continued" to ${s1(cutAt + CUT.hold + CUT.card)}.`);
out.push("");

CARD.beats.forEach((beat, i) => {
  const past = CUT && beat.start >= CUT.end;
  const state = past ? (beat.drawn ? "past the cut" : "not drawn yet") : "";
  const cutInside = CUT && beat.start < CUT.end && CUT.end < beat.end;
  const end = cutInside ? `${s1(cutAt)} (the cut)` : s1(CARD.shownAt(beat.end));
  out.push(`## ${i + 1}. ${beat.title} (scene ${beat.scene}): movie ${s1(CARD.shownAt(beat.start))} to ${end}, story ${s2(beat.start)} to ${s2(beat.end)}${state ? `, ${state}` : ""}`);
  out.push("", beat.see, "");
  const mine = spans.filter(({ shot }) => shot.start >= beat.start && shot.start < beat.end);
  const before = spans.filter(({ shot }) => shot.start < beat.start).pop();
  if (!past && before && !(mine.length && mine[0].shot.start === beat.start)) out.push(`- (the shot before runs on: *${before.shot.name}*)`);
  for (const { shot, story, movie } of mine) {
    const len = movie[1] - movie[0];
    out.push(`- **${s1(movie[0])} to ${s1(movie[1])}** (${s1(len)} s${len < 2 ? ", under 2 s" : ""}; story ${s2(story[0])} to ${s2(story[1])}): *${shot.name}*`);
    out.push(`  - camera: ${shot.camera || "(missing)"}`);
    out.push(`  - technique: ${shot.technique ? technique(shot.technique) : "(missing)"}`);
    out.push(`  - why: ${shot.why || "(missing)"}`);
  }
  out.push("");
});
console.log(out.join("\n").trimEnd());
