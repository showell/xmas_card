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

    { id: "8.2", name: "she sees the lecture", actor: "wife", with: "8.1@arch", plus: 0.1,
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

    // Told by what she sees: the cut to the cat's glittering paw is her look.
    { id: "8.5p", name: "she looks across at the cat, and at his glittering paw", actor: "wife", after: "8.5",
      reason: "wise: and the cat's paw glitters",
      story: true, seen: "cat",

      length: 1.2 },

    { id: "8.5a", name: "the cat follows her eyes down to his own paw", actor: "cat", with: "8.5p", plus: 0.4,
      answers: "8.5p",
      changes: ["cat attitude: innocent -> caught"],
      story: true,

      length: 0.8, layer: "head" },

    { id: "8.5b", name: "she steps toward the armchair, determined", actor: "wife", after: "8.5p", plus: 0.3,
      reason: "sensible: deal with the culprit",
      story: true,

      law: "walk", path: ["by the armchair"], until: { with: "8.6" } },

    { id: "8.5s", name: "the cat startles as she comes: ears back, crouched", actor: "cat", with: "8.5b", plus: 0.1,
      answers: "8.5b",
      changes: [{ change: "cat attitude: caught -> startled", at: "start" }],

      length: 0.6 },

    { id: "8.6", name: "the cat bolts off the armchair before she reaches him", actor: "cat", after: "8.5s",
      reason: "cunning: gone before she gets there",
      changes: ["cat place: armchair -> floor", { change: "cat attitude: startled -> fled", at: "start" }],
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

    { id: "8.17", name: "he watches her hang them, still smiling", actor: "robot", with: "8.15",
      answers: "8.15",

      law: "ongoing", until: { after: "8.16" }, layer: "head" },
  ],

  starts: {
    "wife place": "in the kitchen", "wife doing": "carving", "plate": "in the kitchen", "stray": "held up",
    "robot mood": "frustrated", "robot body": "standing", "cat place": "armchair", "cat attitude": "innocent",
    "green": "on the dog's ear", "pink": "dangling from his back", "dog attitude": "lectured",
  },
  whenCut: { "the blame gag": { starts: { "stray": "hung low" } } },

  holds: [
    { with: "8.5", for: 1.4, rate: 0.4, why: "her look up at the bare top of the tree: its empty high hooks" },
    { with: "8.5p", for: 1.2, rate: 0.5, why: "her look reaching the paw" },
    { after: "8.5a", for: 1.0, rate: 0, why: "caught: the cat and his own glittering paw" },
    { with: "8.6", for: 1.8, rate: 0.5, why: "the leap off the chair" },
    { with: "8.11", for: 1.6, rate: 0, cam: { push: 0.05 }, why: "the first smile" },
    { after: "8.16", for: 3.0, rate: 0, cam: { push: 0.04 }, why: "the end, held: his smile, the three of them by the tree" },
    // 8.1's skip note: her hall walk, in no view.
    { with: "8.1@kitchen door", skipTo: { with: "8.1@arch" }, why: "her hall walk, cut: from the kitchen door to the arch" },
  ],

  // Scene 8 is shot from D in the corner, tightening shot by shot onto the
  // three by the tree; G (at the sofa's west end since 7.6's skip) has her
  // reading the room. No take runs much past 8 s.
  shots: [
    { id: "8a", title: "she walks in", with: "8.1@kitchen door",
      camera: [19.5, 1.45, 16.3], aim: [15.11, 0.9, 21.73], fov: 70.14, follow: { who: ["wife", "robot", "dog", "cat"] },
      technique: "wide",
      why: "She comes in through the arch at the left with the plate, on the lecture: him wagging his finger at the dog, the cat on the armchair beyond.",
      shows: [{ what: "wife", from: { with: "8.2" } }, "robot", "dog", "cat"] },
    // G walked a set-up to the sofa's west end during 7.6's skip (story/crew.js):
    // from the south he sees her, him, the cat on the armchair and the tree
    // apart, where D's corner lines her up behind him.
    { id: "8b", title: "she reads the room", with: "8.3",
      camera: [15.22, 1.45, 16.98], aim: [16.3, 1.0, 24.0], fov: 40, follow: { who: ["wife", "robot", "cat"] },
      technique: "wide",
      why: "From the south, wide enough for the evidence: her hand on his arm, he turns to her, and she looks up at the bare top of the tree, its empty high hooks, with the cat on the armchair at the left.",
      shows: ["wife", "robot"] },
    { id: "8b2", title: "the glittering paw", with: "8.5p",
      camera: [15.2, 1.9, 16.4], aim: [14.25, 0.62, 24.2], fov: 9,
      technique: "close-up",
      why: "Her look across, as what she sees: the cat on the armchair, close, his paw glittering; he follows her eyes down to his own paw, and is caught.",
      shows: ["cat"] },
    { id: "8b3", title: "the bolt", after: "8.5p",
      camera: [15.2, 1.45, 16.52], aim: [14.91, -0.14, 22.77], fov: 40, follow: { who: ["wife", "robot", "cat"] },
      technique: "wide",
      why: "Back to the wide: she steps toward the armchair, and the cat bolts off it before she gets there.",
      shows: ["wife", "robot", { what: "cat", until: { with: "8.6a" } }] },
    { id: "8c", title: "the cat out", with: "8.6a@west wall",
      camera: [15.4, 0.8, 18.47], aim: [13.57, 0.7, 20.01], fov: 40, follow: { who: ["cat"] },
      technique: "wide",
      why: "The bolt: along the west wall and out at the arch, gone in a blink.",
      shows: [{ what: "cat", until: { with: "8.6a@west wall", plus: 0.4 } }] },
    { id: "8c2", title: "the ear, and the slice", after: "8.6a",
      camera: [19.05, 1.45, 17.43], aim: [17.04, 1.3, 23.13], fov: 40, follow: { who: ["wife", "robot", "dog"] },
      technique: "medium",
      why: "Back to the corner, in close: she goes round in front of him to the dog, unhooks the green from his ear and gives him the slice; he gobbles it, and the husband looks at the dog, at her, and nods.",
      shows: ["wife", "robot", "dog"] },
    { id: "8d", title: "his first smile", with: "8.11",
      camera: [19.5, 1.65, 16.3], aim: [16.35, 1.0, 22.65], fov: 16,
      technique: "close-up",
      why: "Close on his face: the brows go soft and he smiles, his first smile in the card, held.",
      shows: ["robot"] },
    { id: "8d2", title: "the pet", with: "8.12",
      camera: [15.38, 1.45, 17.15], aim: [17.06, 1.02, 22.71], fov: 40, follow: { who: ["robot", "dog", "wife"] },
      technique: "two-shot",
      why: "From the south: he crouches and pets the dog, still smiling, and the dog licks his hand; she comes round behind them for the pink on his back.",
      shows: ["robot", "dog", "wife"] },
    { id: "8e", title: "the pink one", with: "8.14@south of him",
      camera: [19.5, 1.65, 16.3], aim: [15.66, 1.4, 22.69], fov: 36,
      technique: "close-up",
      why: "Close on his back: she lifts the pink one off the bolt where it has hung since the re-hang.",
      shows: ["robot", "wife", { what: "pink", until: { after: "8.14" } }] },
    { id: "8f", title: "hung high", with: "8.15",
      camera: [19.5, 1.45, 16.3], aim: [15.7, 1.1, 22.4], fov: 44.31, follow: { who: ["wife"] },
      technique: "medium",
      why: "At the tree, she hangs the pink one high on an empty hook, and the green beside it.",
      shows: ["wife", "pink", "green"] },
    { id: "8g", title: "the three by the tree", with: "8.16",
      camera: [19, 1.45, 17.65], aim: [17.96, 1.07, 23.54], fov: 40, follow: { who: ["wife", "robot", "dog"] },
      technique: "push-in",
      why: "She steps back beside him and the dog, and the camera pushes in on the three of them by the tree, the pink one hung high in the top spot above them: him, still smiling, the dog and her, left to right; held, then the title card.",
      shows: ["wife", "robot", "dog", "pink"] },
  ],
};
