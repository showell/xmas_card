// The test story: a trimmed slice of machines.md (3.1, 3.2, 3.10, 4.2, 4.4,
// 4.6, 4.8, 4.17), with states and guards taken from it and most states in
// between left out. It is a test of the mechanism, not the card's story.
//
// doorwayStory() returns fresh data each call, so a test may change its copy.

export function doorwayStory() {
  const inventory = {
    actors: ["robot", "wife", "dog"],
    fixtures: ["hall", "living room", "armchair", "bookshelf", "tree stand"],
    props: ["front door", "tree", "rope", "book 1", "book 2", "side table"],
    furniture: ["armchair", "bookshelf", "tree stand", "side table"],
    actorsStrongEnoughForFurniture: ["robot"],
    actorsWhoMoveNoProp: ["dog"],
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
      name: "dog place", owner: "dog",
      states: ["in the hall", "outdoors", "in the living room", "near the tree"],
      initial: "in the hall",
      moves: [
        { move: "in the hall -> outdoors", guards: [{ when: "front door: open for the dog" }] },
        { move: "outdoors -> in the hall", guards: [{ when: "front door: open for the tree" }] },
        "in the hall -> in the living room",
        { move: "in the living room -> near the tree", guards: [{ when: "tree: in the stand, leaning | in the stand, propped" }] },
      ],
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
      final: "shut behind him",
    },
    {
      name: "rope", owner: "rope", movers: ["robot"], means: "hands 1",
      states: ["around the bag", "on the lawn, short"],
      initial: "around the bag",
      moves: ["around the bag -> on the lawn, short"],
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
      final: "in the stand, propped",
    },
    book(1),
    book(2),
    {
      name: "side table", owner: "side table", movers: ["robot"], means: "hands 2",
      states: ["beside the armchair", "in his arms", "next to the tree"],
      initial: "beside the armchair",
      moves: ["beside the armchair -> in his arms -> next to the tree"],
      final: "next to the tree",
    },
  ];

  const groups = { books: ["book 1", "book 2"] };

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

  return { inventory, machines, groups, events };
}
