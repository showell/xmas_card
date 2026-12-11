// Scene 7: The framing. He heads back to the living room at a brisk
// stride, CLANK, CLANK; at the sound the cat is down the tree, across in
// front of the dog and back on the armchair, sitting neat, tail round his
// paws, eyes wide. The husband comes in and stops dead at the wreck. He
// goes to the cat and pats him, approving; the cat leans into it and
// glances sidelong at the dog, and he follows the glance to the green
// ornament on the dog's ear: too trusting of the cat, he takes the cat's
// word for the culprit. Then he turns on the dog: a wagging finger,
// steam, a jab at the shards, at the ornament on the dog's ear (with the
// blame gag, the stray held up as more evidence), grunts louder each round,
// until his wife's hand on his arm (8.3).
//
// Read it as scene1.js says.
"use strict";

Story.scenes[7] = {
  events: [
    { id: "7.1", name: "he marches back to finish the tree, proud and heavy-footed after the turkey: CLANK, CLANK", actor: "robot", after: "6.20", plus: 0.5,
      reason: "hasty: a proud, heavy march back to the tree, the stray still to pick up",
      whenCut: { "the blame gag": { reason: "hasty: a proud, heavy march back to the tree" } },
      changes: ["robot place: in the kitchen -> in the hall"],
      sounds: { start: "CLANK, CLANK" },

      law: "walk", path: ["counter south", "kitchen door", "arch side"] },

    { id: "7.2", name: "the cat hears him coming; his ears go up", actor: "cat", with: "7.1@kitchen door",
      answers: "7.1",
      heard: "his clanking steps",

      length: 0.6, layer: "head" },

    { id: "7.3", name: "the cat leaps down from the treetop", actor: "cat", after: "7.2",
      reason: "cunning: back in his seat before anyone sees",
      changes: ["cat place: treetop -> floor"],

      law: "leap", path: ["tree south"], args: { up: 2.0 } },

    { id: "7.3a", name: "the cat dashes across in front of the dog", actor: "cat", after: "7.3",
      reason: "cunning: the short way back",

      law: "gallop", path: ["in front of the dog", "chair front"] },

    { id: "7.3b", name: "the dog's head turns after him", actor: "dog", with: "7.3a", plus: 0.3,
      answers: "7.3a",

      length: 0.6, layer: "head" },

    { id: "7.3c", name: "the cat leaps back onto the armchair", actor: "cat", after: "7.3a",
      reason: "cunning: back where he was",
      changes: ["cat place: floor -> armchair"],

      law: "leap", path: ["armchair"], args: { down: 0.45 } },

    { id: "7.4", name: "the cat strikes his innocent pose: neat, tail round his paws, eyes wide", actor: "cat", after: "7.3c",
      reason: "cunning: innocence in plain sight",
      changes: ["cat attitude: pleased -> innocent"],
      story: true,

      length: 1.6 },

    { id: "7.5", name: "he comes through the arch", actor: "robot", after: "7.1",
      reason: "hasty: on to the tree",
      changes: ["robot place: in the hall -> in the living room"],

      law: "walk", path: ["in the arch"] },

    { id: "7.5a", name: "he stops dead at the wreck", actor: "robot", after: "7.5",
      because: "gold: smashed", does: "gapes",
      changes: ["robot mood: hasty -> frustrated"],
      problem: "the wrecked tree",
      story: true,

      length: 1.0 },

    { id: "7.6", name: "he goes to the cat and pats his head, approving", actor: "robot", after: "7.5a",
      reason: "hasty: the cat sits there good as gold",
      problem: "he trusts the cat",
      story: true,

      skip: "the walk from the arch to the armchair: from his first step to the pat",

      law: "seq", parts: [{ law: "walk", path: ["by the armchair"] }, { length: 1.4 }] },

    { id: "7.7", name: "the cat leans into the pat, then glances sidelong at the dog", actor: "cat", with: "7.6@by the armchair", plus: 0.4,
      answers: "7.6",
      story: true,

      length: 1.4, layer: "head" },

    { id: "7.7b", name: "he follows the cat's glance to the dog: the green ornament on his ear", actor: "robot", after: "7.7",
      answers: "7.7",
      story: true,

      length: 0.8, layer: "head" },

    { id: "7.8a", name: "he goes over to the dog, and picks up the stray by the rug", actor: "robot", after: "7.7b",
      reason: "hasty: more evidence",
      changes: ["stray: by the rug -> held up"],
      whenCut: { "the blame gag": { name: "he goes over to the dog", reason: "hasty: straight to the culprit", changes: [] } },

      law: "seq", parts: [{ law: "walk", path: ["by the rug"] }, { length: 0.4 }] },

    { id: "7.8", name: "he lectures the dog: a wagging finger, steam, a jab at the shards and at the ornament on the dog's ear", actor: "robot", after: "7.8a",
      reason: "hasty: the ornament on the dog's ear is all the proof he needs",
      does: "lectures",
      changes: [{ change: "dog attitude: cowering -> lectured", at: "start" }],
      sounds: { start: "HMPH!" },
      story: true,

      law: "ongoing", until: { with: "8.3" } },

    { id: "7.9", name: "the dog's ears and tail droop", actor: "dog", with: "7.8", plus: 0.3,
      answers: "7.8",

      law: "ongoing", until: { with: "8.3" }, layer: "head" },
  ],

  starts: {
    "robot place": "in the kitchen", "robot mood": "hasty",
    "cat place": "treetop", "cat attitude": "pleased", "dog attitude": "cowering", "stray": "by the rug",
  },
  whenCut: { "the blame gag": { starts: { "stray": "hung low" } } },

  holds: [
    { with: "7.4", plus: 0.6, for: 1.0, rate: 0.5, why: "the innocent pose settling" },
    { with: "7.5a", for: 2.0, rate: 0.3, why: "stopped dead: the proud stride cut short, the shards" },
    { with: "7.7", for: 1.0, rate: 0.5, why: "the cat leaning into the pat" },
    { after: "7.7b", for: 0.8, rate: 0, why: "the evidence the cat pointed him to: the green on the dog's ear" },
    // 7.6's skip note: the walk from the arch to the armchair is cut around.
    { with: "7.6", plus: 0.5, skipTo: { with: "7.6@by the armchair" }, why: "the walk to the armchair, cut: from his first step to the pat" },
  ],

  shots: [
    // The split closed onto G's pane (6b): the same picture at the same
    // scale, now the whole frame (fov 48 across half the width is 83 across all of it).
    { id: "7a", title: "the innocent pose", after: "6.21", plus: 0.5,
      operator: "G", position: "fireside", aim: [17.1, 1.0, 23.9], fov: 83,
      technique: "wide",
      why: "The cat, back on the armchair (his dash ended the split), settles neat as if he had never moved, beside the wreck under the tree.",
      shows: ["cat", "dog", "tree"] },
    { id: "7b", title: "the wreck", with: "7.5",
      operator: "D", position: "corner", aim: [14.64, 0.9, 21.34], fov: 76,
      technique: "wide",
      why: "He comes in through the arch at the left and stops dead: the cat looking on, the dog in the wreckage.",
      shows: [{ what: "robot", from: { with: "7.5" } }, "dog", "cat", "tree"] },
    { id: "7c", title: "the pat", with: "7.6", plus: 0.5, crosses: "the skip: he is at the armchair, beside the cat",
      operator: "D", position: "corner", aim: [16.0, 0.9, 22.36], fov: 40,
      technique: "medium",
      why: "In closer after the skip of his walk: the pat for the cat, the lean into it, the sidelong glance, and his look following it to the green on the dog's ear.",
      shows: ["robot", "cat", "dog"] },
    { id: "7d", title: "the lecture", with: "7.8a",
      operator: "D", position: "corner", aim: [15.2, 0.8, 23.0], fov: 56,
      technique: "wide",
      why: "Wider than the pat, from the same corner: the finger wagged at the dog beside him (his lecture mark is west of the dog, so D sees them apart; from G he would hide the cat), the jab at the green on his ear, and the pink one swinging from the bolt on his back the whole time; the cat looks on at the left.",
      shows: ["robot", "dog", "cat", "pink"] },
  ],
};
