// Scene 1's cuts: per beat, which take plays from which anchor, and the
// holds and skips (`for` movie seconds, the story at `rate`; a skip lands
// on a cut). Times are computed from the anchors, never written.
"use strict";

Story.cuts = Story.cuts || {};
Story.cuts[1] = [
  { beat: "home with the tree", cuts: [{ take: "A", from: { with: "1.1" } }], why: "a brisk setup" },
  { beat: "the dog let out", cuts: [{ take: "A", from: { with: "1.3" } }],
    holds: [{ with: "1.5", for: 1.0, rate: 0.5, why: "the dog out of the door" }], why: "a setup" },
  { beat: "the greeting", cuts: [{ take: "B", from: { with: "1.9" } }, { take: "A", from: { with: "1.11" }, why: "cut on his look at the dog" }],
    holds: [
      { with: "1.9", plus: 1.2, skipTo: { after: "1.9" }, why: "the carry's middle, cut: from his first strides to the dog right up to him" },
      { with: "1.13", plus: 0.4, for: 1.0, rate: 0.5, why: "the pat" }], why: "the relationship" },
  { beat: "the knot", cuts: [{ take: "A", from: { with: "1.16" } }],
    holds: [
      { with: "1.21", for: 1.2, rate: 0.3, why: "the first puff, and the dog's worry" },
      { after: "1.23", for: 0.9, rate: 0, why: "the bent blades" }], why: "his frustration building, held enough to read" },
  { beat: "the right tool", cuts: [{ take: "A", from: { with: "1.25" } }, { take: "B", from: { with: "1.26@tailgate" }, why: "cut to the shears in his hand" }],
    holds: [
      { with: "1.26", plus: 0.5, skipTo: { with: "1.26@tailgate" }, why: "the walk to the truck, cut" },
      { with: "1.26@tailgate", for: 1.4, rate: 0.35, why: "the shears in his hand, slowed so it reads" },
      { with: "1.26@tailgate", plus: 0.5, skipTo: { after: "1.26" }, why: "the walk back, cut: from the shears in his hand to the snip" }], why: "brisk" },
  { beat: "the first sproing", cuts: [{ take: "A", from: { with: "1.28" } }],
    holds: [{ with: "1.30#impact", for: 1.1, rate: 0.4, why: "the knock, slowed so the jolt reads" }], why: "a payoff, held" },
  { beat: "dazed", cuts: [{ take: "A", from: { with: "1.33" }, why: "cut on his fall's end to the dog who stayed" }],
    holds: [{ with: "1.33", for: 1.4, rate: 0.4, why: "dazed under the stars" }], why: "let it sink in" },
  { beat: "the door", cuts: [{ take: "A", from: { with: "1.35" } }], why: "the run, brisk" },
];
