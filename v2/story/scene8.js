// Scene 8: The ending. His wife walks in on the lecture with the first
// slice on a plate (she brought it for him, as thanks for the pan). A hand
// on his arm: he stops. She looks up at the empty hooks, all of them high,
// then across at the cat, whose paw glitters; the cat follows her eyes to
// his own paw. She steps toward the armchair, determined, and he bolts
// before she gets there: off the chair, along the wall, out at the arch.
// The husband watches him go. She unhooks the ornament from the dog's ear
// and gives the dog the slice. He looks at the dog, at her, and nods; he
// smiles, his first smile in the card; he crouches and pets the dog, and
// the dog licks his hand. Casually, she plucks the pink ornament off his
// back and hangs it on the tree, with the green. The three of them by the
// tree.
//
// Read it as scene1.js says. It ends clean for a later stinger: the cat in
// the hall, the kitchen empty, the turkey carved on the counter.
"use strict";

Story.scenes[8] = {
  events: [
    // She hears his HMPH! from the kitchen: she was carving the first slice
    // for him, thanks for the pan, and brings it in to see what's wrong.
    { id: "8.1", name: "his wife hears his HMPH!, and brings in the first slice she carved for him", actor: "wife", with: "7.8", plus: 0.3,
      answers: "7.8",
      heard: "his HMPH! from the living room",
      skip: "her hall walk, from the kitchen door to the arch, in no pane (as 5.13's): she reaches the arch about 4 s in",
      changes: [
        { change: "plate: in the kitchen -> in her hand", at: "start" },
        { change: "wife doing: carving -> bringing the slice", at: "start" },
        "wife place: in the kitchen -> in the hall -> in the living room",
      ],

      law: "walk", path: ["kitchen door", "arch", "beside him"] },

    { id: "8.2", name: "she sees the lecture", actor: "wife", with: "8.1@arch",
      answers: "7.8",
      // The story beat is her walking in on the lecture (story-plan.md: "story
      // from @arch"); her start in the kitchen is heard, not seen.
      story: true,

      length: 0.6, layer: "head" },

    { id: "8.3", name: "she puts a hand on his arm, and he stops", actor: "wife", after: "8.1",
      reason: "wise: stop it first, ask later",
      story: true,

      length: 0.8 },

    { id: "8.4", name: "he turns to her, the stray lowered", actor: "robot", with: "8.3", plus: 0.2,
      answers: "8.3",
      changes: ["stray: held up -> by the rug"],
      whenCut: { "the blame gag": { name: "he turns to her", changes: [] } },

      length: 0.6 },

    { id: "8.5", name: "she looks up at the empty hooks: all of them high, out of a dog's reach", actor: "wife", after: "8.4",
      reason: "wise: the empty hooks are all high",
      changes: [{ change: "wife doing: bringing the slice -> reading the room", at: "start" }],
      story: true,

      length: 1.2 },

    { id: "8.5p", name: "she looks across at the cat, and at his glittering paw", actor: "wife", after: "8.5",
      reason: "wise: and the cat's paw glitters",
      story: true,

      length: 1.2 },

    { id: "8.5a", name: "the cat follows her eyes down to his own paw", actor: "cat", with: "8.5p", plus: 0.4,
      answers: "8.5p",
      changes: ["cat attitude: innocent -> caught"],
      story: true,

      length: 0.8, layer: "head" },

    { id: "8.5b", name: "she steps toward the armchair, determined", actor: "wife", after: "8.5p",
      reason: "sensible: deal with the culprit",
      story: true,

      law: "walk", path: ["by the armchair"], until: { with: "8.6" } },

    { id: "8.6", name: "the cat bolts off the armchair before she reaches him", actor: "cat", with: "8.5b", plus: 0.3,
      reason: "cunning: gone before she gets there",
      changes: ["cat place: armchair -> floor", { change: "cat attitude: caught -> fled", at: "start" }],
      solves: "he trusts the cat",
      story: true,

      law: "leap", path: ["chair south"], args: { up: 0.45 } },

    { id: "8.6a", name: "the cat runs along the wall and out through the arch", actor: "cat", after: "8.6",
      reason: "cunning: out of the room",
      changes: ["cat place: floor -> hall"],

      law: "gallop", path: ["west wall", "arch", "hall middle"] },

    { id: "8.7", name: "he watches the cat go", actor: "robot", with: "8.6", plus: 0.2,
      answers: "8.6",
      changes: ["robot mood: frustrated -> sheepish"],

      length: 1.0 },

    { id: "8.8", name: "she unhooks the ornament from the dog's ear", actor: "wife", after: "8.6", plus: 0.5,
      reason: "sensible: the ornament off his ear first",
      changes: ["green: on the dog's ear -> in her hand"],

      law: "seq", parts: [{ law: "walk", path: ["south-west of him", "south-east of the dog", "east of the dog", "by the dog"] }, { length: 1.0 }] },

    { id: "8.9", name: "she gives the dog the first slice", actor: "wife", after: "8.8",
      reason: "wise: the wronged one first",
      changes: ["plate: in her hand -> with the dog", { change: "wife doing: reading the room -> rewarding", at: "start" }],
      story: true,

      length: 1.4 },

    { id: "8.9a", name: "the dog gobbles the slice and thumps his tail", actor: "dog", after: "8.9",
      answers: "8.9",
      changes: ["dog attitude: lectured -> rewarded"],
      sounds: { start: "GULP", end: "THUMP THUMP" },
      story: true,

      length: 1.5 },

    { id: "8.10", name: "he looks at the dog, at her, and nods", actor: "robot", after: "8.9a",
      answers: "8.9",
      changes: ["robot mood: sheepish -> content"],
      story: true,

      length: 1.2 },

    // The dog's happiness is what makes him smile (a reply: the cause is
    // the dog's event, not his own).
    { id: "8.11", name: "he smiles at the dog's thumping tail, his first smile in the card", actor: "robot", after: "8.10",
      answers: "8.9a", does: "smiles",
      story: true,

      length: 1.4, layer: "face" },

    { id: "8.12", name: "he crouches and pets the dog", actor: "robot", after: "8.11",
      reason: "resourceful: makes it up to him the way a dog understands",
      changes: [{ change: "robot body: standing -> crouched", at: "@dog's west" }],
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["dog's west"] }, { length: 2.4 }] },

    { id: "8.13", name: "the dog licks his hand", actor: "dog", with: "8.12@dog's west", plus: 0.4,
      reason: "friendly: forgives him at once",
      story: true,

      length: 1.2, layer: "head" },

    { id: "8.14", name: "she casually plucks the pink ornament off his back", actor: "wife", with: "8.13",
      reason: "sensible: quietly sets things right",
      changes: ["pink: dangling from his back -> in her hand"],
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["east of the dog", "south-east of the dog", "south of him", "at his back"] }, { length: 0.8 }] },

    { id: "8.15", name: "she hangs the pink one and the green one on the tree", actor: "wife", after: "8.14",
      reason: "sensible: the bare top needs them",
      changes: [
        { change: "pink: in her hand -> hung high", at: "#hook1" },
        { change: "green: in her hand -> hung high", at: "#hook2" },
      ],
      solves: "the wrecked tree",
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["south of him", "south-east of the dog", "at the tree"] }, { law: "hang", args: { n: 2, how: "high" } }] },

    { id: "8.16", name: "she steps back beside him and the dog: the three of them by the tree", actor: "wife", after: "8.15",
      reason: "wise: steps back to look at it with them",
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["beside the dog, by the tree"] }, { length: 2.5 }] },
  ],

  starts: {
    "wife place": "in the kitchen", "wife doing": "carving", "plate": "in the kitchen", "stray": "held up",
    "robot mood": "frustrated", "robot body": "standing", "cat place": "armchair", "cat attitude": "innocent",
    "green": "on the dog's ear", "pink": "dangling from his back", "dog attitude": "lectured",
  },
  whenCut: { "the blame gag": { starts: { "stray": "hung low" } } },

  holds: [
    { with: "8.5p", for: 1.2, rate: 0.5, why: "her look reaching the paw" },
    { after: "8.5a", for: 1.0, rate: 0, why: "caught: the cat and his own glittering paw" },
    { with: "8.6", for: 0.8, rate: 0.5, why: "the leap off the chair" },
    { with: "8.11", for: 1.6, rate: 0, cam: { push: 0.05 }, why: "the first smile" },
    { with: "8.16", for: 2.5, rate: 0, cam: { push: 0.05 }, why: "the end, held" },
    // 8.1's skip note: her hall walk, in no view.
    { with: "8.1@kitchen door", skipTo: { with: "8.1@arch" }, why: "her hall walk, cut: from the kitchen door to the arch" },
  ],

  shots: [
    { id: "8a", title: "she walks in", with: "8.1@arch",
      operator: "D", position: "corner", aim: [14.64, 0.9, 21.34], fov: 76,
      technique: "wide",
      why: "She comes in through the arch at the left with the plate, on the lecture.",
      shows: ["wife", "robot", "dog", "cat"] },
    // G walked a set-up to the sofa's west end during 7.6's skip (story/crew.js):
    // from the south he sees her, him, the cat on the armchair and the tree
    // apart, where D's corner lines her up behind him.
    { id: "8b", title: "she reads the room", with: "8.3",
      operator: "G", position: "sofa west", aim: [15.0, 0.8, 23.2], fov: 72,
      move: { with: "8.5", to: { after: "8.5p" }, aim: [14.0, 0.6, 22.3], fov: 66 },
      technique: "two-shot",
      why: "From the south, her hand on his arm, and he turns to her; then in closer as she reads the room: her look up at the empty high hooks, across to the cat's glittering paw, and his own look down at it; she steps toward the armchair and the cat bolts off it.",
      shows: ["wife", "robot", "cat", { what: "tree", until: { with: "8.5p" } }] },
    { id: "8c", title: "the cat out, the slice, the three by the tree", with: "8.6a", plus: 1.0,
      operator: "D", position: "corner", aim: [14.64, 0.9, 21.34], fov: 76,
      move: { with: "8.10", to: { after: "8.12" }, aim: [16.4, 0.9, 23.0], fov: 58 },
      technique: "wide",
      why: "Back to the corner: the cat runs along the wall and out at the arch at the left; she goes round in front of him and kneels to the dog beyond him, the slice, his nod and his first smile; the camera closes in for the pet, her pluck from his back and the pink and the green hung high, and holds the three of them by the tree: him, the dog and her, left to right.",
      shows: ["wife", "robot", "dog", "tree"] },
  ],
};
