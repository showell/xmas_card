// Scene 1's cuts: per beat, which take plays from which anchor, and the
// holds and skips (`for` movie seconds, the story at `rate`; a skip lands
// on a cut). Times are computed from the anchors, never written.
"use strict";

Story.cuts = Story.cuts || {};
Story.cuts[1] = [
  { beat: "home with the tree", cuts: [{ take: "A", from: { with: "1.1" } }, { take: "B", from: { after: "1.1" }, why: "the truck parks: cut in to the cat at the window, his ears on it" }],
    holds: [{ with: "1.2", for: 1.2, rate: 0.35, why: "the cat at the window, the bark behind the door" }], why: "a brisk setup" },
  { beat: "the dog let out", cuts: [{ take: "A", from: { with: "1.3" } }],
    holds: [{ with: "1.5", for: 1.0, rate: 0.5, why: "the dog out of the door" },
      { with: "1.7a", for: 1.4, rate: 0.4, why: "the door shut on the snow" }], why: "a setup" },
  { beat: "the greeting", cuts: [{ take: "B", from: { with: "1.9" } }, { take: "A", from: { with: "1.11" }, why: "cut on his look at the dog" }],
    holds: [
      { with: "1.9", plus: 1.2, skipTo: { after: "1.9" }, why: "the carry's middle, cut: from his first strides to the dog right up to him" },
      { with: "1.13", plus: 0.4, for: 1.0, rate: 0.5, why: "the pat" }], why: "the relationship" },
  { beat: "the knot", cuts: [{ take: "A", from: { with: "1.16" } },
      { take: "B", from: { with: "1.18" }, why: "in to him: the scissors from the hatch, the failed snips, the steam" },
      { take: "A", from: { with: "1.22" }, why: "back out on the dog's worried look; the third snip plays here, the dog in frame" }],
    holds: [
      { with: "1.21", for: 0.6, rate: 0.3, why: "the first puff, and the dog's worry" }], why: "his frustration building, held enough to read" },
  { beat: "the first sproing", cuts: [{ take: "A", from: { with: "1.29" }, why: "cut on the spring's motion; the snip plays in the two-shot" }],
    holds: [{ with: "1.30#impact", for: 1.0, rate: 0.35, why: "the knock, slowed so the jolt reads" }], why: "a payoff, held" },
  { beat: "dazed", cuts: [{ take: "A", from: { with: "1.33" }, why: "cut on his fall's end to the dog who stayed" }],
    holds: [{ with: "1.33", for: 1.4, rate: 0.4, why: "dazed under the stars" }], why: "let it sink in" },
  { beat: "the door", cuts: [{ take: "A", from: { with: "1.35" } },
      { take: "B", from: { with: "1.37" }, why: "the shove: the door and him whole" },
      { take: "A", from: { with: "1.38" }, why: "the run back, cut on his turn" }],
    holds: [{ with: "1.38", for: 1.8, rate: 0.1, why: "the door stands wide open; he turns for the tree" }], why: "the run, brisk" },
];
