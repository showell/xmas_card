// Scene 1: Outdoors. The husband, a robot, comes home with the tree; the
// dog comes out to meet him; he unwraps it on the lawn, too early, and it
// springs open and bowls him over; he opens the front door and runs back
// for it.
//
// How to read an event: its number and what happens; who does it; when
// ("after" the event named ends, "with" it as it starts, "plus" seconds
// later; "#pull2" is the second pull of a tug, "@hall" the moment a path
// passes the hall); why (a choice from the actor's trait, a reply to
// someone else, or a consequence of something earlier); what changes
// state. Below a blank line in each event: how it moves and how long it
// takes, for the engine. Times are worked out from these; none is written.
// Where this departs from story-plan.md, v2/docs/lane1-notes.md says why.
"use strict";

Story.scenes[1] = {
  events: [
    { id: "1.1", name: "the truck pulls in", actor: "robot", at: 0,
      reason: "hasty: home with the tree",
      changes: ["truck: driving -> parked"],

      law: "drive", length: 3.2 },

    { id: "1.2", name: "the dog barks behind the door", actor: "dog", with: "1.1", plus: 2.0,
      reason: "friendly: he knows the truck",
      changes: ["dog attitude: alert -> eager"],
      heard: "behind the shut door",

      length: 0.8, layer: "voice" },

    { id: "1.3", name: "his wife opens the door", actor: "wife", after: "1.2",
      reason: "sensible: lets the dog out rather than have him scratch the door",
      acts: "front door", does: "opens",
      changes: ["wife doing: cooking -> at the door"],

      length: 0.2 },

    { id: "1.3a", name: "the front door swings open", actor: "front door", after: "1.3",
      of: "1.3",
      changes: ["front door: shut -> open"],
      story: true,

      law: "swing", length: Story.frontDoorSwing },

    { id: "1.4", name: "he gets out of the truck", actor: "robot", after: "1.1", plus: 0.1,
      reason: "hasty: out before the engine's settled",
      changes: ["robot place: in the cab -> outdoors"],

      law: "seq", parts: [{ length: 0.6 }, { law: "walk", path: ["cab door"] }] },

    { id: "1.5", name: "the dog trots out", actor: "dog", after: "1.3a",
      reason: "friendly: out to meet him",
      changes: ["dog place: in the hall -> outdoors"],
      story: true,

      law: "trot", from: "hall", path: ["path"] },

    { id: "1.6", name: "his wife waves to him across the lawn", actor: "wife", after: "1.4", plus: 0.5,
      answers: "1.4",

      law: "seq", parts: [{ law: "walk", path: ["threshold"] }, { length: 0.6 }] },

    { id: "1.6a", name: "his wife shivers in the open doorway", actor: "wife", after: "1.6",
      because: "front door: open", does: "shivers",

      length: 0.5 },

    { id: "1.7", name: "his wife shuts the door", actor: "wife", after: "1.6a",
      reason: "sensible: it's snowing",
      acts: "front door", does: "shuts",

      law: "seq", parts: [{ law: "walk", path: ["door east"] }, { length: 0.2 }] },

    { id: "1.7a", name: "the front door swings shut", actor: "front door", after: "1.7",
      of: "1.7",
      changes: ["front door: open -> shut"],
      story: true,

      law: "swing", length: Story.frontDoorSwing },

    { id: "1.7b", name: "his wife goes back to her cooking", actor: "wife", after: "1.7a",
      reason: "sensible: dinner",
      changes: ["wife place: in the hall -> in the kitchen", "wife doing: at the door -> cooking"],
      offscreen: "behind the shut door",

      law: "walk", from: "door east", path: ["kitchen door", "fridge"] },

    { id: "1.8", name: "he slides the bundle out of the truck", actor: "robot", after: "1.4",
      reason: "hasty: straight to the job",
      changes: ["tree: in the truck -> carried bagged"],

      law: "seq", parts: [{ law: "walk", path: ["truck corner", "tailgate"] }, { length: 1.2 }] },

    { id: "1.9", name: "he carries the bundle toward the house", actor: "robot", after: "1.8",
      reason: "hasty: a brisk, purposeful stride for the house, grunting under the load",

      law: "carry", args: { holds: "middle", tree: "ahead" }, from: "tailgate", path: ["path"], until: { with: "1.11" } },

    { id: "1.10", name: "the dog bounds to meet him", actor: "dog", with: "1.9", plus: 1.55,
      reason: "friendly: to meet him, right up to him",
      story: true,

      law: "gallop", from: "path", path: ["greet"] },

    { id: "1.11", name: "he sees the dog", actor: "robot", after: "1.10",
      answers: "1.10",

      length: 0.5 },

    { id: "1.12", name: "he sets the bundle down", actor: "robot", after: "1.11",
      reason: "hasty: drops it where he stands, well short of the door",
      changes: ["tree: carried bagged -> lying bagged"],
      story: true,

      length: 0.8 },

    { id: "1.13", name: "he crouches and pats the dog", actor: "robot", after: "1.12",
      answers: "1.10",
      changes: ["robot body: standing -> crouched -> standing"],
      story: true,

      length: 1.8 },

    { id: "1.14", name: "the dog wags", actor: "dog", with: "1.13",
      answers: "1.13",

      law: "ongoing", until: { after: "1.13" } },

    { id: "1.15", name: "the dog goes off a few paces to watch", actor: "dog", after: "1.13",
      reason: "loyal: near him, out of his way",
      changes: ["dog attitude: eager -> watching"],

      law: "gallop", path: ["watch"] },

    { id: "1.16", name: "he tugs at the netting", actor: "robot", after: "1.15",
      reason: "hasty: unwraps it here on the lawn, too early",
      problem: "the knot",
      story: true,

      law: "tug", args: { n: 3 } },

    { id: "1.17", name: "the dog tilts his head", actor: "dog", with: "1.16#pull2",
      answers: "1.16",

      length: 1.2, layer: "head" },

    { id: "1.18", name: "he takes scissors from the hatch in his chest", actor: "robot", after: "1.16",
      reason: "hasty: the nearest tool",
      changes: ["scissors: in the hatch -> in his hand"],

      length: 1.0 },

    { id: "1.19", name: "the dog's ears go up", actor: "dog", with: "1.18", plus: 0.3,
      answers: "1.18",

      length: 0.6, layer: "head" },

    { id: "1.20", name: "he snips twice, and nothing cuts", actor: "robot", after: "1.18",
      reason: "hasty: snips at it",
      attempts: "the knot",

      law: "tug", args: { n: 2 } },

    { id: "1.21", name: "he lets off steam", actor: "robot", after: "1.20",
      of: "1.20", does: "fumes",
      changes: ["robot mood: hasty -> frustrated"],
      story: true,

      length: 0.7 },

    { id: "1.22", name: "the dog worries", actor: "dog", with: "1.21", plus: 0.2,
      answers: "1.21",
      story: true,

      length: 1.6 },

    { id: "1.23", name: "he snips hard, and the blades bend", actor: "robot", after: "1.21",
      reason: "hasty: harder, not smarter",
      changes: ["scissors: in his hand -> bent"],
      attempts: "the knot",
      story: true,

      law: "tug", args: { n: 3 } },

    { id: "1.24", name: "he tosses the scissors over his shoulder", actor: "robot", after: "1.23",
      reason: "hasty: tosses them over his shoulder",
      changes: ["scissors: bent -> on the lawn"],

      length: 0.6 },

    { id: "1.25", name: "he stops and thinks of the shears in the truck", actor: "robot", after: "1.24",
      reason: "resourceful: the pruning shears in the truck bed",
      changes: ["robot mood: frustrated -> resourceful"],

      length: 0.9 },

    { id: "1.26", name: "he fetches the shears", actor: "robot", after: "1.25",
      reason: "resourceful: the right tool",
      changes: [{ change: "shears: in the truck bed -> in his hands", at: "@tailgate" }],

      law: "walk", path: ["tailgate", "snip spot"] },

    { id: "1.27", name: "the dog's head follows him", actor: "dog", with: "1.26",
      answers: "1.26",

      law: "ongoing", until: { after: "1.26" }, layer: "head" },

    { id: "1.28", name: "he snips the netting with the shears", actor: "robot", after: "1.26",
      reason: "resourceful: the right tool for the knot",
      changes: ["netting: tight on the tree -> heap", "shears: in his hands -> on the lawn"],
      solves: "the knot",
      story: true,

      length: 0.5 },

    { id: "1.29", name: "the tree springs open", actor: "tree", after: "1.28", plus: 0.1,
      of: "1.28",
      changes: ["tree: lying bagged -> lying open"],
      story: true,

      law: "spring" },

    { id: "1.30", name: "the tree bowls him over", actor: "robot", with: "1.29",
      of: "1.29", does: "falls",
      changes: ["robot body: standing -> lying", "robot mood: resourceful -> hasty"],
      story: true,

      law: "fall", args: { back: 1.0, toward: "bowled" } },

    { id: "1.31", name: "the dog jumps up, startled", actor: "dog", with: "1.29", plus: 0.15,
      answers: "1.29",
      changes: ["dog attitude: watching -> startled"],
      story: true,

      length: 0.6 },

    { id: "1.32", name: "the dog stays", actor: "dog", after: "1.31",
      reason: "loyal: he stays by him",
      changes: ["dog attitude: startled -> watching"],

      length: 0.8 },

    { id: "1.33", name: "he sits up, dazed, under stars", actor: "robot", after: "1.30",
      of: "1.30", does: "sits up",
      changes: ["robot body: lying -> sitting"],
      story: true,

      length: 1.4 },

    { id: "1.34", name: "he looks up at how big the tree is now", actor: "robot", after: "1.33",
      of: "1.29", does: "gapes",
      story: true,

      length: 0.8 },

    { id: "1.35", name: "he looks at the house, and gets up", actor: "robot", after: "1.34",
      reason: "hasty: next, the door",
      changes: ["robot body: sitting -> standing"],
      problem: "the door is shut",

      length: 0.6 },

    { id: "1.36", name: "he runs to the front door", actor: "robot", after: "1.35",
      reason: "hasty: a straight run",

      law: "run", path: ["doorstep"] },

    { id: "1.37", name: "he shoves the door", actor: "robot", after: "1.36",
      reason: "hasty: a shove",
      acts: "front door", does: "shoves",

      length: 0.3 },

    { id: "1.37a", name: "the front door swings open", actor: "front door", after: "1.37",
      of: "1.37",
      changes: ["front door: shut -> open"],
      solves: "the door is shut",
      story: true,

      law: "swing", length: Story.frontDoorSwing },

    { id: "1.38", name: "he runs back for the tree", actor: "robot", after: "1.37a",
      reason: "hasty: leaves the door wide open behind him",

      law: "run", path: [{ at: "1.9", point: "tip" }] },

    { id: "1.39", name: "the dog watches him go to the door and back", actor: "dog", with: "1.36",
      answers: "1.36",

      law: "ongoing", until: { after: "1.38" }, layer: "head" },
  ],

  // Places a law works out: where the carry stopped is where the bundle lies.
  computed: { "lawn spot": { at: "1.9" } },

  // Holds (story-plan.md section 8): `for` movie seconds, the story at `rate`.
  holds: [
    { with: "1.5", for: 1.0, rate: 0.5, why: "the dog out of the door, in the narrowed wide" },
    // The carry's middle, cut: from his first strides to the dog bounding up.
    { with: "1.9", plus: 1.2, skipTo: { after: "1.9" }, why: "the carry's middle, cut: from his first strides with the bundle to the dog right up to him" },
    { with: "1.13", plus: 0.4, for: 1.0, rate: 0.5, why: "the pat" },
    { with: "1.21", for: 1.2, rate: 0.3, cam: { push: 0.06 }, why: "the first puff, and the dog's worry" },
    { after: "1.23", for: 0.9, rate: 0, why: "the bent blades" },
    { after: "1.29", for: 1.0, rate: 0, why: "the open tree" },
    { with: "1.33", for: 1.4, rate: 0.4, cam: { push: 0.06 }, why: "dazed under the stars" },
    // The shears: the walk to the truck and back is cut around, not shown.
    { with: "1.26", plus: 0.5, skipTo: { with: "1.26@tailgate" }, why: "the walk to the truck, cut: we see him set off, then the shears in his hand" },
    { with: "1.26@tailgate", for: 1.4, rate: 0.35, why: "the shears in his hand: the insert, slowed so it reads" },
    { with: "1.26@tailgate", plus: 0.5, skipTo: { after: "1.26" }, why: "the walk back, cut: from the shears in his hand to the snip" },
  ],

  // The shots (story-plan.md section 7): each places its own camera (aim
  // and lens), free and invisible; `follow` pans slowly after whoever acts.
  // The scene is covered from the south and east of the lawn, so the robot
  // is always left of the dog.
  shots: [
    { id: "1a", title: "the street", with: "1.1",
      camera: [6.0, 5.6, -15.8], aim: [4.0, 1.0, 12.0], fov: 30, follow: { who: ["robot"], lag: 1.5 },
      technique: "establishing",
      why: "Opens the place from across the street, the house behind: the camera pans with the truck as it pulls in and parks.",
      shows: [{ what: "truck", from: { after: "1.1" } }] },
    // Both halves of the scene at once, the truck at the left (west) and the
    // door at the right: he gets out and slides the bundle out while she
    // opens the door, the dog trots out, she waves, shivers and shuts it;
    // then the truck's half grows to the whole frame as he sets off.
    { id: "1a2", title: "the truck and the door", with: "1.3a",
      technique: "split-screen",
      why: "He and she are ten metres apart, too far for one frame that reads: each half holds its own, and she waves across the rule to him.",
      closes: { after: "1.7a", plus: 1.2, over: 0.6, to: 0 },
      panes: [
        { name: "the truck", camera: [9.36, 1.35, 5.31], aim: [3.5, 0.9, 10.5], fov: 24, follow: { who: ["robot"] }, at: [0, 0.5],
          shows: ["robot"] },
        { name: "the door", camera: [11.6, 1.6, 10.0], aim: [12.6, 0.8, 15.0], fov: 24, follow: { who: ["wife", "dog"] }, at: [0.5, 1],
          shows: ["front door", { what: "wife", from: { after: "1.3a" }, until: { with: "1.7" } }, { what: "dog", from: { after: "1.3a" }, until: { with: "1.7" } }] },
      ] },
    { id: "1b", title: "the greeting", with: "1.11",
      camera: [12.52, 1.35, 8.98], aim: [7.02, 0.63, 11.64], fov: 40, follow: { who: ["robot", "dog"] },
      technique: "two-shot",
      why: "Close on the two of them: the set-down, and he crouches and pats the dog, who has bounded right up to him; the dog bounds off a few paces to watch.",
      shows: ["robot", "tree", { what: "dog", until: { with: "1.15" } }] },
    { id: "1b2", title: "the knot", with: "1.16",
      camera: [7.2, 1.35, 4.2], aim: [8.0, 0.6, 12.0], fov: 40, follow: { who: ["robot", "dog"] },
      technique: "two-shot",
      why: "From the street side, him at the knot and the dog watching beside him: the tugs, the scissors out of his chest hatch, the snips that cut nothing.",
      shows: ["robot", "tree", "dog"] },
    { id: "1b3", title: "the steam and the bend", with: "1.21",
      camera: [16.12, 1.35, 7.17], aim: [7.16, -0.15, 11.74], fov: 40, follow: { who: ["robot", "dog"] },
      technique: "two-shot",
      why: "Back to the lawn with the dog in frame as witness: the steam, the dog's worry, the hard snip, the bent blades, and the toss over his shoulder.",
      shows: ["robot", "dog", "tree"] },
    { id: "1c", title: "he thinks of the shears", with: "1.25",
      camera: [7.52, 1.35, 2.03], aim: [6.54, 1.96, 11.48], fov: 40, follow: { who: ["robot", "dog"] },
      technique: "wide",
      why: "His stop and his look at the truck need the truck and the dog in one frame; he sets off for it.",
      shows: ["robot", "dog", "tree"] },
    { id: "1d", title: "the shears", with: "1.26@tailgate",
      camera: [10.76, 1.35, 10.81], aim: [6.25, 1.0, 10.38], fov: 40, follow: { who: ["robot"] },
      technique: "insert",
      why: "Across the lawn, past the dog: the shears come out of the truck bed into his hands.",
      shows: ["robot"] },
    { id: "1e", title: "the snip, the spring, and the door", with: "1.28",
      camera: [20, 1.35, 5.17], aim: [9.22, -0.15, 13.03], fov: 45.13, follow: { who: ["robot", "dog"] },
      technique: "two-shot",
      why: "The snip and the spring land with the dog in frame; dazed beside the dog who stayed, then the pan with his run to the door and back: the whole escapade, the dog watching.",
      shows: ["robot", "dog", { what: "tree", until: { with: "1.36" } }] },
    { id: "1f", title: "the door and back", with: "1.37",
      camera: [20, 1.35, 11], aim: [14.43, 0.9, 13.84], fov: 62.3, follow: { who: ["robot"] },
      technique: "wide",
      why: "From beside the path, the door past his side: the shove, the door swinging open, and his run back for the tree (from B he stood in front of the door).",
      shows: ["robot", { what: "front door", until: { after: "1.37a" } }] },
  ],
};
