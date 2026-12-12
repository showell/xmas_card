// Scene 3: Indoors, decorating, and the blame gag. He pushes the bundle in
// past the dog's rug and gives the dog a scratch, while the cat on the
// front window's sill (there since the card began) watches, awake; at the
// tree's spring the cat moves to the armchair, nearer the tree; he snips it open in the corner and hops clear
// this time; he screws it into the stand, fast and uneven. (With the blame
// gag: the dog lies down right behind him, he backs into him admiring the
// tree, the ornament box goes over, and he blames the dog.) The tree leans;
// two books from the side table fix it; he decorates on tiptoe, at arm's
// length.
//
// Read it as scene1.js says. "The blame gag" is optional: cut, its events
// go, 3.18 takes its `orElse` anchor, and `whenCut` gives the changes that
// differ.
"use strict";

Story.scenes[3] = {
  events: [
    { id: "3.1", name: "he pushes the bundle in, base first, up to the dog's rug", actor: "robot", after: "2.31a",
      reason: "hasty: a brisk push, straight through",
      changes: ["robot place: in the hall -> in the living room", "tree: carried bagged -> lying bagged"],

      law: "drag", args: { holds: "tip", tree: "ahead" }, path: ["arch", "rug approach", "beside the rug"] },

    { id: "3.2", name: "the dog lifts his head, uneasy", actor: "dog", with: "3.1@beside the rug",
      answers: "3.1",
      changes: ["dog attitude: frightened -> uneasy"],

      length: 1.0, layer: "head" },

    { id: "3.3", name: "he turns and gives the dog a scratch", actor: "robot", after: "3.2",
      answers: "3.2",
      changes: ["robot body: standing -> crouched -> standing"],
      story: true,

      length: 1.8 },

    { id: "3.4", name: "the dog settles, his head down on his paws, eyes open, his tail thumping", actor: "dog", with: "3.3", plus: 0.5,
      answers: "3.3",
      changes: ["dog attitude: uneasy -> settled"],
      story: true,

      length: 1.5 },

    { id: "3.4a", name: "the cat watches them from the front window's sill, head on his paws, eyes open", actor: "cat", with: "3.3",
      answers: "3.3",
      story: true,

      length: 2.0, layer: "head" },

    { id: "3.4b", name: "he pushes the bundle on, its base to the stand", actor: "robot", after: "3.3",
      reason: "hasty: on to the corner",
      changes: ["tree: lying bagged -> carried bagged -> lying bagged"],

      law: "drag", args: { holds: "tip", tree: "ahead" }, path: ["tree tip end"] },

    { id: "3.5", name: "he snips the netting, at arm's length", actor: "robot", after: "3.4b",
      reason: "resourceful: snips standing clear this time",
      changes: ["netting: on the tree, tied -> heap", "shears: in his hatch -> in his hands -> in his hatch"],
      story: true,

      length: 0.5 },

    { id: "3.6", name: "the tree springs open, indoors", actor: "tree", after: "3.5", plus: 0.1,
      of: "3.5",
      changes: ["tree: lying bagged -> lying open"],

      law: "spring" },

    { id: "3.7", name: "he hops clear, and gives a thumbs-up", actor: "robot", with: "3.6",
      reason: "resourceful: learned his lesson",

      law: "seq", parts: [{ law: "walk", path: ["hop spot"], args: { backward: true } }, { length: 0.08 }] },

    { id: "3.8", name: "the dog flinches awake", actor: "dog", with: "3.6", plus: 0.15,
      answers: "3.6",
      changes: ["dog attitude: settled -> frightened -> alert"],

      length: 1.2 },

    { id: "3.9", name: "the cat's ears go up", actor: "cat", with: "3.6", plus: 0.2,
      answers: "3.6",

      length: 0.8, layer: "head" },

    // The cat moves nearer the tree: the sill, the floor, the armchair.
    { id: "3.9a", name: "the cat leaps down from the sill", actor: "cat", after: "3.9",
      reason: "mischievous: the tree's in, and he wants a closer seat",
      offscreen: "the camera is on the spring; he turns up on the armchair",
      changes: ["cat place: on the sill -> floor"],

      law: "leap", path: ["below the sill"], args: { up: 1.0 } },

    { id: "3.9b", name: "the cat pads down the room's west side, unhurried", actor: "cat", after: "3.9a",
      reason: "cunning: along the wall, out of their way",

      law: "trot", path: ["chair front"] },

    { id: "3.9c", name: "the cat leaps onto the armchair", actor: "cat", after: "3.9b",
      reason: "cunning: the armchair has the tree, the box and the side table all in view",
      changes: ["cat place: floor -> armchair"],

      law: "leap", path: ["armchair"], args: { down: 0.45 } },

    { id: "3.10", name: "he stands the tree up and screws it into the stand", actor: "robot", after: "3.7", plus: 0.5,
      reason: "hasty: screws it in fast and uneven",
      changes: [
        { change: "tree: lying open -> in the stand, leaning -> in the stand, upright", at: ["@at the stand", null] },
        "stand screws: loose -> uneven",
      ],

      // The walk from the hop spot is longer than it was; the stand-up is shorter by as much.
      law: "seq", parts: [{ law: "walk", path: ["at the stand"] }, { length: 2.46 }] },

    // The blame gag.
    { id: "3.11", name: "the dog settles right behind him", actor: "dog", with: "3.10@at the stand", plus: 0.5,
      reason: "loyal: near him, oblivious to where that is",
      changes: ["dog attitude: alert -> underfoot"],
      optional: "the blame gag",

      law: "trot", path: ["behind him"] },

    { id: "3.12", name: "he backs away, admiring the tree", actor: "robot", after: "3.10",
      reason: "hasty: admires it instead of looking where he steps",
      optional: "the blame gag",

      law: "walk", args: { backward: true, meets: "dog" }, path: ["box"] },

    { id: "3.13", name: "he trips over the dog, and the ornament box goes over", actor: "robot", with: "3.12@dog",
      of: "3.12", does: "staggers",
      changes: [
        { change: "ornament box: full -> knocked", at: "start" },
        { change: "stray: in the box -> rolling", at: "start" },
        { change: "dog attitude: underfoot -> startled", at: "start" },
      ],
      story: true, optional: "the blame gag",

      length: 0.9 },

    { id: "3.14", name: "a stray ornament rolls to the rug", actor: "stray", with: "3.13", plus: 0.3,
      of: "3.13",
      changes: ["stray: rolling -> by the rug"],
      optional: "the blame gag",

      law: "roll", from: "box", path: ["by the rug"] },

    { id: "3.15", name: "he rights the box with a grunt and blames the dog: a stern finger", actor: "robot", after: "3.13",
      reason: "hasty: fair to be cross, but he overreacts and takes none of the blame",
      changes: ["dog attitude: startled -> blamed", "ornament box: knocked -> righted"],
      story: true, optional: "the blame gag",

      length: 1.6 },

    { id: "3.16", name: "the dog tilts his head, puzzled", actor: "dog", with: "3.15", plus: 0.4,
      answers: "3.15",
      story: true, optional: "the blame gag",

      length: 1.4, layer: "head" },

    { id: "3.17", name: "the dog slinks back to his rug, ears back", actor: "dog", after: "3.15",
      answers: "3.15",
      optional: "the blame gag",

      law: "trot", path: ["rug"] },

    // The lean.
    { id: "3.18", name: "the tree leans toward the rug", actor: "tree", after: "3.17", plus: 0.2,
      orElse: { after: "3.10", plus: 0.5 },
      because: "stand screws: uneven",
      changes: ["tree: in the stand, upright -> in the stand, leaning"],
      problem: "the tree won't stand straight",
      story: true,

      law: "swing", length: 0.8 },

    { id: "3.18s", name: "the dog flinches as the tree leans over him", actor: "dog", with: "3.18", plus: 0.1,
      answers: "3.18",
      changes: [{ change: "dog attitude: blamed -> startled", at: "start" }],
      whenCut: { "the blame gag": { changes: [{ change: "dog attitude: alert -> startled", at: "start" }] } },

      length: 0.6 },

    { id: "3.18a", name: "the dog startles off his rug", actor: "dog", after: "3.18s",
      answers: "3.18",
      changes: [{ change: "dog attitude: startled -> bolting -> blamed", at: "start" }],
      whenCut: { "the blame gag": { changes: [{ change: "dog attitude: startled -> bolting -> alert", at: "start" }] } },

      law: "trot", path: ["off the rug"] },

    { id: "3.19", name: "he sees the tree lean", actor: "robot", after: "3.18a",
      answers: "3.18",

      length: 0.6 },

    { id: "3.20", name: "he runs and pushes it back upright", actor: "robot", after: "3.19",
      reason: "hasty: shoves it straight",
      changes: ["tree: in the stand, leaning -> in the stand, upright"],
      attempts: "the tree won't stand straight",

      law: "seq", parts: [{ law: "run", path: ["at the stand"] }, { length: 0.8 }] },

    { id: "3.21", name: "the tree leans again", actor: "tree", after: "3.20", plus: 0.3,
      of: "3.20",
      changes: ["tree: in the stand, upright -> in the stand, leaning"],

      law: "swing", length: 0.8 },

    { id: "3.21b", name: "he lets off steam at the lean", actor: "robot", after: "3.21",
      of: "3.21", does: "fumes",
      changes: ["robot mood: hasty -> frustrated"],

      length: 0.8 },

    // The books.
    { id: "3.22", name: "he fetches two books from the side table", actor: "robot", after: "3.21b",
      reason: "resourceful: books will wedge the stand's foot",
      changes: [
        { change: "book 1: on the side table -> in his hand", at: "@by the side table" },
        { change: "book 2: on the side table -> in his hand", at: "@by the side table" },
        "robot mood: frustrated -> resourceful",
      ],

      skip: "the walk back to the stand: from the books in his hand (after 3.23's look) to the wedge",

      law: "seq", parts: [{ law: "walk", path: ["by the side table"] }, { length: 0.6 }, { law: "walk", path: ["at the stand"] }] },

    { id: "3.23", name: "the cat watches the books go, right beside him", actor: "cat", with: "3.22@by the side table",
      answers: "3.22",

      length: 1.0, layer: "head" },

    { id: "3.24", name: "he wedges one book under the stand", actor: "robot", after: "3.22",
      reason: "resourceful: one book under the low side",
      changes: ["book 1: in his hand -> under the stand", "tree: in the stand, leaning -> in the stand, upright"],
      attempts: "the tree won't stand straight",

      length: 1.4 },

    { id: "3.25", name: "the tree leans the other way", actor: "tree", after: "3.24", plus: 0.5,
      of: "3.24",
      changes: ["tree: in the stand, upright -> in the stand, leaning"],

      law: "swing", length: 0.8 },

    { id: "3.26", name: "he palms his face", actor: "robot", after: "3.25",
      answers: "3.25",
      changes: ["robot mood: resourceful -> frustrated"],
      sounds: { start: "CLANK" },

      length: 1.0 },

    { id: "3.27", name: "he wedges the second book, and it holds", actor: "robot", after: "3.26",
      reason: "resourceful: one on the other side",
      changes: [
        "book 2: in his hand -> under the stand",
        "tree: in the stand, leaning -> in the stand, upright -> in the stand, firm",
        "robot mood: frustrated -> resourceful",
      ],
      solves: "the tree won't stand straight",
      story: true,

      length: 1.4 },

    { id: "3.28", name: "he tiptoes away from it", actor: "robot", after: "3.27",
      reason: "hasty: done, but not trusting it",
      changes: [{ change: "robot mood: resourceful -> hasty", at: "start" }],

      law: "tiptoe", path: ["clear of the tree"] },

    { id: "3.29", name: "the dog goes back to his rug", actor: "dog", with: "3.28",
      reason: "loyal: forgives him at once",
      changes: ["dog attitude: blamed -> watching"],
      whenCut: { "the blame gag": { changes: ["dog attitude: alert -> watching"] } },

      law: "trot", path: ["rug"] },

    // Decorating.
    { id: "3.30", name: "he hangs four ornaments high, on tiptoe, at arm's length", actor: "robot", after: "3.28",
      reason: "hasty: four up in no time",
      changes: [
        { change: "gold: in the box -> in his hand -> hung high", at: ["#hang1", "#hook1"] },
        { change: "silver: in the box -> in his hand -> hung high", at: ["#hang2", "#hook2"] },
        { change: "white: in the box -> in his hand -> hung high", at: ["#hang3", "#hook3"] },
        { change: "green: in the box -> in his hand -> hung high", at: ["#hang4", "#hook4"] },
      ],

      law: "seq", parts: [{ law: "walk", path: ["tree front"] }, { law: "hang", args: { n: 4, how: "high, at arm's length" } }] },

    { id: "3.31", name: "the dog's head follows each ornament like a ball", actor: "dog", with: "3.30",
      answers: "3.30",

      law: "ongoing", until: { after: "3.30" }, layer: "head" },
  ],

  // Where scene 2 left everything this scene moves.
  starts: {
    "robot place": "in the hall", "robot body": "standing", "robot mood": "hasty",
    "tree": "carried bagged", "netting": "on the tree, tied", "shears": "in his hatch",
    "cat place": "on the sill", "dog attitude": "frightened", "stand screws": "loose", "ornament box": "full", "stray": "in the box",
    "book 1": "on the side table", "book 2": "on the side table",
    "gold": "in the box", "silver": "in the box", "white": "in the box", "green": "in the box",
  },

  holds: [
    { with: "3.1", plus: 0.6, skipTo: { with: "3.1@rug approach" }, why: "the push through the hall and the arch, cut: from the door shut on the snow to him at the dog's rug" },
    { with: "3.4a", for: 1.0, rate: 0.5, why: "the cat, introduced, watching" },
    { with: "3.4", for: 1.5, rate: 0.4, why: "the dog settling, slowed: two seconds of it before he pushes on past the rug" },
    { with: "3.13", for: 1.6, rate: 0.4, optional: "the blame gag", why: "the trip and the box going over" },
    { with: "3.16", for: 1.2, rate: 0.25, optional: "the blame gag", why: "the puzzled tilt: two seconds of it before he slinks off behind him" },
    // 3.22's skip note: the walk back to the stand is cut around.
    { after: "3.23", skipTo: { after: "3.22" }, why: "the walk back to the stand, cut: from the books in his hand to the wedge" },
    { with: "3.22", plus: 0.5, skipTo: { with: "3.22@by the side table" }, why: "the walk to the side table, cut: he sets off, then he is at the books" },
  ],

  // The living room: D in the south-east corner (high), G at the fireside
  // (low). After the establishing wide they cut between each other, D
  // tight on the tree's corner and G aimed west of the fireplace's hearth
  // (its slab stays out of G's frame); D's frames keep their right edge
  // west of G.
  shots: [
    { id: "3a", title: "the living room", with: "3.1", plus: 0.6,
      camera: [19.5, 1.45, 16.3], aim: [15.31, 0.9, 19.02], fov: 80, follow: { who: ["robot", "cat"] },
      technique: "establishing",
      why: "The room held wide, from the cat on the front window's sill to the dog on his rug: cut in from the door shut on the snow, he pushes the bundle up to the rug and gives the cowering dog a scratch, the dog settles, and the cat watches from the sill.",
      // The dog isn't claimed: from D he crouches in front of him for the
      // scratch (3.4's own check, strict, still reports it).
      shows: ["robot", "cat", "tree"] },
    { id: "3a2", title: "the snip, the spring, and the stand-up", with: "3.4b",
      camera: [19.7, 1.45, 19.26], aim: [16.41, 0.64, 22.82], fov: 60.72, follow: { who: ["robot"] },
      technique: "two-shot",
      why: "Low from the fireside, in on him and the tree: the push on to the stand, the snip at arm's length, the spring, his hop clear (south-west, clear of the dog), the thumbs-up, the dog flinching awake; he stands the tree up, the dog settles behind him, and the cat arrives on the armchair at the left.",
      shows: ["robot"] },
    { id: "3a3", title: "the trip, and the lean", after: "3.10",
      camera: [19.35, 1.45, 16.3], aim: [17.74, 1.36, 23.34], fov: 57.11, follow: { who: ["robot", "dog", "cat"] },
      technique: "wide",
      why: "Tight on the corner from D, where the box, the dog and he are apart: he backs into the dog, the box goes over, the stray rolls to the rug, the stern finger and the puzzled tilt; the tree leans toward the rug, the dog startles off it, he pushes it back and it leans again; the steam.",
      shows: ["robot", "dog", "cat", "tree"] },
    { id: "3b", title: "the books", with: "3.22@by the side table", crosses: "the skip: he is at the side table, west of the dog and the cat",
      camera: [18.91, 1.45, 19.89], aim: [14.31, 0.92, 22.65], fov: 40, follow: { who: ["robot", "dog", "cat"] },
      technique: "wide",
      why: "Low from the fireside, aimed west of the hearth: he fetches the books from the side table right beside the cat, who watches them go.",
      shows: ["robot", "cat"] },
    { id: "3c", title: "the wedges", after: "3.23", crosses: "the skip: he is back at the stand, east of the dog and the cat",
      camera: [19.5, 1.45, 16.3], aim: [17.71, 1.53, 23.58], fov: 40.26, follow: { who: ["robot", "dog", "cat"] },
      technique: "wide",
      why: "Back to D's tight corner for the first wedge and the lean the other way.",
      shows: ["robot", "dog", "cat", "tree"] },
    { id: "3c2", title: "the palm, and the book that holds", with: "3.26",
      camera: [19.7, 1.45, 19.3], aim: [17.76, 1.18, 23.32], fov: 63.02, follow: { who: ["robot"] },
      technique: "medium",
      why: "Low and close from the fireside: the palm to his face (CLANK), the second book, and the tree that holds.",
      shows: ["robot", "tree"] },
    { id: "3c3", title: "decorating", with: "3.28",
      camera: [19.5, 1.45, 16.3], aim: [17.74, 1.2, 22.61], fov: 40.78, follow: { who: ["robot", "dog", "cat"] },
      technique: "wide",
      why: "D again for the tiptoe away and the four high ones, the dog's head following each, the cat watching from the armchair.",
      shows: ["robot", "dog", "cat", "tree"] },
  ],
};
