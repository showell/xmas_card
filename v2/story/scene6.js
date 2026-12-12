// Scene 6: The turkey and the cat's mischief. She opens the oven (BANG)
// and stands back with the mitts held out; he barges past them and grabs
// the pan bare-handed: HNNG! OW! HNNG! OW! She calmly pulls the mitts onto
// his hands; HNNG! HNNNG! He lifts it out and carries it to the counter
// with exaggerated care; she shuts the oven (BANG); he sets it down
// without a sound, and she carves the first slice. Meanwhile, in the
// living room, the cat crosses to the tree and climbs, and every swipe
// goes with a kitchen noise: the gold on the second OW (his paw comes away
// glittery), the silver and the white and the red on the HNNGs. The dog
// pads over to the shards, whines toward the kitchen, and backs off to
// his rug to cower; at the
// last BANG his head turns, and the cat drops the green onto his ear.
//
// Read it as scene1.js says. A swipe (`does: "swipes"`) goes `with` a
// kitchen noise: a mark with a sound (the check `cover`).
"use strict";

Story.scenes[6] = {
  events: [
    { id: "6.1", name: "his wife opens the oven", actor: "wife", after: "5.13",
      reason: "sensible: opens it for him and stands back, mitts ready",
      acts: "oven door", does: "opens",
      changes: ["wife doing: at the oven -> helping"],

      length: 0.2 },

    { id: "6.1a", name: "the oven door drops open", actor: "oven door", after: "6.1",
      of: "6.1",
      changes: ["oven door: shut -> open"],
      sounds: { "#bang": "BANG" },
      story: true,

      law: "swing", length: 0.6 },

    { id: "6.1b", name: "she stands back from the oven, the mitts still on", actor: "wife", with: "6.1a",
      reason: "sensible: room for him at the oven, and the mitts ready",

      law: "walk", path: ["oven side"] },

    { id: "6.2", name: "the cat rises and stretches", actor: "cat", with: "6.1a#bang",
      reason: "cunning: the bang means they're busy at the oven",
      story: true,

      length: 1.0 },

    { id: "6.3", name: "he barges past her mitts and grabs the pan bare-handed", actor: "robot", after: "6.1a", plus: 0.2,
      reason: "hasty: barges past her mitts",
      changes: ["turkey: done -> in the oven, gripped"],
      problem: "the pan is hot",
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["heave"] }, { length: 0.4 }] },

    { id: "6.4", name: "he strains, steam venting from his head", actor: "robot", after: "6.3",
      reason: "hasty: won't let go",
      changes: [{ change: "robot mood: hasty -> frustrated", at: "#pull2" }],
      attempts: "the pan is hot",
      sounds: { "#pull1": "HNNG!", "#pull2": "OW!", "#pull3": "HNNG!", "#pull4": "OW!" },
      story: true,

      law: "tug", args: { n: 4 } },

    { id: "6.5", name: "the dog sniffs toward the kitchen", actor: "dog", with: "6.1a#bang", plus: 0.5,
      reason: "friendly: the turkey's smell reaches the room",
      sounds: { start: "sniff sniff" },
      glance: "oven door",

      length: 2.0, layer: "head" },

    // The cat crosses to the tree and climbs.
    { id: "6.6", name: "the cat leaps off the armchair", actor: "cat", after: "6.2",
      reason: "mischievous: the tree he's watched being dressed all afternoon",
      changes: ["cat place: armchair -> floor"],

      law: "leap", path: ["off the chair"], args: { up: 0.45 } },

    { id: "6.6a", name: "the cat crosses the room", actor: "cat", after: "6.6",
      reason: "mischievous: straight for the tree",

      law: "gallop", path: ["in front of the rug", "tree foot"] },

    { id: "6.6b", name: "the cat leaps into the tree", actor: "cat", after: "6.6a",
      reason: "mischievous: up onto a low branch",
      changes: ["cat place: floor -> in the tree"],

      law: "leap", path: ["branch"], args: { down: 0.8 } },

    { id: "6.6c", name: "the cat climbs among the high ornaments", actor: "cat", after: "6.6b",
      reason: "cunning: up where the high ones hang",

      law: "climb", args: { from: 0.8, to: 1.4 } },

    { id: "6.7", name: "the cat swipes the gold one, on the yelp; his paw comes away glittery", actor: "cat", with: "6.4#pull4",
      reason: "cunning: under cover of the yelp",
      does: "swipes",
      changes: ["gold: hung high -> falling -> smashed", { change: "cat paw: clean -> glittery", at: "start" }],
      story: true,

      length: 0.6 },

    { id: "6.8", name: "the dog pads over to the shards", actor: "dog", after: "6.7", plus: 0.3,
      reason: "friendly: a little oblivious: what fell?",
      changes: ["dog attitude: watching -> curious"],

      law: "trot", path: ["under the tree"] },

    // The mitts: only after his first OW does she offer them, calmly.
    { id: "6.4a", name: "on his first OW she calmly slips off the mitts and holds them out to him", actor: "wife", with: "6.4#pull2", plus: 0.3,
      answers: "6.4",
      changes: [{ change: "mitts: on her hands -> in her hands", at: "start" }],
      story: true,

      length: 1.4 },

    { id: "6.9", name: "she calmly pulls the mitts onto his hands", actor: "wife", after: "6.4a",
      reason: "sensible: mitts for anything hot",
      changes: ["mitts: in her hands -> on his hands"],
      solves: "the pan is hot",
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["mitt spot"] }, { length: 1.0 }, { law: "walk", path: ["oven side"], args: { backward: true } }] },

    { id: "6.10", name: "he lifts with the mitts", actor: "robot", after: "6.9",
      reason: "resourceful: a proper grip, his weight behind it",
      changes: [{ change: "robot mood: frustrated -> resourceful", at: "start" }],
      sounds: { "#pull1": "HNNG!", "#pull2": "HNNNG!" },

      law: "tug", args: { n: 2 } },

    { id: "6.11", name: "the cat swipes the silver one, on the grunt", actor: "cat", with: "6.10#pull1",
      reason: "cunning: under cover of the grunt",
      does: "swipes",
      changes: ["silver: hung high -> falling -> smashed"],

      length: 0.6 },

    { id: "6.11a", name: "the dog flinches", actor: "dog", with: "6.11", plus: 0.1,
      answers: "6.11",
      changes: ["dog attitude: curious -> flinching"],

      length: 0.5 },

    { id: "6.12", name: "the cat swipes the white one and the red one", actor: "cat", with: "6.10#pull2",
      reason: "cunning: two on the bigger grunt",
      does: "swipes",
      changes: ["white: hung high -> falling -> smashed", "red: hung high -> falling -> smashed"],

      length: 0.6 },

    { id: "6.12a", name: "the dog whines toward the kitchen; nobody comes", actor: "dog", after: "6.12",
      reason: "loyal: goes for help",
      changes: ["dog attitude: flinching -> pleading"],
      glance: "oven door",
      story: true,

      length: 1.6 },

    { id: "6.13", name: "he lifts the turkey out, steady, both mitts", actor: "robot", after: "6.10",
      reason: "resourceful: steady, both mitts",
      changes: ["turkey: in the oven, gripped -> in his mitts"],
      problem: "the turkey is heavy",
      story: true,

      length: 1.0 },

    { id: "6.13a", name: "the dog backs away from the falling ornaments to the edge of his rug, his safe place, and cowers there, ears flat", actor: "dog", after: "6.12a",
      answers: "6.12",
      changes: ["dog attitude: pleading -> cowering"],

      law: "trot", path: ["rug east edge"] },

    { id: "6.13b", name: "the cat creeps out along the branch over the rug, looks straight down at the dog, and waits", actor: "cat", after: "6.12",
      reason: "cunning: the carry is quiet, so he waits for the next bang",

      law: "seq", parts: [{ law: "tiptoe", path: ["branch tip"] }, { length: 1.0 }] },

    { id: "6.14", name: "he carries it to the counter with exaggerated care, tiny placed steps, eyes on the pan", actor: "robot", after: "6.13",
      reason: "resourceful: slow, every step placed",
      story: true,

      law: "tiptoe", path: ["counter"] },

    { id: "6.15", name: "she shuts the oven", actor: "wife", after: "6.13", plus: 0.3,
      reason: "sensible: the heat in the oven, not the kitchen",
      acts: "oven door", does: "shuts",

      length: 0.2 },

    { id: "6.15a", name: "the oven door bangs shut", actor: "oven door", after: "6.15",
      of: "6.15",
      changes: ["oven door: open -> shut"],
      sounds: { "#bang": "BANG" },

      law: "swing", length: 0.5 },

    { id: "6.15b", name: "the dog's head turns to the kitchen at the bang", actor: "dog", with: "6.15a#bang",
      answers: "6.15a",
      glance: "oven door",

      length: 0.6, layer: "head" },

    { id: "6.16", name: "the cat nudges the last one off, straight down onto the dog's ear", actor: "cat", with: "6.15a#bang",
      reason: "cunning: the bang turns the dog's head away, and he's right below",
      does: "swipes",
      changes: ["green: hung high -> falling -> on the dog's ear"],
      story: true,

      length: 0.5 },

    { id: "6.17", name: "the dog cringes, the ornament hooked on his ear", actor: "dog", with: "6.16", plus: 0.4,
      answers: "6.16",
      story: true,

      length: 1.2, layer: "head" },

    { id: "6.18", name: "the cat climbs to the treetop and sits, smug: chin up, a flick of the tail, never a smile", actor: "cat", after: "6.16",
      reason: "mischievous: the top of the tree, for the view",
      changes: [{ change: "cat place: in the tree -> treetop", at: 0.6 }, "cat attitude: scheming -> pleased"],
      story: true,

      law: "seq", parts: [{ law: "tiptoe", path: ["branch"] }, { law: "climb", args: { from: 1.4, to: 2.0 } }] },

    { id: "6.19", name: "the tree sways under him, and the books hold", actor: "tree", with: "6.18",
      of: "6.18",

      law: "swing", length: 1.0 },

    { id: "6.20", name: "he sets the turkey down without a sound; a satisfied nod", actor: "robot", after: "6.14",
      reason: "hasty: pleased with himself",
      changes: ["turkey: in his mitts -> on the counter", "mitts: on his hands -> on the counter", "robot mood: resourceful -> hasty"],
      solves: "the turkey is heavy",
      story: true,

      length: 0.8 },

    { id: "6.21", name: "she carves the first slice", actor: "wife", after: "6.20",
      reason: "sensible: it's out, so carve while it rests",
      changes: ["turkey: on the counter -> carved", { change: "wife doing: helping -> carving", at: "start" }],

      law: "seq", parts: [{ law: "walk", path: ["counter west"] }, { length: 2.0 }] },
  ],

  starts: {
    "robot mood": "hasty", "turkey": "done", "mitts": "on her hands", "oven door": "shut", "wife doing": "at the oven",
    "cat place": "armchair", "cat attitude": "scheming", "cat paw": "clean", "dog attitude": "watching",
    "gold": "hung high", "silver": "hung high", "white": "hung high", "red": "hung high", "green": "hung high",
  },

  holds: [
    { with: "6.4#pull2", for: 0.8, rate: 0.5, why: "the first OW and the steam" },
    { with: "6.4a", plus: 0.2, for: 0.8, rate: 0.5, why: "the mitts held out, calmly" },
    { with: "6.9", for: 1.0, rate: 0.5, why: "the mitts handed over, calmly" },
    { with: "6.16", plus: 0.4, for: 1.2, rate: 0.4, why: "the aimed drop onto the dog's ear" },
    { after: "6.18", for: 1.0, rate: 0, cam: { push: 0.05 }, why: "the treetop: who did it, who'll be blamed" },
    { after: "6.20", for: 0.6, rate: 0, why: "down without a sound" },
  ],

  // The split's right pane is D in the corner, on a long lens: the tree,
  // the cat and the dog large enough to read. For the aimed drop the
  // living room takes most of the frame and the kitchen narrows to the
  // oven door, whose BANG covers it.
  shots: [
    // The hall walk is skipped (5.13@arch to the kitchen door): he comes
    // in at the right of the kitchen pane, as he went out at the left of
    // the living room's. F pans onto the oven and the counter.
    { id: "6a", title: "the hot pan, the cat", with: "5.13@arch",
      technique: "split-screen",
      why: "The cause and the cover side by side: the oven's BANG and the grab at the left; the cat rising and crossing to the tree at the right.",
      panes: [
        { name: "kitchen", camera: [11.22, 1.45, 20.8], aim: [9.49, 0.9, 25.2], fov: 73.82, follow: { who: ["robot", "wife"] }, at: [0, 0.5],
          shows: [{ what: "robot", from: { after: "5.13" } }, "wife", "oven door"] },
        { name: "living room", camera: [17.57, 0.8, 19.75], aim: [14.66, 1.28, 23.93], fov: 40, follow: { who: ["dog", "cat"] }, at: [0.5, 1],
          shows: ["dog", "cat"] },
      ] },
    // In tight on the oven as he grabs the pan (6.6b is a hair after he
    // reaches it): the grab, the OW, and only then her mitts held out.
    { id: "6b", title: "the mischief", with: "6.6b",
      technique: "split-screen",
      why: "Tight on the oven at the left: he grabs the hot pan bare-handed, OW!, and only then she calmly slips off her mitts and holds them out. Close on the tree at the right for the swipes, each on a kitchen noise: the cat climbs in, the dog pads over to the shards, flinches and whines.",
      panes: [
        { name: "kitchen", camera: [11.24, 1.45, 20.8], aim: [8.2, 0.9, 24.45], fov: 61.09, follow: { who: ["robot", "wife"] }, at: [0, 0.5],
          shows: ["robot", "wife"] },
        { name: "living room", camera: [19.08, 0.8, 17.75], aim: [17.6, 1.65, 23.84], fov: 40, follow: { who: ["dog", "cat"] }, at: [0.5, 1],
          shows: ["dog", "cat", "tree"] },
      ] },
    { id: "6b2", title: "the aimed drop", with: "6.13b",
      technique: "box-in-box",
      why: "The living room takes most of the frame: the cat creeps out along the branch over the dog and waits; at the left, narrow, she shuts the oven, and on its BANG the green drops onto the dog's ear; the cat climbs to the top, smug.",
      panes: [
        { name: "kitchen", camera: [10.55, 1.45, 22.8], aim: [9.71, 0.8, 25.28], fov: 40, follow: { who: ["robot"] }, at: [0, 0.3],
          shows: ["robot"] },
        { name: "living room", camera: [18.74, 0.8, 19], aim: [17.43, 1.53, 23.68], fov: 40, follow: { who: ["dog", "cat"] }, at: [0.3, 1],
          shows: ["dog", "cat"] },
      ] },
    { id: "6c", title: "down without a sound, and out", with: "6.20",
      technique: "split-screen",
      why: "He sets the pan down without a sound and gives his nod, and she starts to carve; at the right the cat sits smug on the treetop over the dog.",
      panes: [
        { name: "kitchen", camera: [11.18, 1.45, 20.8], aim: [10.01, 0.9, 25.37], fov: 77.4, follow: { who: ["robot", "wife"] }, at: [0, 0.5],
          shows: ["robot", "wife"] },
        { name: "living room", camera: [18.49, 0.8, 19.41], aim: [15.64, 1.36, 23.26], fov: 40, follow: { who: ["dog", "cat"] }, at: [0.5, 1],
          shows: ["dog", "cat"] },
      ] },
  ],
};
