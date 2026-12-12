// The cast, the machines and the problems: story-plan.md sections 1 to 3,
// written out as data. Scene files add their events to `Story.scenes`.
//
// Lane 1 writes the machines scenes 1 and 2 touch (and the cat's and the
// magnetism, whose states those scenes end in); the props of scenes 3 to 8
// (ornaments, box, books, mitts, turkey, plate, fridge and oven doors, the
// kitchen clock) come with their scenes.
"use strict";

const Story = (() => {
  // The characters: their two traits (a choice's reason names one), their
  // tempo (the robot's comes from his mood), and where each stands when the
  // card starts. Anything else that has events is a prop.
  const characters = {
    robot: { traits: ["hasty", "resourceful"], tempo: "mood", start: "cab" },
    wife: { traits: ["sensible", "wise"], tempo: 1.0, start: "door east" },
    dog: { traits: ["loyal", "friendly"], tempo: 1.0, start: "hall" },
    cat: { traits: ["mischievous", "cunning"], tempo: 1.15, start: "sill" },
  };
  // The ornaments (scenes 3 to 8): twelve for the tree, and the stray the
  // blame gag spills. Each is its own machine, named by its colour.
  const ornaments = ["gold", "silver", "white", "green", "red", "purple", "blue", "orange", "teal", "bronze", "cream", "pink", "stray"];
  const props = ["front door", "truck", "tree", "netting", "scissors", "shears", "fridge door", "oven door", ...ornaments];
  // The characters each prop's event may move (`args.who`): the tree flings
  // him (2.8). A character's event moves only its own body.
  const propMovers = { tree: ["robot"] };

  // The robot's mood moves and their guards (story-plan.md section 2). Every
  // mood move is on one of his own events (`by`).
  const mood = {
    name: "robot mood", initial: "hasty", by: { actors: ["robot"] },
    states: ["hasty", "frustrated", "resourceful", "sheepish", "content"],
    moves: [
      ["hasty -> frustrated", { rule: "at a setback to him" }],
      "frustrated -> resourceful",
      "resourceful -> hasty",
      ["resourceful -> frustrated", { rule: "a reply" }],
      ["frustrated -> hasty", { rule: "a reply to another actor" }],
      ["frustrated -> sheepish", { rule: "scene 8" }],
      ["sheepish -> content", { rule: "scene 8" }],
    ],
  };

  const machines = [
    { name: "front door", initial: "shut", states: ["shut", "open"], moves: ["shut <-> open"], by: { actors: ["front door"], law: "swing" } },
    { name: "truck", initial: "driving", states: ["driving", "parked"], moves: ["driving -> parked"] },
    { name: "tree", initial: "in the truck",
      states: ["in the truck", "carried bagged", "lying bagged", "lying open", "jammed", "half bagged", "in the stand, leaning", "in the stand, upright", "in the stand, firm"],
      moves: [
        "in the truck -> carried bagged -> lying bagged -> lying open",
        "lying open <-> jammed",
        "lying open <-> half bagged",
        "half bagged -> lying bagged",
        "lying open -> lying bagged",
        "lying bagged -> carried bagged",
        "lying open -> in the stand, leaning",
        "in the stand, leaning <-> in the stand, upright",
        "in the stand, upright -> in the stand, firm",
      ], final: "in the stand, firm" },
    { name: "netting", initial: "tight on the tree",
      states: ["tight on the tree", "heap", "in his hands", "half on, from the base", "flying", "on him", "on the tree, tied"],
      // Both re-bags start at the trunk, so the branches fold flat with the
      // grain; the first flies off because he lets go before the knot.
      moves: [
        "tight on the tree -> heap",
        "heap -> in his hands -> half on, from the base -> flying -> on him -> heap",
        "heap -> half on, from the base -> on the tree, tied -> heap",
      ] },
    { name: "scissors", initial: "in the hatch", states: ["in the hatch", "in his hand", "bent", "on the lawn"], moves: ["in the hatch -> in his hand -> bent -> on the lawn"] },
    // Off the lawn, the shears come up to his palm only by the magnet: he
    // never bends for them (2.16b).
    { name: "shears", initial: "in the truck bed", states: ["in the truck bed", "in his hands", "on the lawn", "in his hatch"],
      moves: ["in the truck bed -> in his hands -> on the lawn", ["on the lawn -> in his hands", { when: "magnetism: on" }], "in his hatch <-> in his hands"] },
    // His magnetism: off until he thumbs the slider on his forearm at the
    // lawn (2.16a), and leaves it on; he turns it off for good at 4.9 (the
    // problem "his magnetism is on" holds it off to the end). Only his own
    // events switch it, so it is never simply on.
    { name: "magnetism", initial: "off", states: ["off", "on"], moves: ["off -> on -> off"], by: { actors: ["robot"] }, final: "off" },
    { name: "robot place", initial: "in the cab", states: ["in the cab", "outdoors", "in the hall", "in the living room", "in the kitchen"],
      moves: ["in the cab -> outdoors", "outdoors <-> in the hall", "in the hall <-> in the living room", "in the hall <-> in the kitchen"] },
    { name: "robot body", initial: "standing", states: ["standing", "crouched", "sitting", "lying", "tangled"],
      moves: ["standing <-> crouched", "standing -> lying -> sitting -> standing", "standing -> tangled -> lying"] },
    mood,
    { name: "wife place", initial: "in the hall", states: ["in the hall", "in the kitchen", "in the living room"],
      moves: ["in the hall <-> in the kitchen", "in the hall <-> in the living room"] },
    { name: "wife doing", initial: "cooking", anyToAny: true, by: { actors: ["wife"] },
      states: ["idle", "at the door", "cooking", "at the oven", "helping", "carving", "bringing the slice", "reading the room", "rewarding"] },
    { name: "dog place", initial: "in the hall", states: ["in the hall", "outdoors", "in the living room"],
      moves: ["in the hall <-> outdoors", "in the hall <-> in the living room"] },
    { name: "dog attitude", initial: "alert", anyToAny: true,
      states: ["eager", "watching", "startled", "bolting", "frightened", "uneasy", "settled", "alert", "underfoot", "blamed", "curious", "flinching", "pleading", "cowering", "lectured", "rewarded"] },
    // He starts on the front window's sill, resting and watching the lawn,
    // never mentioned until scene 3 (3.4a), when he leaves it for the armchair.
    { name: "cat place", initial: "on the sill", states: ["on the sill", "armchair", "floor", "in the tree", "treetop", "hall"],
      moves: ["on the sill -> floor", "armchair -> floor -> in the tree -> treetop -> floor -> armchair", "floor -> hall"] },
    { name: "cat attitude", initial: "resting", states: ["resting", "scheming", "pleased", "innocent", "caught", "startled", "fled"],
      moves: ["resting -> scheming -> pleased -> innocent -> caught -> startled -> fled"] },
    { name: "cat paw", initial: "clean", states: ["clean", "glittery"], moves: ["clean -> glittery"] },
    // Scenes 3 to 8.
    { name: "fridge door", initial: "shut", states: ["shut", "open"], moves: ["shut <-> open"], by: { actors: ["fridge door"], law: "swing" } },
    { name: "oven door", initial: "shut", states: ["shut", "open"], moves: ["shut <-> open"], by: { actors: ["oven door"], law: "swing" } },
    // The stand's screws: he screws them in fast and uneven (3.10); the
    // books make up for it, and the screws stay as they are.
    { name: "stand screws", initial: "loose", states: ["loose", "uneven"], moves: ["loose -> uneven"] },
    // The magnet in his chest plate glows only while his magnetism is on.
    { name: "chest plate", initial: "dark", states: ["dark", "glowing"], moves: [["dark -> glowing", { when: "magnetism: on" }], "glowing -> dark"] },
    // Knocked over by the blame gag, he rights it as he blames the dog (3.15).
    { name: "ornament box", initial: "full", states: ["full", "knocked", "righted", "empty", "on the side table"],
      moves: ["full -> knocked -> righted -> empty -> on the side table", "full -> empty"] },
    { name: "book 1", initial: "on the side table", states: ["on the side table", "in his hand", "under the stand"], moves: ["on the side table -> in his hand -> under the stand"] },
    { name: "book 2", initial: "on the side table", states: ["on the side table", "in his hand", "under the stand"], moves: ["on the side table -> in his hand -> under the stand"] },
    // The plan's mitts start "in her hands"; here they hang by the oven
    // until she takes them (5.7).
    // She pulls them on (5.7), slips them off to hold them out to him (6.1b).
    { name: "mitts", initial: "by the oven", states: ["by the oven", "on her hands", "in her hands", "on his hands", "on the counter"], moves: ["by the oven -> on her hands -> in her hands -> on his hands -> on the counter"] },
    { name: "turkey", initial: "roasting", states: ["roasting", "done", "in the oven, gripped", "in his mitts", "on the counter", "carved"],
      moves: ["roasting -> done -> in the oven, gripped -> in his mitts -> on the counter -> carved"] },
    { name: "plate", initial: "in the kitchen", states: ["in the kitchen", "in her hand", "with the dog"], moves: ["in the kitchen -> in her hand -> with the dog"] },
    ...ornaments.map((name) => ({ name, initial: "in the box",
      states: ["in the box", "in his hand", "hung high", "hung low", "rolling", "by the rug", "stuck to him", "dangling from his back", "falling", "smashed", "on the dog's ear", "in her hand", "held up"],
      moves: [
        "in the box -> in his hand",
        "in his hand -> hung high", "in his hand -> hung low",
        // Only a magnet pulls an ornament off its hook onto him.
        ["hung high -> stuck to him", { when: "magnetism: on" }], ["hung low -> stuck to him", { when: "magnetism: on" }],
        "stuck to him -> in his hand",
        // A hook catching the bolt on his back: mechanical, no magnet.
        "hung low -> dangling from his back -> in her hand",
        "hung high -> falling", "falling -> smashed", "falling -> on the dog's ear -> in her hand",
        "in her hand -> hung high",
        "in the box -> rolling -> by the rug", "by the rug <-> held up",
      ] })),
  ];

  // Which machine holds each character's place, and the region each of its
  // states means: a room (world.js's name), "outdoors", or a place box
  // (FloorPlan.placeBoxes). Several states may share a region ("in the
  // tree" and "treetop" differ in height, not on the floor). A path's place
  // moves take effect as it crosses an opening or one of its machine's
  // boxes, and the continuity check holds every place machine to the region
  // its character stands in: inside a box its machine names, else its room.
  const placeMachines = { robot: "robot place", wife: "wife place", dog: "dog place", cat: "cat place" };
  const placeRegions = {
    "robot place": { "in the cab": "the cab", "outdoors": "outdoors", "in the hall": "hall", "in the living room": "living room", "in the kitchen": "kitchen" },
    "wife place": { "in the hall": "hall", "in the kitchen": "kitchen", "in the living room": "living room" },
    "dog place": { "in the hall": "hall", "outdoors": "outdoors", "in the living room": "living room" },
    "cat place": { "on the sill": "the front window sill", "armchair": "the armchair", "floor": "living room", "in the tree": "the tree", "treetop": "the tree", "hall": "hall" },
  };

  // Who may open or shut a door: the cause of a door's swing is an event of
  // one of these, standing at it, that acts on the door (`acts: "front
  // door"`) with one of the door acts (`does`), each the state it swings
  // the door to. Running up to a door or waving at it is not an act on it.
  const doorOpeners = ["robot", "wife"];
  const doorActs = { opens: "open", shoves: "open", shuts: "shut", heels: "shut" };
  // What a character's consequence may do (`does`): involuntary acts only,
  // the body or face reacting to what happened. Anything a character
  // decides, a glare or a toss included, is a choice and needs a reason.
  const involuntary = ["falls", "sits up", "blinks", "shivers", "fumes", "gapes", "realizes", "light bulb", "palms face",
    // Scenes 3 to 8: a stumble over the dog, a sigh at the box, his first smile.
    "staggers", "sighs", "smiles"];
  // The noises of the kitchen that cover the cat: a swipe (`does: "swipes"`)
  // is timed `with` a mark that has a sound, of an event in the kitchen (a
  // character standing there, or one of these props).
  const kitchenProps = ["oven door", "fridge door"];
  // Flights: a pet runs away only from a startle. Each flight state is
  // reached only from `startled`, entered by an event timed with its cause
  // and shown on screen at least STARTLE_SHOWN before the flight (the check
  // `startle`, check.mjs and art_checks.mjs).
  const flights = { "dog attitude": "bolting", "cat attitude": "fled" };
  // The front door's swing, world.js's own (its doorOpen swings for 0.45 s).
  const frontDoorSwing = 0.45;

  // The problems (story-plan.md section 3): whose problem it is, what must
  // stay true once solved, and until when (`"the end"`, or an anchor:
  // `{ after: id }`).
  const problems = {
    "the knot": { owner: "robot", stays: { machine: "netting", not: "tight on the tree" }, until: "the end" },
    "the door is shut": { owner: "robot", stays: { machine: "front door", is: "open" }, until: { after: "2.30" } },
    "the open tree won't fit the door": { owner: "robot", stays: { machine: "tree", not: "jammed" }, until: "the end" },
    "tangled in the netting": { owner: "robot", stays: { machine: "netting", not: "on him" }, until: "the end" },
    // Scenes 3 to 8.
    "the tree won't stand straight": { owner: "robot", stays: { machine: "tree", is: "in the stand, firm" }, until: "the end" },
    // A magnet pulls only while it is on (the guards on "stuck to him" and
    // "glowing"); off is final, so no magnetic effect can follow the fix.
    "his magnetism is on": { owner: "robot", stays: { machine: "magnetism", is: "off" }, until: "the end" },
    // His look into the box (5.4): still more to hang, and it drags on.
    "the long re-hang": { owner: "robot", stays: { machine: "ornament box", not: "full" }, until: "the end" },
    "the pan is hot": { owner: "robot", stays: { machine: "mitts", is: "on his hands" }, until: { with: "6.20" } },
    "the turkey is heavy": { owner: "robot", stays: { machine: "turkey", not: "in the oven, gripped" }, until: "the end" },
    // He walks in on the wreck (7.5a); she sets the tree right (8.15).
    "the wrecked tree": { owner: "robot", stays: { machine: "green", is: "hung high" }, until: "the end" },
    "he trusts the cat": { owner: "robot", stays: { machine: "cat attitude", is: "fled" }, until: "the end" },
  };

  return { characters, props, propMovers, machines, flights, placeMachines, placeRegions, doorOpeners, doorActs, involuntary, kitchenProps, frontDoorSwing, problems, ornaments, scenes: {} };
})();
