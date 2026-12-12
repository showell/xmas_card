// The two-rooms test story: a living room and a kitchen with a hall between
// them, out of sight of each other (characters.md, "Between the two rooms";
// machines.md 3.1, 3.8, 3.11, 4.11, 5.1). He hangs two high ones while she
// opens the oven carefully and shuts it, then she calls him; he hears the
// call, takes a beat and walks to the kitchen, and bangs the oven open; the
// dog smells the turkey a while later. Abstract geometry and a trimmed
// slice of the beats: a test of the mechanism, not the card's story.
// twoRoomsStory() returns fresh data each call.
//
//   z 6 +-------------+--------+-------------+
//       | living room a  hall  k   kitchen   |    a: the arch, x 6, z 2 to 4
//   z 0 +-------------+--------+-------------+    k: the kitchen doorway, x 9, z 2 to 4
//       x 0           x 6      x 9           x 15

export function twoRoomsStory() {
  const inventory = {
    actors: ["robot", "wife", "dog"],
    fixtures: ["living room", "hall", "kitchen", "tree stand", "counter", "oven"],
    props: ["oven door", "ornament 1", "ornament 2"],
    furniture: ["tree stand", "counter"],
    actorsStrongEnoughForFurniture: ["robot"],
    means: { robot: { hands: 2, foot: true }, wife: { hands: 2, foot: true } },
  };

  const ornament = (n) => ({
    name: `ornament ${n}`, owner: `ornament ${n}`, movers: ["robot"], means: "hands 1",
    states: ["in the box", "in his hand", "hung high"],
    initial: "in the box",
    moves: ["in the box -> in his hand -> hung high"],
    places: { "in the box": "the box", "in his hand": { heldBy: "robot", hands: 1 }, "hung high": "high on the tree" },
    widths: { "in the box": 0.08, "in his hand": 0.08, "hung high": 0.08 },
    final: "hung high",
  });

  const machines = [
    {
      name: "robot place", owner: "robot",
      states: ["in the living room", "in the hall", "in the kitchen"],
      initial: "in the living room",
      moves: [
        "in the living room <-> in the hall",
        { move: "in the hall -> in the kitchen", guards: [{ heard: "the call" }] },
        "in the kitchen -> in the hall",
      ],
      places: { "in the living room": "by the tree", "in the hall": "hall middle", "in the kitchen": "by the oven" },
    },
    {
      name: "robot mood", owner: "robot",
      states: ["hasty", "frustrated", "resourceful"],
      initial: "resourceful",
      moves: ["hasty -> frustrated -> resourceful -> hasty"],
      setsTempo: true,
    },
    {
      name: "wife place", owner: "wife",
      states: ["in the kitchen", "in the hall"],
      initial: "in the kitchen",
      moves: ["in the kitchen <-> in the hall"],
      places: { "in the kitchen": "at the oven", "in the hall": "hall middle" },
    },
    {
      name: "wife doing", owner: "wife",
      states: ["cooking", "calling him"],
      initial: "cooking",
      moves: [{ move: "cooking -> calling him", guards: [{ when: "oven door: shut again" }] }],
    },
    {
      name: "dog place", owner: "dog",
      states: ["near the tree", "in the hall"],
      initial: "near the tree",
      moves: ["near the tree <-> in the hall"],
      places: { "near the tree": "dog's spot", "in the hall": "hall middle" },
    },
    {
      name: "dog doing", owner: "dog",
      states: ["lying, watching", "sniffing toward the kitchen"],
      initial: "lying, watching",
      moves: [{ move: "lying, watching -> sniffing toward the kitchen", guards: [{ smelled: "the turkey" }] }],
    },
    {
      name: "oven door", owner: "oven door",
      states: ["shut", "opened carefully", "shut again", "banged open"],
      initial: "shut",
      moves: [
        { move: "shut -> opened carefully -> shut again", movers: ["wife"], means: "hands 1" },
        { move: "shut again -> banged open", movers: ["robot"], means: "hands 1", guards: [{ when: "robot place: in the kitchen" }] },
      ],
      openStates: ["opened carefully", "banged open"],
    },
    ornament(1),
    ornament(2),
  ];

  const groups = { "high ones": ["ornament 1", "ornament 2"] };

  const plan = {
    rooms: {
      "living room": { x0: 0, x1: 6, z0: 0, z1: 6 },
      "hall": { x0: 6, x1: 9, z0: 0, z1: 6 },
      "kitchen": { x0: 9, x1: 15, z0: 0, z1: 6 },
    },
    openings: [
      { name: "arch", x: 6, a: 2, b: 4 },
      { name: "kitchen doorway", x: 9, a: 2, b: 4 },
    ],
    fixtures: {
      "tree stand": { room: "living room", x0: 4.5, x1: 5.5, z0: 4.5, z1: 5.5 },
      "counter": { room: "kitchen", x0: 10, x1: 12, z0: 5, z1: 5.8 },
      "oven": { room: "kitchen", x0: 14.2, x1: 14.9, z0: 2.6, z1: 3.4, door: "oven door" },
    },
    marks: {
      "by the tree": [4.5, 3.7],
      "the box": [3.8, 3.4],
      "high on the tree": [5, 4.4, 1.6],
      "dog's spot": [3, 4],
      "hall middle": [7.5, 3],
      "by the oven": [13.4, 2.8],
      "at the oven": [13.4, 3.8],
      "at the counter": [11, 4.5],
    },
    soundReaches: { "kitchen": ["hall", "living room"], "living room": ["hall", "kitchen"] },
    smellReaches: { "kitchen": ["hall", "living room"] },
    outOfSight: [["living room", "kitchen"]],
  };

  const beat = { law: "pause", args: { pause: "a beat" } };
  const events = [
    { name: "she opens the oven carefully", actor: "wife", at: 0, law: "swing", moves: ["oven door: shut -> opened carefully"] },
    { name: "he picks up ornament 1", actor: "robot", with: "she opens the oven carefully", ...beat, moves: ["ornament 1: in the box -> in his hand"] },
    { name: "he hangs ornament 1", actor: "robot", after: "he picks up ornament 1", ...beat, moves: ["ornament 1: in his hand -> hung high"] },
    { name: "he picks up ornament 2", actor: "robot", after: "he hangs ornament 1", ...beat, moves: ["ornament 2: in the box -> in his hand"] },
    { name: "he hangs ornament 2", actor: "robot", after: "he picks up ornament 2", ...beat, moves: ["ornament 2: in his hand -> hung high"] },
    { name: "she shuts it again", actor: "wife", after: "she opens the oven carefully", law: "swing", moves: ["oven door: opened carefully -> shut again"] },
    { name: "she calls him", actor: "wife", after: "he hangs ornament 2", ...beat, emits: { sound: "the call" }, moves: ["wife doing: cooking -> calling him"] },
    { name: "he walks to the kitchen", actor: "robot", after: "she calls him", plus: "a reaction beat", law: "walk", args: { to: ["hall middle", "by the oven"] },
      moves: ["robot place: in the living room -> in the hall", "robot place: in the hall -> in the kitchen"] },
    { name: "he bangs the oven open", actor: "robot", after: "he walks to the kitchen", law: "swing", emits: { sound: "the commotion", smell: "the turkey" },
      moves: ["oven door: shut again -> banged open"] },
    { name: "the dog sniffs", actor: "dog", after: "he bangs the oven open", plus: "a while", ...beat, moves: ["dog doing: lying, watching -> sniffing toward the kitchen"] },
  ];

  return { inventory, machines, groups, plan, events };
}
