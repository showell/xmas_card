// The test story: a trimmed slice of machines.md (3.1, 3.2, 3.10, 4.2, 4.4,
// 4.6, 4.8, 4.17), with states and guards taken from it and most states in
// between left out. It is a test of the mechanism, not the card's story.
// Its events name no laws: the helpers' inOrder walks an event that moves
// its actor's place to the new place's mark (helpers.mjs).
//
//   z 14 +-----------+-----------------+
//        |   hall    a   living room   |      a: the arch, x 6, z 11 to 13
//   z 10 +----d------+-----------------+      d: the front door, z 10, x 4.5 to 5.5
//        |          lawn               |
//   z 0  +-----------------------------+
//        x 0     x 4    x 6           x 12 (the lawn runs to x 10)
//
// doorwayStory() returns fresh data each call, so a test may change its copy.

export function doorwayStory() {
  const inventory = {
    actors: ["robot", "wife", "dog"],
    fixtures: ["lawn", "hall", "living room", "armchair", "bookshelf", "tree stand"],
    props: ["front door", "tree", "rope", "book 1", "book 2", "side table"],
    furniture: ["armchair", "bookshelf", "tree stand", "side table"],
    actorsStrongEnoughForFurniture: ["robot"],
    means: { robot: { hands: 2, foot: true }, wife: { hands: 2, foot: true } },
  };

  const book = (n) => ({
    name: `book ${n}`, owner: `book ${n}`, movers: ["robot"], means: "hands 1",
    states: ["on the shelf", "in his hands", "propping the tree"],
    initial: "on the shelf",
    moves: [
      "on the shelf -> in his hands",
      { move: "in his hands -> propping the tree", guards: [{ when: "tree: in the stand, leaning" }] },
    ],
    places: { "on the shelf": "on the shelf", "in his hands": { heldBy: "robot", hands: 1 }, "propping the tree": "under the tree" },
    final: "propping the tree",
  });

  const machines = [
    {
      name: "robot place", owner: "robot",
      states: ["outdoors", "in the hall", "in the living room"],
      initial: "outdoors",
      moves: [
        { move: "outdoors -> in the hall", guards: [{ when: "front door: open for the tree" }] },
        "in the hall <-> in the living room",
      ],
      places: { "outdoors": "on the lawn", "in the hall": "hall middle", "in the living room": "by the stand" },
    },
    {
      name: "robot body", owner: "robot",
      states: ["standing", "thrown back", "lying", "sitting, dazed", "crouched"],
      initial: "standing",
      moves: [
        { move: "standing -> thrown back", guards: [{ forcedBy: "tree: on the lawn, bagged -> open on the lawn" }] },
        "thrown back -> lying -> sitting, dazed -> standing",
        { move: "standing <-> crouched", guards: [{ when: "robot place: in the living room" }] },
      ],
    },
    {
      name: "wife doing", owner: "wife",
      states: ["at the door", "cooking"],
      initial: "at the door",
      moves: [{ move: "at the door -> cooking", guards: [{ when: "front door: shut against the snow" }] }],
    },
    {
      name: "wife place", owner: "wife",
      states: ["by the front door", "in the hall"],
      initial: "by the front door",
      moves: ["by the front door <-> in the hall"],
      places: { "by the front door": "inside the door", "in the hall": "back of the hall" },
    },
    {
      name: "dog place", owner: "dog",
      states: ["in the hall", "outdoors", "in the living room", "near the tree"],
      initial: "in the hall",
      moves: [
        { move: "in the hall -> outdoors", guards: [{ when: "front door: open for the dog" }] },
        { move: "outdoors -> in the hall", guards: [{ when: "front door: open for the tree" }] },
        "in the hall -> in the living room",
        { move: "in the living room -> near the tree", guards: [{ when: "tree: in the stand, leaning | in the stand, propped" }] },
      ],
      places: { "in the hall": "dog in the hall", "outdoors": "doorstep", "in the living room": "dog in the living room", "near the tree": "dog near the tree" },
      final: "near the tree",
    },
    {
      name: "front door", owner: "front door",
      states: ["shut", "open for the dog", "shut against the snow", "open for the tree", "shut behind him"],
      initial: "shut",
      moves: [
        { move: "shut -> open for the dog", movers: ["wife"], means: "hands 1" },
        { move: "open for the dog -> shut against the snow", movers: ["wife"], means: "hands 1", guards: [{ when: "dog place: outdoors" }] },
        { move: "shut against the snow -> open for the tree", movers: ["robot"], means: "hands 1", guards: [{ when: "tree: open on the lawn" }] },
        { move: "open for the tree -> shut behind him", movers: ["robot"], means: "foot", guards: [{ when: "tree: carried in" }] },
      ],
      openStates: ["open for the dog", "open for the tree"],
      final: "shut behind him",
    },
    {
      name: "rope", owner: "rope", movers: ["robot"], means: "hands 1",
      states: ["around the bag", "on the lawn, short"],
      initial: "around the bag",
      moves: ["around the bag -> on the lawn, short"],
      places: { "around the bag": "the tree on the lawn", "on the lawn, short": "the tree on the lawn" },
      final: "on the lawn, short",
    },
    {
      name: "tree", owner: "tree", movers: ["robot"],
      states: ["on the lawn, bagged", "open on the lawn", "carried in", "in the stand, leaning", "in the stand, propped"],
      initial: "on the lawn, bagged",
      moves: [
        { move: "on the lawn, bagged -> open on the lawn", means: "spring", guards: [{ forcedBy: "rope: around the bag -> on the lawn, short" }] },
        { move: "open on the lawn -> carried in", means: "hands 2", guards: [{ on: "robot place: outdoors -> in the hall" }] },
        { move: "carried in -> in the stand, leaning", means: "hands 2", guards: [{ when: "robot place: in the living room" }] },
        { move: "in the stand, leaning -> in the stand, propped", means: "hands 1", guards: [{ all: "books: propping the tree" }] },
      ],
      places: { "on the lawn, bagged": "the tree on the lawn", "open on the lawn": "the tree on the lawn", "carried in": { heldBy: "robot", hands: 2 }, "in the stand, leaning": "in the stand", "in the stand, propped": "in the stand" },
      widths: { "on the lawn, bagged": 0.6, "open on the lawn": 0.9, "carried in": 0.9, "in the stand, leaning": 0.9, "in the stand, propped": 0.9 },
      final: "in the stand, propped",
    },
    book(1),
    book(2),
    {
      name: "side table", owner: "side table", movers: ["robot"], means: "hands 2",
      states: ["beside the armchair", "in his arms", "next to the tree"],
      initial: "beside the armchair",
      moves: ["beside the armchair -> in his arms -> next to the tree"],
      places: { "beside the armchair": "beside the armchair", "in his arms": { heldBy: "robot", hands: 2 }, "next to the tree": "next to the tree" },
      widths: { "beside the armchair": 0.5, "in his arms": 0.5, "next to the tree": 0.5 },
      final: "next to the tree",
    },
  ];

  const groups = { books: ["book 1", "book 2"] };

  const plan = {
    rooms: {
      "lawn": { x0: 0, x1: 10, z0: 0, z1: 10 },
      "hall": { x0: 4, x1: 6, z0: 10, z1: 14 },
      "living room": { x0: 6, x1: 12, z0: 10, z1: 14 },
    },
    openings: [
      { name: "front door", z: 10, a: 4.5, b: 5.5, door: "front door" },
      { name: "arch", x: 6, a: 11, b: 13 },
    ],
    fixtures: {
      "bookshelf": { room: "living room", x0: 9.4, x1: 10.6, z0: 10.1, z1: 10.6, heightMetres: 1.8 },
      "tree stand": { room: "living room", x0: 8.7, x1: 9.3, z0: 12.3, z1: 12.9, heightMetres: 0.3 },
      "armchair": { room: "living room", x0: 10, x1: 10.8, z0: 12, z1: 12.8 },
    },
    marks: {
      "on the lawn": [5, 9.3],
      "the tree on the lawn": [5, 9],
      "doorstep": [5, 9.5],
      "inside the door": [4.6, 10.6],
      "back of the hall": [4.5, 13],
      "hall middle": [5, 10.8],
      "dog in the hall": [5.4, 12.5],
      "dog in the living room": [7, 12.5],
      "dog near the tree": [8.2, 13.3],
      "by the stand": [9, 11.7],
      "in the stand": [9, 12.6, 0.3],
      "on the shelf": [9.5, 10.9, 1.2],
      "under the tree": [8.6, 12.4],
      "beside the armchair": [9.8, 12.2],
      "next to the tree": [8.3, 12],
    },
  };

  const events = [
    { name: "she lets the dog out", actor: "wife", moves: ["front door: shut -> open for the dog"] },
    { name: "the dog goes out", actor: "dog", moves: ["dog place: in the hall -> outdoors"] },
    { name: "she shuts the door", actor: "wife", moves: ["front door: open for the dog -> shut against the snow"] },
    { name: "she starts cooking", actor: "wife", moves: ["wife doing: at the door -> cooking"] },
    { name: "the third snip", actor: "robot", law: "instant", moves: ["rope: around the bag -> on the lawn, short"] },
    { name: "the sproing", actor: "robot", of: "the third snip", with: "the third snip", law: "spring", moves: [{ move: "tree: on the lawn, bagged -> open on the lawn", at: "start" }] },
    { name: "he is thrown back", actor: "robot", of: "the third snip", with: "the sproing", law: "fall", moves: [{ move: "robot body: standing -> thrown back", at: "start" }] },
    { name: "he lands", actor: "robot", moves: ["robot body: thrown back -> lying"] },
    { name: "he sits up", actor: "robot", moves: ["robot body: lying -> sitting, dazed"] },
    { name: "he stands", actor: "robot", moves: ["robot body: sitting, dazed -> standing"] },
    { name: "he opens the door", actor: "robot", moves: ["front door: shut against the snow -> open for the tree"] },
    { name: "the dog runs in", actor: "dog", moves: ["dog place: outdoors -> in the hall"] },
    { name: "he carries the tree in", actor: "robot", moves: ["robot place: outdoors -> in the hall", "tree: open on the lawn -> carried in"] },
    { name: "he heels the door shut", actor: "robot", moves: ["front door: open for the tree -> shut behind him"] },
    { name: "he walks in", actor: "robot", moves: ["robot place: in the hall -> in the living room"] },
    { name: "the dog walks in", actor: "dog", moves: ["dog place: in the hall -> in the living room"] },
    { name: "the tree in the stand", actor: "robot", moves: ["tree: carried in -> in the stand, leaning"] },
    { name: "book 1 off the shelf", actor: "robot", moves: ["book 1: on the shelf -> in his hands"] },
    { name: "book 1 under the tree", actor: "robot", moves: ["book 1: in his hands -> propping the tree"] },
    { name: "book 2 off the shelf", actor: "robot", moves: ["book 2: on the shelf -> in his hands"] },
    { name: "book 2 under the tree", actor: "robot", moves: ["book 2: in his hands -> propping the tree"] },
    { name: "the tree stands straight", actor: "robot", moves: ["tree: in the stand, leaning -> in the stand, propped"] },
    { name: "the dog lies near the tree", actor: "dog", moves: ["dog place: in the living room -> near the tree"] },
    { name: "he lifts the side table", actor: "robot", moves: ["side table: beside the armchair -> in his arms"] },
    { name: "he sets it by the tree", actor: "robot", moves: ["side table: in his arms -> next to the tree"] },
  ];

  return { inventory, machines, groups, plan, events };
}
