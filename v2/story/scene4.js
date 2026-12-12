// Scene 4: Magnetism and the fix. He switched his magnetism on at the
// lawn (2.16a) and never slid it back. He leans right in to hang the red one,
// chest to the branches, and it creeps toward him on its string and snaps
// onto his chest plate: CLINK. Too quick to notice, he hangs two more, and
// they snap onto his brow and his belly. He looks down at them, then at
// the plate, glowing; a slow palm. He cups a hand under them and turns his
// magnetism off: they drop into his hand. A test, up close: it stays.
//
// Read it as scene1.js says. A magnet pulls only while it is on: the creep
// is `because: "magnetism: on"`, and "stuck to him" and "glowing" are
// guarded by it, so once he turns it off nothing magnetic can happen again.
"use strict";

Story.scenes[4] = {
  events: [
    { id: "4.1", name: "he hangs the red one, leaning right in", actor: "robot", after: "3.30",
      reason: "hasty: leans in close, chest to the branches",
      changes: [{ change: "red: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] }],

      law: "hang", args: { how: "close, chest to the branches" } },

    { id: "4.2", name: "the red ornament creeps toward his chest on its string", actor: "red", after: "4.1",
      because: "magnetism: on",
      story: true,

      law: "swing", length: 1.5 },

    { id: "4.3", name: "the red ornament snaps onto his chest", actor: "red", after: "4.2",
      of: "4.2",
      changes: ["red: hung low -> stuck to him", "chest plate: dark -> glowing"],
      problem: "his magnetism is on",
      sounds: { "#jump": "CLINK" },
      story: true,

      law: "snap" },

    { id: "4.4", name: "he hangs the purple one", actor: "robot", after: "4.3", plus: 0.4,
      reason: "hasty: too quick to notice the first CLINK",
      changes: [{ change: "purple: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] }],

      law: "hang", args: { how: "close" } },

    { id: "4.4a", name: "the purple one snaps onto his brow", actor: "purple", after: "4.4",
      because: "magnetism: on",
      changes: ["purple: hung low -> stuck to him"],
      sounds: { "#jump": "CLINK" },

      law: "snap", args: { creep: 0.3 } },

    { id: "4.5", name: "he hangs the blue one", actor: "robot", after: "4.4",
      reason: "hasty: on to the next",
      changes: [{ change: "blue: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] }],

      law: "hang", args: { how: "close" } },

    { id: "4.5a", name: "the blue one snaps onto his belly", actor: "blue", after: "4.5",
      because: "magnetism: on",
      changes: ["blue: hung low -> stuck to him"],
      sounds: { "#jump": "CLINK" },

      law: "snap", args: { creep: 0.1 } },

    { id: "4.6", name: "he goes cross-eyed up at the purple on his brow, then looks down at the red and the blue on his chest and belly: a long look", actor: "robot", after: "4.5a",
      of: "4.3", does: "gapes",
      changes: ["robot mood: hasty -> frustrated"],
      story: true,

      length: 1.5 },

    { id: "4.7", name: "he sees his chest plate glowing, and the slider on his forearm still lit from the lawn; a slow palm", actor: "robot", after: "4.6",
      of: "4.6", does: "realizes",
      sounds: { end: "CLANK" },
      story: true,

      length: 1.2 },

    { id: "4.8", name: "he cups his far hand under the three", actor: "robot", after: "4.7",
      reason: "resourceful: catch them before he switches off",
      changes: ["robot mood: frustrated -> resourceful"],

      length: 0.8 },

    { id: "4.9", name: "he turns his magnetism off, and they drop into his hand", actor: "robot", after: "4.8",
      reason: "resourceful: the slider on his forearm, back to off",
      changes: [
        "magnetism: on -> off", "chest plate: glowing -> dark",
        "red: stuck to him -> in his hand", "purple: stuck to him -> in his hand", "blue: stuck to him -> in his hand",
      ],
      solves: "his magnetism is on",
      story: true,

      length: 1.2 },

    { id: "4.10", name: "the dog's ears go up", actor: "dog", with: "4.9", plus: 0.3,
      answers: "4.9",

      length: 0.6, layer: "head" },

    { id: "4.11", name: "he tests one, the orange, his hand right by it", actor: "robot", after: "4.9",
      reason: "resourceful: a test before trusting it",
      changes: [{ change: "orange: in the box -> in his hand -> hung low", at: ["#hang1", "#hook1"] }],
      story: true,

      law: "seq", parts: [{ law: "hang", args: { how: "close" } }, { length: 1.0 }] },

    { id: "4.12", name: "it stays; he gives a thumbs-up", actor: "robot", after: "4.11",
      reason: "hasty: it works, so on with it",
      changes: ["robot mood: resourceful -> hasty"],
      story: true,

      length: 0.8 },
  ],

  starts: {
    "robot mood": "hasty", "magnetism": "on", "chest plate": "dark",
    "red": "in the box", "purple": "in the box", "blue": "in the box", "orange": "in the box",
  },

  holds: [
    { after: "4.3", for: 0.6, rate: 0, why: "CLINK" },
    { with: "4.7", for: 2.0, rate: 0.5, cam: { push: 0.1 }, why: "his look landing on the glowing plate" },
    { with: "4.9", plus: 0.6, for: 0.8, rate: 0, why: "the three dropped into his hand" },
    { after: "4.11", for: 0.6, rate: 0, why: "it stays" },
  ],

  shots: [
    { id: "4a", title: "the pull", with: "4.2",
      camera: [19.75, 0.6, 19.2], aim: [18.12, 1.18, 23.38], fov: 80,
      technique: "close-up",
      why: "The one shot in the living room without all three: a long lens across the red one's hook and his chest, so the creep on its string toward him reads, and the CLINK.",
      shows: ["red"] },
    { id: "4b", title: "magnetic", with: "4.4",
      camera: [18.88, 1.45, 17.53], aim: [17.54, 1.41, 22.74], fov: 40, follow: { who: ["robot", "dog", "cat"] },
      technique: "medium",
      why: "The purple and the blue snap on, and his cross-eyed look up at the one on his brow, with the dog and the cat in.",
      shows: ["robot", "dog", "cat", "red"] },
    { id: "4c", title: "the glowing plate", with: "4.7",
      camera: [19.75, 0.6, 19.2], aim: [17.55, 0.85, 22.6], fov: 36,
      technique: "close-up",
      why: "Low and close from the fireside (aimed west of the fireplace): the glowing plate, the lit slider on his forearm, the cupped hand and the drop into it.",
      shows: ["robot"] },
    { id: "4d", title: "the fix holds", with: "4.11",
      camera: [18.88, 1.45, 17.53], aim: [16.99, 0.9, 22.83], fov: 40, follow: { who: ["robot", "dog", "cat"] },
      technique: "medium",
      why: "Back to the corner: he tests one, the orange, his hand right by it; it stays, and the thumbs-up, the dog and the cat looking on.",
      shows: ["robot", "dog", "cat"] },
    // The split opens on his thumbs-up, so the kitchen is in its pane when
    // the re-hang and her errand start together.
    { id: "5a", title: "the split opens", with: "4.12", plus: 0.7, opens: 0.6,
      technique: "split-screen",
      why: "From here the viewer sees both rooms: her whole errand at the left (the kitchen is west), and at the right G, who shot the magnet's pull, opens on him at the tree; the re-hang itself plays from D (5b), which sees the dog and the cat clear of him.",
      panes: [
        { name: "kitchen", camera: [10.75, 1.45, 21.04], aim: [7.12, 0.9, 21.41], fov: 40, follow: { who: ["wife"] }, at: [0, 0.5],
          shows: ["wife", "fridge door"] },
        { name: "living room", camera: [19.61, 1.45, 19.41], aim: [17.5, 0.78, 22.55], fov: 40, follow: { who: ["robot"] }, at: [0.5, 1],
          shows: ["robot"] },
      ] },
  ],
};
