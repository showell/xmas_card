// Scene 2: The doorway and the re-bag. He shoves the open tree at the door
// head on, and it jams and flings him; the penny drops; at the heap he
// switches his magnetism on for the shears; he bags it again and lets go
// for a thumbs-up before the knot, it sproings, the netting traps him and
// the dog bolts inside; he wriggles free, bags it from the trunk again,
// ties the knot first this time, and it slides through.
//
// Read it as scene1.js says. He drags and pulls the tree by its tip, with
// its base toward the door, and bags it from the base both times: netting
// slid on from the trunk folds the branches flat with the grain. The first
// try fails on haste, not physics.
"use strict";

Story.scenes[2] = {
  events: [
    { id: "2.1", name: "he shoves the tree at the door, base first", actor: "robot", after: "1.38",
      reason: "hasty: head on, without measuring",

      law: "drag", args: { holds: "tip", tree: "ahead" }, path: ["bag tip", "push spot"] },

    { id: "2.2", name: "the dog follows him to the house", actor: "dog", with: "2.1", plus: 0.5,
      reason: "loyal: near him",

      law: "trot", path: ["doorside"] },

    { id: "2.3", name: "he pushes the tree into the doorway, and it jams", actor: "robot", after: "2.1",
      reason: "hasty: in it goes",
      changes: ["tree: lying open -> jammed"],
      problem: "the open tree won't fit the door",
      story: true,

      length: 0.8 },

    { id: "2.4", name: "he shoves three times", actor: "robot", after: "2.3",
      reason: "hasty: harder",
      attempts: "the open tree won't fit the door",

      law: "tug", args: { n: 3 } },

    { id: "2.5", name: "the tree springs back", actor: "tree", after: "2.4",
      of: "2.4",

      law: "spring", args: { amount: 0.4 } },

    { id: "2.6", name: "he fumes and stomps", actor: "robot", after: "2.5",
      of: "2.5", does: "fumes",
      changes: ["robot mood: hasty -> frustrated"],
      story: true,

      length: 1.0 },

    { id: "2.7", name: "he backs up and charges", actor: "robot", after: "2.6",
      reason: "hasty: brute force",
      attempts: "the open tree won't fit the door",

      law: "seq", parts: [
        { law: "walk", path: ["charge spot"], args: { backward: true } },
        { law: "run", path: ["push spot"] },
        { length: 1.0 },
      ] },

    { id: "2.8", name: "the tree flings him flat", actor: "tree", after: "2.7",
      of: "2.7",
      changes: ["robot body: standing -> lying"],
      story: true,

      law: "fall", args: { who: "robot", back: 1.5, awayFrom: "doorstep" } },

    { id: "2.9", name: "the dog flinches", actor: "dog", with: "2.8", plus: 0.1,
      answers: "2.8",

      length: 0.5 },

    { id: "2.10", name: "he sits up", actor: "robot", after: "2.8",
      of: "2.8", does: "sits up",
      changes: ["robot body: lying -> sitting"],

      length: 1.0 },

    { id: "2.11", name: "he looks over his shoulder at the netting", actor: "robot", after: "2.10",
      reason: "resourceful: a look at what he has",
      changes: ["robot mood: frustrated -> resourceful"],
      story: true,

      length: 0.6 },

    { id: "2.12", name: "he looks at the stuck tree", actor: "robot", after: "2.11",
      reason: "resourceful: a look at what's wrong",

      length: 0.5 },

    // The idea is quick: a grunt and a think, and the bulb.
    { id: "2.13", name: "he grunts and thinks: wrapped, it would slide through", actor: "robot", after: "2.12",
      of: "2.12", does: "realizes",
      sounds: { start: "HMM" },
      story: true,

      length: 0.6 },

    { id: "2.14", name: "a light goes on over his head", actor: "robot", after: "2.13",
      of: "2.13", does: "light bulb",
      story: true,

      length: 0.5 },

    { id: "2.15", name: "he palms his face", actor: "robot", after: "2.14",
      of: "2.13", does: "palms face",
      story: true,

      length: 0.8 },

    { id: "2.16", name: "he goes to the heap of netting", actor: "robot", after: "2.15",
      reason: "hasty: the idea's good, so now",
      changes: [
        { change: "robot body: sitting -> standing", at: "start" },
        { change: "robot mood: resourceful -> hasty", at: "start" },
      ],

      law: "walk", path: ["by the heap"] },

    // The magnetism goes on here, where we see it: the shears 1.28 dropped
    // lie at his feet, and rather than bend for them he thumbs the slider on
    // his forearm. He never slides it back (4.7 sees it still lit).
    { id: "2.16a", name: "he thumbs the slider on his forearm, rather than bend for the shears", actor: "robot", after: "2.16",
      reason: "resourceful: his magnet can do the bending",
      changes: ["magnetism: off -> on"],
      story: true,

      length: 0.5 },

    { id: "2.16b", name: "the shears CLINK up off the lawn into his palm", actor: "shears", after: "2.16a",
      because: "magnetism: on",
      changes: ["shears: on the lawn -> in his hands"],
      sounds: { "#jump": "CLINK" },
      story: true, seen: "robot",

      law: "snap", args: { creep: 0.3 } },

    { id: "2.16c", name: "he drops them in his chest hatch, gathers up the netting, and goes back to the tree", actor: "robot", after: "2.16b",
      reason: "hasty: the shears stowed, the netting, and back to the job",
      changes: [
        { change: "shears: in his hands -> in his hatch", at: "start" },
        { change: "netting: heap -> in his hands", at: "start" },
      ],

      law: "seq", parts: [{ length: 0.6 }, { law: "walk", path: ["push spot"] }] },

    { id: "2.17", name: "he pulls the tree back from the door", actor: "robot", after: "2.16c",
      reason: "hasty: room to work",
      changes: [{ change: "tree: jammed -> lying open", at: "start" }],

      law: "drag", args: { holds: "tip", tree: "behind", backward: true }, from: "push spot", path: ["bag tip"] },

    { id: "2.18", name: "he bags it from the base, the trunk end", actor: "robot", after: "2.17",
      reason: "hasty: the netting on fast, from the trunk",
      changes: ["netting: in his hands -> half on, from the base", "tree: lying open -> half bagged"],

      law: "seq", parts: [{ law: "walk", path: ["bag base"] }, { length: 2.4 }] },

    { id: "2.19", name: "he lets go of the netting to give a thumbs-up, before he's tied the knot", actor: "robot", after: "2.18",
      reason: "hasty: counts it done before the knot",

      length: 0.6 },

    { id: "2.20", name: "the tree sproings open again, the netting untied", actor: "tree", after: "2.19", plus: 0.3,
      of: "2.19",
      changes: ["tree: half bagged -> lying open", "netting: half on, from the base -> flying"],
      story: true,

      law: "spring" },

    { id: "2.21", name: "the netting drops over him", actor: "netting", after: "2.20", plus: 0.2,
      of: "2.20",
      changes: ["netting: flying -> on him", "robot body: standing -> tangled"],
      problem: "tangled in the netting",
      story: true,

      law: "seq", parts: [{ law: "fall" }, { length: 0.3 }] },

    // A flight is a startle first (the check `startle`): he jumps on the
    // SPROING, ears back, and only then bolts.
    { id: "2.21s", name: "the dog jumps on the sproing, ears back", actor: "dog", with: "2.20",
      answers: "2.20",
      changes: [{ change: "dog attitude: watching -> startled", at: "start" }],

      length: 0.6 },

    { id: "2.22", name: "the dog bolts inside", actor: "dog", after: "2.21s",
      answers: "2.20",
      changes: ["dog place: outdoors -> in the hall -> in the living room", { change: "dog attitude: startled -> bolting -> frightened", at: "start" }],
      story: true, seen: "front door",

      law: "gallop", from: "doorside", path: ["doorstep", "hall", "arch", "rug"] },

    { id: "2.23", name: "he hops, twice, stiffly", actor: "robot", after: "2.21",
      reason: "hasty: hops for it",
      attempts: "tangled in the netting",

      law: "seq", parts: [{ law: "walk", path: ["hopped clear"] }, { length: 0.1 }] },

    { id: "2.24", name: "he topples over like a log", actor: "robot", after: "2.23",
      of: "2.23", does: "falls",
      changes: ["robot body: tangled -> lying", "robot mood: hasty -> frustrated"],
      story: true,

      law: "fall" },

    { id: "2.25", name: "he blinks", actor: "robot", after: "2.24",
      of: "2.24", does: "blinks",

      length: 0.8 },

    { id: "2.26", name: "he wriggles free", actor: "robot", after: "2.25",
      reason: "resourceful: inch by inch",
      changes: ["netting: on him -> heap", "robot body: lying -> sitting -> standing"],
      solves: "tangled in the netting",
      story: true,

      length: 2.2 },

    { id: "2.27", name: "he studies the tree", actor: "robot", after: "2.26",
      reason: "resourceful: works out what went wrong: the knot",
      changes: ["robot mood: frustrated -> resourceful"],

      length: 1.0 },

    { id: "2.28", name: "he bags it from the trunk again, holding the netting shut, the branches folding flat", actor: "robot", after: "2.27",
      reason: "resourceful: the same end, but he keeps hold of it this time",
      changes: ["netting: heap -> half on, from the base", "tree: lying open -> half bagged"],
      story: true,

      // The walk back from where his hops took him; the bagging is shorter by as much, so nothing after moves.
      law: "seq", parts: [{ law: "walk", path: ["bag base"] }, { length: 2.09 }] },

    { id: "2.29", name: "he ties the knot first, dusts his hands, and steps to the middle of the bundle", actor: "robot", after: "2.28",
      reason: "hasty: a quick knot, a dust of the hands, done",
      changes: [
        { change: "netting: half on, from the base -> on the tree, tied", at: "start" },
        { change: "tree: half bagged -> lying bagged", at: "start" },
        "robot mood: resourceful -> hasty",
      ],
      solves: "the open tree won't fit the door",
      story: true,

      law: "seq", parts: [{ length: 1.2 }, { law: "walk", path: ["west of the bag", "bag middle"] }] },

    { id: "2.30", name: "he carries it in, and it slides through", actor: "robot", after: "2.29",
      reason: "hasty: a brisk stride, straight through",
      changes: [{ change: "tree: lying bagged -> carried bagged", at: "start" }, "robot place: outdoors -> in the hall"],
      story: true,

      law: "carry", args: { holds: "middle", tree: "ahead" }, from: "bag middle", path: ["doorstep", "hall", "hall in"] },

    { id: "2.31", name: "he heels the door", actor: "robot", after: "2.30",
      reason: "hasty: arms full, a heel kick rather than set it down",
      acts: "front door", does: "heels",

      length: 0.4 },

    { id: "2.31a", name: "the front door swings shut", actor: "front door", after: "2.31",
      of: "2.31",
      changes: ["front door: open -> shut"],
      story: true,

      law: "swing", length: Story.frontDoorSwing },
  ],

  computed: { "flung": { at: "2.8" } },

  // Where scene 1 left everything this scene moves (the check carry-over).
  starts: {
    "tree": "lying open", "netting": "heap", "shears": "on the lawn", "magnetism": "off", "front door": "open",
    "robot place": "outdoors", "robot body": "standing", "robot mood": "hasty",
    "dog place": "outdoors", "dog attitude": "watching",
  },

  holds: [
    { with: "2.3", plus: 0.4, for: 1.2, rate: 0.5, why: "the jam" },
    { with: "2.6", for: 0.8, rate: 0, cam: { push: 0.025 }, why: "the fuming, held, before the charge (a small push: A's long lens is 30 m off)" },
    { after: "2.8", for: 0.8, rate: 0, why: "flat on his back" },
    { with: "2.15", for: 0.3, rate: 0, why: "the palm" },
    { with: "2.22@front door", for: 1.0, rate: 0.4, why: "the dog through the doorway" },
    { after: "2.21", for: 0.8, rate: 0, why: "trussed, one eye peeking" },
    { with: "2.30@front door", for: 1.2, rate: 0.5, why: "the bundle sliding through" },
    { with: "2.31a", for: 2.0, rate: 0.5, cam: { push: 0.15 }, why: "the door swinging shut on the snow (its two seconds, before the cut indoors)" },
    // The long walks, cut around (lane1-notes.md lists them): each skip
    // lands on a cut.
    { after: "1.38", skipTo: { with: "2.1@bag tip" }, why: "the drag across the lawn, cut: from the run back to the last stretch before the door" },
    { with: "2.16", plus: 0.5, skipTo: { after: "2.16" }, why: "the walk to the heap, cut: he sets off, then he is at it" },
    { with: "2.16b", for: 1.0, rate: 0.35, why: "the shears CLINK up into his palm: the insert, slowed so it reads" },
    { with: "2.16c", plus: 0.5, skipTo: { after: "2.16c" }, why: "the walk back, cut: from the netting in his arms to the tree" },
    { with: "2.26", plus: 1.4, skipTo: { after: "2.26" }, why: "the wriggle's end, cut: from the wriggling to him up and studying the tree" },
    { with: "2.28", plus: 2.2, skipTo: { after: "2.28" }, why: "the second bagging's middle, cut: from the netting going on to the knot" },
    { with: "2.29@west of the bag", skipTo: { after: "2.29" }, why: "the step to the bundle's middle, cut: from the dusted hands to the carry" },
  ],

  shots: [
    { id: "2a", title: "to the door", with: "2.1@bag tip",
      camera: [20, 1.35, 11.48], aim: [13.34, 0.98, 14.86], fov: 56.87, follow: { who: ["robot", "dog"] },
      technique: "wide",
      why: "The last of the drag up to the door, the dog sitting by the house.",
      shows: ["robot", "tree", "front door", "dog"] },
    { id: "2a2", title: "the jam", with: "2.3",
      camera: [12.1, 1.35, 9.88], aim: [12.9, 1.0, 15.2], fov: 40, follow: { who: ["robot", "dog"] },
      technique: "medium",
      why: "Square on to the door from across the street, on a long lens: the open branches catch on both jambs, his hands on the trunk; each SHOVE, the spring back, the steam and the stomp, the dog by the step.",
      shows: ["robot", "tree", "dog"] },
    { id: "2a3", title: "the charge", with: "2.7",
      camera: [20, 1.35, 11.44], aim: [12.5, 1.04, 13.51], fov: 51.48, follow: { who: ["robot", "dog"] },
      technique: "wide",
      why: "Side on for the run-up: he backs off, charges, and the tree flings him flat; the dog flinches by the step.",
      shows: ["robot", "tree", "dog"] },
    { id: "2b", title: "the penny drops", with: "2.10",
      camera: [16.62, 1.35, 6.09], aim: [12.42, 0.14, 12.95], fov: 40, follow: { who: ["robot"] },
      technique: "wide",
      why: "He and the heap he looks at are both in frame, so the look reads; the slow push in on him carries the idea and the palm (the dog sits off to the right, by the step).",
      shows: ["robot", "tree"] },
    { id: "2c", title: "the slider, the shears and the netting", after: "2.16",
      camera: [6.99, 1.35, 4.32], aim: [7.36, 0.78, 11.88], fov: 40, follow: { who: ["robot"] },
      technique: "insert",
      why: "At the heap he thumbs the slider on his forearm, the shears CLINK up into his palm, and he gathers the netting: the walks there and back are cut.",
      shows: ["robot", "netting"] },
    { id: "2d", title: "the re-bag", with: "2.17",
      camera: [20, 1.35, 11.42], aim: [12.33, 1.2, 12.85], fov: 68.67, follow: { who: ["robot", "dog"] },
      technique: "wide",
      why: "The re-bag from the trunk, the thumbs-up before the knot, the sproing, the dog's bolt in through the open door, the net over him, in one frame.",
      shows: ["robot", "tree", "netting", "front door", { what: "dog", until: { with: "2.22@front door" } }] },
    { id: "2e", title: "tangled", with: "2.23",
      camera: [20, 1.35, 11.44], aim: [12.99, 1.44, 14.83], fov: 40.41, follow: { who: ["robot"] },
      technique: "medium",
      why: "The dog has gone in (2d showed it); only he is left, so in from 2d's wide on him trussed: his two stiff hops take him clear of the open tree, so the topple, the blink and the wriggle play in the open, the tree beyond him.",
      shows: ["robot", "netting"] },
    { id: "2f", title: "the smart way", with: "2.27",
      camera: [20, 1.35, 11.46], aim: [13.01, 0.77, 14.31], fov: 40.11, follow: { who: ["robot"] },
      technique: "wide",
      why: "The same view as the first try: he studies the tree and bags it again from the trunk, holding it shut.",
      shows: ["robot", "netting", "front door"] },
    { id: "2g", title: "the knot first", with: "2.29",
      camera: [10.84, 1.35, 6.45], aim: [12.2, 0.6, 13.0], fov: 40, follow: { who: ["robot"] },
      technique: "medium",
      why: "From across the street on the long lens, as at the jam: the knot tied first and the dust of the hands, against the thumbs-up of the first try.",
      shows: ["robot", "tree"] },
    { id: "2h", title: "in with ease", with: "2.30",
      camera: [14.73, 1.35, 10.29], aim: [13.43, 0.9, 12.75], fov: 40, follow: { who: ["robot"] },
      technique: "wide",
      why: "The bundle slides through; his heel; the door swings shut on the snow.",
      shows: [{ what: "front door", from: { with: "2.31a" } }, { what: "robot", until: { with: "2.31a" } }, { what: "tree", until: { with: "2.31a" } }] },
  ],
};
