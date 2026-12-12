// Scene 5: The re-hang, with the kitchen. He hangs the three again, looks
// into the box (still more) and sighs, and grinds through the rest, each
// slower than the last, all of them shown; meanwhile, in the kitchen, his wife gets a dish from the fridge
// and sets it on the table, pulls on the mitts, opens the oven and tries
// the pan: too heavy for her. She shuts the oven and calls him, the card's
// one spoken line. He backs out from under the branches in a hurry, and
// the pink one's hook catches the bolt on his back; he puts the empty box
// on the side table, the cat lifts his head, and he goes to the kitchen.
//
// Read it as scene1.js says. With the blame gag cut, the box is still full
// and the stray still in it, so he hangs the stray too (`whenCut`).
"use strict";

Story.scenes[5] = {
  events: [
    { id: "5.1", name: "he hangs the three again: the red high, the purple and the blue low", actor: "robot", after: "4.12",
      reason: "hasty: three up again in no time",
      changes: [
        { change: "red: in his hand -> hung high", at: "#hook1" },
        { change: "purple: in his hand -> hung low", at: "#hook2" },
        { change: "blue: in his hand -> hung low", at: "#hook3" },
      ],

      law: "hang", args: { n: 3, how: "the red on tiptoe, the others low" } },

    // The kitchen: her errand runs beside his re-hang.
    { id: "5.2", name: "his wife opens the fridge", actor: "wife", with: "5.1",
      reason: "sensible: dinner on time, one thing at a time",
      acts: "fridge door", does: "opens",
      story: true,

      length: 0.4 },

    { id: "5.2a", name: "the fridge door swings open", actor: "fridge door", after: "5.2",
      of: "5.2",
      changes: ["fridge door: shut -> open"],

      law: "swing", length: 0.4 },

    { id: "5.2b", name: "she takes out a dish", actor: "wife", after: "5.2a",
      reason: "sensible: the dish for the table",

      length: 0.8 },

    { id: "5.2c", name: "she shuts the fridge", actor: "wife", after: "5.2b",
      reason: "sensible: keeps the cold in",
      acts: "fridge door", does: "shuts",

      length: 0.2 },

    { id: "5.2d", name: "the fridge door swings shut", actor: "fridge door", after: "5.2c",
      of: "5.2c",
      changes: ["fridge door: open -> shut"],

      law: "swing", length: 0.4 },

    { id: "5.3", name: "she sets the dish on the table", actor: "wife", after: "5.2d",
      reason: "sensible: the table laid as she goes",

      law: "seq", parts: [{ law: "walk", path: ["by the table"] }, { length: 0.5 }] },

    // The living room: the long re-hang.
    { id: "5.4", name: "he looks into the box, still more, and sighs", actor: "robot", after: "5.1",
      of: "5.1", does: "sighs",
      changes: ["robot mood: hasty -> frustrated"],
      problem: "the long re-hang",
      story: true,

      length: 1.2 },

    { id: "5.5", name: "he hangs the rest low, each slower than the last, a sigh between; the pink crouched under the branches", actor: "robot", after: "5.4",
      reason: "hasty: grinding through it",
      changes: [
        { change: "teal: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] },
        { change: "bronze: in the box -> in his hand -> hung low", at: ["#hang2", "#hook2"] },
        { change: "cream: in the box -> in his hand -> hung low", at: ["#hang3", "#hook3"] },
        { change: "robot body: standing -> crouched", at: "#hang4" },
        { change: "pink: in the box -> in his hand -> hung low", at: ["#hang4", "#hook4"] },
        "ornament box: righted -> empty",
      ],
      solves: "the long re-hang",
      whenCut: { "the blame gag": {
        args: { n: 5, between: 0.6, slowing: 0.8, how: "low, slower each time" },
        changes: [
          { change: "teal: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] },
          { change: "bronze: in the box -> in his hand -> hung low", at: ["#hang2", "#hook2"] },
          { change: "cream: in the box -> in his hand -> hung low", at: ["#hang3", "#hook3"] },
          { change: "stray: in the box -> in his hand -> hung low", at: ["#hang4", "#hook4"] },
          { change: "robot body: standing -> crouched", at: "#hang5" },
          { change: "pink: in the box -> in his hand -> hung low", at: ["#hang5", "#hook5"] },
          "ornament box: full -> empty",
        ] } },

      // Each hang's tempo is 0.8 of the last's (the law's `slowing`).
      law: "hang", args: { n: 4, between: 0.6, slowing: 0.8, how: "low, slower each time" } },

    { id: "5.6", name: "the dog's head follows each ornament", actor: "dog", with: "5.5",
      answers: "5.5",

      law: "ongoing", until: { after: "5.5" }, layer: "head" },

    // The kitchen: the pan.
    { id: "5.7", name: "she goes to the oven and pulls on the mitts", actor: "wife", with: "5.5#hang4",
      reason: "sensible: time to check the turkey",
      whenCut: { "the blame gag": { with: "5.5#hang5" } },
      changes: ["wife doing: cooking -> at the oven", "mitts: by the oven -> on her hands"],

      law: "seq", parts: [{ law: "walk", path: ["past the table", "at the oven"] }, { length: 0.6 }] },

    { id: "5.7o", name: "she opens the oven", actor: "wife", after: "5.7",
      reason: "sensible: a look at it",
      acts: "oven door", does: "opens",

      length: 0.2 },

    { id: "5.7a", name: "the oven door swings open", actor: "oven door", after: "5.7o",
      of: "5.7o",
      changes: ["oven door: shut -> open"],

      law: "swing", length: 0.5 },

    { id: "5.7t", name: "she tries the pan, and it won't budge; steam", actor: "wife", after: "5.7a",
      reason: "sensible: it's done, so she tries to lift it out herself",
      changes: [{ change: "turkey: roasting -> done", at: "start" }],
      story: true,

      law: "tug", args: { n: 2 } },

    { id: "5.7s", name: "she shuts the oven", actor: "wife", after: "5.7t",
      reason: "sensible: keeps it hot while she gets help",
      acts: "oven door", does: "shuts",

      length: 0.2 },

    { id: "5.7b", name: "the oven door swings shut", actor: "oven door", after: "5.7s",
      of: "5.7s",
      changes: ["oven door: open -> shut"],

      law: "swing", length: 0.5 },

    { id: "5.8", name: "she calls him", actor: "wife", after: "5.7b",
      reason: "sensible: too heavy for her, so she asks for help",
      says: "Dear! The turkey!",
      story: true,

      length: 1.4, layer: "voice" },

    // The call.
    { id: "5.9", name: "he hears her; his head comes up", actor: "robot", with: "5.8", plus: 0.3,
      answers: "5.8",
      changes: ["robot mood: frustrated -> hasty"],

      length: 0.5, layer: "head" },

    { id: "5.10", name: "he backs out from under the branches in a hurry, and the pink one's hook catches on his back", actor: "robot", after: "5.9",
      reason: "hasty: backs out without looking",
      changes: [{ change: "pink: hung low -> dangling from his back", at: "start" }, "robot body: crouched -> standing"],
      story: true,

      law: "seq", parts: [{ law: "walk", path: ["squeezed out"], args: { backward: true } }, { length: 0.6 }] },

    { id: "5.11", name: "he puts the empty box on the side table", actor: "robot", after: "5.10",
      reason: "hasty: tidies it on the way out",
      changes: ["ornament box: empty -> on the side table"],

      law: "seq", parts: [{ law: "walk", path: ["box", "side table south"] }, { length: 0.4 }] },

    { id: "5.12", name: "the cat lifts his head: the empty box, the tree", actor: "cat", with: "5.11@side table south",
      answers: "5.11",
      changes: ["cat attitude: resting -> scheming"],
      story: true,

      length: 1.0, layer: "head" },

    { id: "5.13", name: "he goes to the kitchen", actor: "robot", after: "5.11",
      reason: "hasty: she called",
      changes: ["robot place: in the living room -> in the hall -> in the kitchen"],

      law: "walk", path: ["the long way out", "arch", "kitchen door", "kitchen side"] },
  ],

  starts: {
    "robot place": "in the living room", "robot body": "standing", "robot mood": "hasty",
    "red": "in his hand", "purple": "in his hand", "blue": "in his hand",
    "teal": "in the box", "bronze": "in the box", "cream": "in the box", "pink": "in the box",
    "ornament box": "righted", "stray": "by the rug",
    "wife doing": "cooking", "mitts": "by the oven", "turkey": "roasting", "fridge door": "shut", "oven door": "shut",
    "cat attitude": "resting",
  },
  whenCut: { "the blame gag": { starts: { "ornament box": "full", "stray": "in the box" } } },

  holds: [
    { with: "5.10", for: 1.0, rate: 0.35, why: "the hook taking the pink" },
    { with: "5.13@arch", skipTo: { with: "5.13@kitchen door" }, why: "the hall walk, in no pane" },
  ],

  // The split (opened in 5a, at his thumbs-up): F in the kitchen's
  // south-east corner at the left, following her errand; at the right D in
  // the corner on a long lens, cut with G low by the fireside (aimed west
  // of the fireplace) so no take of the long re-hang runs past 8 s. D
  // never opens or closes the pane: a pane easing open or shut is wider
  // than its take, and from D's corner that width takes in G at the fireside.
  shots: [
    { id: "5b", title: "the re-hang", with: "5.1", plus: 1.4,
      technique: "split-screen",
      why: "Her fridge and her table at the left; at the right, from D in the corner, the re-hang, the look into the box and the sigh, the dog's head following each ornament.",
      panes: [
        { name: "kitchen", camera: [11.3, 1.45, 20.95], aim: [7.72, 1.04, 21.68], fov: 44.72, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: ["wife"] },
        { name: "living room", camera: [18.51, 1.45, 18.72], aim: [16.83, 0.9, 23.84], fov: 40, follow: { who: ["robot", "dog"] }, at: [0.5, 1],
          shows: ["robot", "dog"] },
      ] },
    { id: "5b2", title: "slower each time", with: "5.5#hang3",
      technique: "split-screen",
      why: "Low from the fireside, close on him grinding through the rest, crouched under the branches for the last; at the left she goes to the oven and pulls on the mitts.",
      panes: [
        { name: "kitchen", camera: [11.3, 1.45, 20.89], aim: [8.33, 1.01, 22.48], fov: 42.01, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: [{ what: "wife", until: { with: "5.7" } }, { what: "wife", from: { with: "5.7@at the oven" } }] },
        { name: "living room", camera: [19.61, 1.45, 19.41], aim: [17.51, 0.8, 22.52], fov: 40, follow: { who: ["robot"] }, at: [0.5, 1],
          shows: ["robot"] },
      ] },
    { id: "5b3", title: "the call, and the hook", with: "5.7a",
      technique: "split-screen",
      why: "At the left, close: the oven, the pan too heavy for her, and her call; at the right he backs out from under the branches in a hurry, and the pink one's hook catches on his back.",
      panes: [
        { name: "kitchen", camera: [10.28, 1.45, 21.82], aim: [8.07, 0.8, 24.37], fov: 40, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: ["wife", "oven door"] },
        { name: "living room", camera: [18.65, 1.45, 18.94], aim: [17.08, 0.9, 23.43], fov: 40, follow: { who: ["robot"] }, at: [0.5, 1],
          shows: ["robot", "tree"] },
      ] },
    { id: "5b4", title: "the hook", with: "5.7b",
      technique: "split-screen",
      why: "Her call at the left; at the right, low and close from the fireside, his head comes up and he backs out from under the branches, and the pink one's hook catches on his back.",
      panes: [
        { name: "kitchen", camera: [10.28, 1.45, 21.82], aim: [8.07, 0.8, 24.37], fov: 40, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: ["wife", "oven door"] },
        { name: "living room", camera: [19.65, 1.45, 19.34], aim: [17.35, 0.44, 22.23], fov: 40, follow: { who: ["robot"] }, at: [0.5, 1],
          shows: ["robot", { what: "pink", from: { with: "5.10" } }] },
      ] },
    { id: "5c", title: "the box, and out", with: "5.11",
      technique: "split-screen",
      why: "The right pane: the empty box onto the side table, the cat's head coming up at it, and he goes out at the left toward the kitchen.",
      panes: [
        { name: "kitchen", camera: [10.28, 1.45, 21.82], aim: [8.07, 0.8, 24.37], fov: 40, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: ["wife", "oven door"] },
        { name: "living room", camera: [19.51, 1.45, 16.3], aim: [15.56, 0.04, 22.42], fov: 47.14, follow: { who: ["robot", "cat"] }, at: [0.5, 1],
          shows: [{ what: "robot", until: { with: "5.13" } }, "cat", "ornament box"] },
      ] },
  ],
};
