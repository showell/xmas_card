// His faces: neutral by default. A frown (the cross brow, the steam) only
// at a setback, while it lasts and FROWN_FOR story seconds after, and in
// the frustrated mood; or on the acts listed in `cross`, which are cross
// by choice. A mild smile only at the moments listed in `mild` (a
// revelation, a pat, a job done), each named with why. The full smile
// (beaming) once, at `full`, the payoff, and from then on.
//
// A gesture asks for a mild smile with `smile: "mild"` (art/gestures.js);
// the check `faces` (tools/art_checks.mjs) holds every drawn pose to this
// list: a smile, a frown or a beam anywhere else fails.
"use strict";

Story.faces = {
  frownFor: 2.5,
  mild: {
    "1.13": "he pats the dog hello",
    "1.25": "the idea: the shears in the truck",
    "2.14": "the light bulb: the magnet",
    "2.19": "the thumbs-up, pleased with his bagging",
    "3.3": "he scratches the dog behind the ears",
    "3.7": "the thumbs-up: the tree is open and in",
    "4.7": "he sees the lit slider: the magnetism, realised",
    "4.12": "the thumbs-up: the ornaments are on",
    "6.20": "the turkey down without a sound: a satisfied nod",
    "7.6": "he pats the cat, fond of him",
  },
  cross: {
    "3.15": "he blames the dog, wagging a finger",
    "7.8": "the lecture over the stray",
  },
  full: "8.11",
};
