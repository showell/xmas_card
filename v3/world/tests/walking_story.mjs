// The walking test story: a lawn, a hall and a living room, the front door
// between the lawn and the hall, and an arch between the hall and the
// living room. Abstract geometry, beats from machines.md (3.1, 3.10, 4.6);
// not the card's story. walkingStory() returns fresh data each call.
//
//   z 14 +-----------+-----------------+
//        |   hall    a   living room   |      a: the arch, x 6, z 11 to 13
//   z 10 +----d------+-----------------+      d: the front door, z 10, x 4.5 to 5.5
//        |          lawn               |
//   z 0  +-----------------------------+
//        x 0     x 4    x 6           x 12 (the lawn runs to x 10)

export function walkingStory() {
  const inventory = {
    actors: ["robot", "wife", "dog"],
    fixtures: ["lawn", "hall", "living room", "armchair"],
    props: ["front door"],
    furniture: ["armchair"],
    actorsStrongEnoughForFurniture: ["robot"],
    actorsWhoMoveNoProp: ["dog"],
    means: { robot: { hands: 2, foot: true }, wife: { hands: 2, foot: true } },
  };

  const machines = [
    {
      name: "robot place", owner: "robot",
      states: ["outdoors", "in the hall", "in the living room"],
      initial: "outdoors",
      moves: ["outdoors <-> in the hall", "in the hall <-> in the living room"],
      places: { "outdoors": "by the truck", "in the hall": "hall middle", "in the living room": "rug" },
    },
    {
      name: "wife place", owner: "wife",
      states: ["in the hall", "in the living room"],
      initial: "in the hall",
      moves: ["in the hall <-> in the living room"],
      places: { "in the hall": "inside the door", "in the living room": "by the armchair" },
    },
    {
      name: "dog place", owner: "dog",
      states: ["in the hall", "outdoors"],
      initial: "in the hall",
      moves: ["in the hall <-> outdoors"],
      places: { "in the hall": "hall middle", "outdoors": "doorstep" },
    },
    {
      name: "front door", owner: "front door",
      states: ["shut", "open for the dog", "shut against the snow", "open for the tree"],
      initial: "shut",
      moves: [
        { move: "shut -> open for the dog -> shut against the snow", movers: ["wife"], means: "hands 1" },
        { move: "shut against the snow -> open for the tree", movers: ["robot"], means: "hands 1" },
      ],
      openStates: ["open for the dog", "open for the tree"],
    },
  ];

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
    fixtures: { "armchair": { room: "living room", x0: 10, x1: 11, z0: 12, z1: 13 } },
    marks: {
      "by the truck": [2, 2],
      "doorstep": [5, 9],
      "inside the door": [4.5, 11],
      "hall middle": [5, 12],
      "rug": [8, 11],
      "by the armchair": [9.5, 12.5],
    },
  };

  const events = [
    { name: "she opens the door", actor: "wife", at: 0, law: "swing", moves: ["front door: shut -> open for the dog"] },
    { name: "the dog goes out", actor: "dog", after: "she opens the door", law: "walk", args: { to: ["doorstep"] }, moves: ["dog place: in the hall -> outdoors"] },
    { name: "she shuts the door", actor: "wife", after: "the dog goes out", law: "swing", moves: ["front door: open for the dog -> shut against the snow"] },
    { name: "he walks to the door", actor: "robot", after: "she shuts the door", law: "walk", args: { to: ["doorstep"] } },
    { name: "he opens the door", actor: "robot", after: "he walks to the door", law: "swing", moves: ["front door: shut against the snow -> open for the tree"] },
    { name: "he walks in", actor: "robot", after: "he opens the door", law: "walk", args: { to: ["hall middle", "rug"] }, moves: ["robot place: outdoors -> in the hall", "robot place: in the hall -> in the living room"] },
  ];

  return { inventory, machines, groups: {}, plan, events };
}
