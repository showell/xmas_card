// Every machine of the card (machines.md, with characters.md's decisions
// since it was written; where they differ characters.md wins). Built by
// v3/world's buildWorld; places name floorplan.mjs's marks.
//
// Where the world layer's physics forces a state machines.md lacks, the
// state is marked WORLD: a prop moves between two marks only in a hand or a
// mouth, on a wearer, or along a physics law's path (audit.mjs (b)).
//
// A prop that machines.md places on another prop (the tree in the truck's
// bed, the bag and the rope around the tree, the ornaments and the star in
// the box, the box on the side table) rides on it ({ on: carrier, at }), so
// it moves with its carrier (v3/world/README.md).

import { ORNAMENTS } from "./inventory.mjs";

const held = (actor, hands) => ({ heldBy: actor, hands });
const worn = (actor, at) => ({ wornBy: actor, at });
const on = (carrier, at = [0, 0, 0]) => ({ on: carrier, at });

// ---- the actors' machines (machines.md 3) ----

const actorMachines = [
  {
    // 3.1. The driveway and the street are rooms of their own (floorplan.mjs),
    // so he has a place for each: driving in on the street, in the cab parked.
    name: "robot place", owner: "robot",
    states: ["on the street", "in the cab", "outdoors", "in the hall", "in the living room", "in the kitchen"],
    initial: "on the street",
    moves: [
      { move: "on the street -> in the cab", guards: [{ on: "truck: arriving -> parked" }] },
      { move: "in the cab -> outdoors", guards: [{ when: "truck: parked" }] },
      // He lifts the bowed tree as his walk in starts, so it is carried in by his crossing.
      { move: "outdoors -> in the hall", guards: [{ when: "front door: open for the tree" }, { when: "tree: carried in" }] },
      "in the hall <-> in the living room",
      { move: "in the hall -> in the kitchen", guards: [{ heard: "the call" }] },
      { move: "in the kitchen -> in the hall", guards: [{ heard: "the last cling" }, { when: "turkey: on the counter" }, { when: "mitts: on the counter" }] },
    ],
    places: { "on the street": "on the street", "in the cab": "the cab", "outdoors": "by the tailgate", "in the hall": "the hall's middle", "in the living room": "the rug", "in the kitchen": "the kitchen's middle" },
  },
  {
    // 3.2.
    name: "robot body", owner: "robot",
    states: ["standing", "thrown back", "flung back", "lying", "sitting, dazed", "entwined, on his feet", "toppled, entwined", "crouched", "jerked back from the steam"],
    initial: "standing",
    moves: [
      { move: "standing -> thrown back", guards: [{ forcedBy: "tree: on the lawn, bagged -> open on the lawn" }] },
      { move: "standing -> flung back", guards: [{ forcedBy: "tree: charged into -> open at the door" }] },
      "thrown back -> lying", "flung back -> lying",
      "lying -> sitting, dazed -> standing",
      { move: "standing -> entwined, on his feet", guards: [{ forcedBy: "bag: loosely around the tree -> on him" }] },
      { move: "entwined, on his feet -> toppled, entwined", guards: [{ when: "bag: on him" }] },
      { move: "toppled, entwined -> lying", guards: [{ on: "bag: on him -> off him, on the lawn" }] },
      { move: "standing <-> crouched", guards: [{ when: "robot place: in the living room" }] },
      { move: "standing -> jerked back from the steam", guards: [{ forcedBy: "oven door: shut again -> banged open" }] },
      "jerked back from the steam -> standing",
    ],
  },
  {
    // 3.3: no final mood; the end is left open (Q15).
    name: "robot mood", owner: "robot", setsTempo: true,
    states: ["hasty", "frustrated", "resourceful"], initial: "hasty",
    moves: ["hasty -> frustrated -> resourceful -> hasty"],
  },
  {
    // 3.4.
    name: "robot face", owner: "robot",
    states: ["neutral", "frustrated", "mild smile", "big smile"], initial: "neutral",
    moves: ["neutral <-> frustrated", "neutral <-> mild smile", "neutral -> big smile", "frustrated -> big smile"],
    final: "big smile",
  },
  {
    // 3.5.
    name: "static charge", owner: "robot",
    states: ["none", "building", "charged", "clinging", "spent"], initial: "none",
    moves: [
      { move: "none -> building", guards: [{ when: "ornament box: across the room" }] },
      { move: "building -> charged", guards: [{ all: "first pass: hung, first pass" }] },
      { move: "charged -> clinging", guards: [{ any: "ornaments: drifting" }] },
      { move: "clinging -> spent", guards: [{ none: "ornaments: on his body | hung, first pass" }, { when: "star: on his antenna" }] },
    ],
    final: "spent",
  },
  {
    // 3.6.
    name: "robot belief", owner: "robot",
    states: ["unaware", "something happened", "blames the dog", "knows it was the cat"], initial: "unaware",
    moves: [
      { move: "unaware -> something happened", guards: [{ heard: "a cling" }] },
      { move: "something happened -> blames the dog", guards: [{ when: "robot place: in the living room" }, { any: "ornaments: at the dog's paws" }] },
      { move: "blames the dog -> knows it was the cat", guards: [{ when: "cat doing: bolting" }] },
    ],
    final: "knows it was the cat",
  },
  {
    // 3.7.
    name: "wife place", owner: "wife",
    states: ["in the hall", "in the kitchen", "in the living room"], initial: "in the hall",
    moves: [
      { move: "in the hall -> in the kitchen", guards: [{ when: "front door: shut against the snow" }] },
      { move: "in the kitchen -> in the hall", guards: [{ heard: "the last cling" }, { when: "bone: in her hand" }, { when: "robot place: in the hall | in the living room" }] },
      { move: "in the hall -> in the living room", guards: [{ when: "robot belief: blames the dog" }] },
    ],
    places: { "in the hall": "at the front door", "in the kitchen": "by the oven", "in the living room": "by the lecture" },
    final: "in the living room",
  },
  {
    // 3.8.
    name: "wife doing", owner: "wife",
    states: ["at the door", "cooking", "calling him", "helping with the turkey", "following him", "stopping the lecture", "rewarding the dog", "hanging the pink one"],
    initial: "at the door",
    moves: [
      { move: "at the door -> cooking", guards: [{ when: "wife place: in the kitchen" }] },
      { move: "cooking -> calling him", guards: [{ when: "cat's food: at the end of the counter" }, { when: "bone: at the end of the counter" }, { when: "oven door: shut again" }] },
      { move: "calling him -> helping with the turkey", guards: [{ when: "robot place: in the kitchen" }] },
      { move: "helping with the turkey -> following him", guards: [{ when: "wife place: in the hall" }] },
      { move: "following him -> stopping the lecture", guards: [{ when: "wife place: in the living room" }] },
      { move: "stopping the lecture -> rewarding the dog", guards: [{ when: "cat place: in the hall" }] },
      { move: "rewarding the dog -> hanging the pink one", guards: [{ when: "bone: with the dog" }] },
    ],
    final: "hanging the pink one",
  },
  {
    // 3.9.
    name: "wife suspicion", owner: "wife",
    states: ["suspects the cat", "has heard the clings", "sure"], initial: "suspects the cat",
    moves: [
      { move: "suspects the cat -> has heard the clings", guards: [{ heard: "a cling" }] },
      { move: "has heard the clings -> sure", guards: [{ none: "ornaments: hung high" }, { when: "pine needle: on the cat's paw" }, { when: "wife place: in the living room" }] },
    ],
    final: "sure",
  },
  {
    // 3.10.
    name: "dog place", owner: "dog",
    states: ["in the hall", "outdoors", "in the living room", "near the tree"], initial: "in the hall",
    moves: [
      { move: "in the hall -> outdoors", guards: [{ when: "front door: open for the dog" }] },
      { move: "outdoors -> in the hall", guards: [{ when: "front door: open for the tree" }, { when: "dog doing: fleeing" }] },
      "in the hall -> in the living room",
      { move: "in the living room -> near the tree", guards: [{ when: "tree: in the stand, leaning west | in the stand, leaning east | in the stand, propped" }] },
    ],
    places: { "in the hall": "inside the front door", "outdoors": "the doorstep", "in the living room": "the dog's spot", "near the tree": "near the tree" },
    final: "near the tree",
  },
  {
    // 3.11.
    name: "dog doing", owner: "dog",
    states: ["watching the lawn", "startled", "fleeing", "lying, watching", "sniffing toward the kitchen", "flinching", "shying", "fetching", "setting down", "lying resigned", "lectured", "rewarded"],
    initial: "watching the lawn",
    moves: [
      { move: "watching the lawn -> startled", guards: [{ when: "bag: on him" }] },
      "startled -> fleeing -> lying, watching",
      { move: "lying, watching -> sniffing toward the kitchen", guards: [{ smelled: "the turkey" }] },
      "sniffing toward the kitchen -> lying, watching",
      { move: "lying, watching -> flinching", guards: [{ any: "ornaments: knocked off" }] },
      { move: "sniffing toward the kitchen -> flinching", guards: [{ any: "ornaments: knocked off" }] },
      "flinching -> shying",
      { move: "shying -> fetching", guards: [{ none: "ornaments: knocked off" }] },
      { move: "fetching -> setting down", guards: [{ any: "ornaments: in the dog's mouth" }] },
      { move: "setting down -> lying resigned", guards: [{ none: "ornaments: in the dog's mouth" }] },
      "lying resigned -> lectured -> rewarded",
    ],
    final: "rewarded",
  },
  {
    // 3.12.
    name: "cat place", owner: "cat",
    states: ["on the sill", "floor", "armchair", "in the tree", "in the hall"], initial: "on the sill",
    moves: [
      { move: "on the sill -> floor", guards: [{ when: "tree: carried in" }] },
      "floor <-> armchair",
      { move: "floor -> in the tree", guards: [{ heard: "the commotion" }, { when: "tree: in the stand, propped" }, { any: "ornaments: hung high" }] },
      { move: "in the tree -> floor", guards: [{ none: "ornaments: hung high" }] },
      { move: "floor -> in the hall", guards: [{ when: "cat doing: bolting" }] },
    ],
    places: { "on the sill": "on the sill", "floor": "the floor by the armchair", "armchair": "on the armchair", "in the tree": "in the tree", "in the hall": "the cat in the hall" },
    final: "in the hall",
  },
  {
    // 3.13.
    name: "cat doing", owner: "cat",
    states: ["watching", "striking", "innocent pose", "caught", "bolting", "gone"], initial: "watching",
    moves: [
      "watching -> striking -> innocent pose -> caught",
      { move: "caught -> bolting", guards: [{ when: "wife suspicion: sure" }] },
      "bolting -> gone",
    ],
    final: "gone",
  },
];

// ---- the props' machines (machines.md 4) ----

const propMachines = [
  {
    // 4.1. He drives it in (the drive law): held in both hands at the wheel,
    // it goes where he goes, and parks with its wheel where it was, nose
    // north; its place is its wheel, so the tree in its bed rides 2.8 m
    // behind and 0.35 m below.
    name: "truck", owner: "truck", movers: ["robot"], means: "hands 2",
    states: ["arriving", "parked"], initial: "arriving",
    moves: ["arriving -> parked"],
    places: { "arriving": held("robot", 2), "parked": "the parked truck" },
    widths: { "arriving": 1.8, "parked": 1.8 },
    final: "parked",
  },
  {
    // 4.2, with WORLD's held states where he moves it between marks, and
    // characters.md's lean (west, then east, then straight). The doorway's
    // escalation (shots.md 4, v1): each shove springs back ("shoved"); the
    // charge ("charged into") springs back and flings him.
    name: "tree", owner: "tree", movers: ["robot"],
    states: ["in the truck", "carried off the truck", "on the lawn, bagged", "open on the lawn", "pushed at the door", "jammed in the doorway", "shoved", "charged into", "open at the door", "loosely re-bagged", "sprung open again", "bagged with a bow", "carried in", "set down in the living room", "open in the living room", "walked up to the stand", "in the stand, leaning west", "in the stand, leaning east", "in the stand, propped"],
    initial: "in the truck",
    moves: [
      { move: "in the truck -> carried off the truck", means: "hands 2", guards: [{ when: "robot place: outdoors" }] },
      { move: "carried off the truck -> on the lawn, bagged", means: "hands 2" },
      { move: "on the lawn, bagged -> open on the lawn", means: "spring", guards: [{ forcedBy: "rope: around the bag -> on the lawn, short" }] },
      { move: "open on the lawn -> pushed at the door", means: "hands 2", guards: [{ when: "front door: open for the tree" }] },
      { move: "pushed at the door -> jammed in the doorway", means: "hands 2" },
      { move: "jammed in the doorway -> shoved", means: "hands 2" },
      { move: "shoved -> jammed in the doorway", means: "spring" },
      { move: "jammed in the doorway -> charged into", means: "hands 2" },
      { move: "charged into -> open at the door", means: "spring" },
      { move: "open at the door -> loosely re-bagged", means: "hands 1", guards: [{ on: "bag: in his hands -> loosely around the tree" }] },
      { move: "loosely re-bagged -> sprung open again", means: "spring" },
      { move: "sprung open again -> bagged with a bow", means: "hands 1", guards: [{ on: "rope: in his hands -> tied in a bow" }] },
      { move: "bagged with a bow -> carried in", means: "hands 2" },
      { move: "carried in -> set down in the living room", means: "hands 2", guards: [{ when: "robot place: in the living room" }] },
      { move: "set down in the living room -> open in the living room", means: "spring", guards: [{ forcedBy: "rope: tied in a bow -> on the living-room floor" }] },
      { move: "open in the living room -> walked up to the stand", means: "hands 2" },
      { move: "walked up to the stand -> in the stand, leaning west", means: "hands 2" },
      { move: "in the stand, leaning west -> in the stand, leaning east", means: "hands 1", guards: [{ on: "medium book: in his hands -> under the stand's west side" }] },
      { move: "in the stand, leaning east -> in the stand, propped", means: "hands 1", guards: [{ on: "smaller book: in his hands -> under the stand's east side" }] },
    ],
    places: {
      "in the truck": on("truck", [0, -2.8, -0.35]),     // in the bed, at its tailgate end
      "carried off the truck": held("robot", 2),
      "on the lawn, bagged": "the tree on the lawn",
      "open on the lawn": "the tree on the lawn",
      "pushed at the door": held("robot", 2),             // WORLD: he drags it by the tip
      "jammed in the doorway": "the tree at the door",
      "shoved": "the tree at the door",
      "charged into": "the tree at the door",
      "open at the door": "the tree at the door",
      "loosely re-bagged": "the tree at the door",
      "sprung open again": "the tree at the door",
      "bagged with a bow": "the tree at the door",
      "carried in": held("robot", 2),
      "set down in the living room": "the tree set down", // WORLD: down before the bow is pulled
      "open in the living room": "the tree set down",
      "walked up to the stand": held("robot", 2),         // WORLD: v1 ~37, he walks it up hand over hand
      "in the stand, leaning west": "in the stand",
      "in the stand, leaning east": "in the stand",
      "in the stand, propped": "in the stand",
    },
    widths: {
      "in the truck": 0.6, "carried off the truck": 0.6, "on the lawn, bagged": 0.6, "open on the lawn": 1.6,
      "pushed at the door": 1.6, "jammed in the doorway": 1.6, "shoved": 1.6, "charged into": 1.6, "open at the door": 1.6, "loosely re-bagged": 0.7,
      "sprung open again": 1.6, "bagged with a bow": 0.6, "carried in": 0.6, "set down in the living room": 0.6,
      "open in the living room": 1.6, "walked up to the stand": 1.6, "in the stand, leaning west": 1.6,
      "in the stand, leaning east": 1.6, "in the stand, propped": 1.6,
    },
    final: "in the stand, propped",
  },
  {
    // 4.3. The bag pops off where the tree lies, so the sproing carries it
    // no distance; after he wriggles free it lies by him, by the door. The
    // second sproing flings it onto him (a fling, in the careless re-bag's
    // act, starting where his hands touched it): it lands after the tree has
    // begun to spring, so it isn't tied to the tree's move at one moment.
    // He works it off by hand (a foot can't reach his head).
    name: "bag", owner: "bag", movers: ["robot"],
    states: ["around the tree", "on the lawn", "in his hands", "loosely around the tree", "on him", "off him, on the lawn", "under the bow", "on the living-room floor"],
    initial: "around the tree",
    moves: [
      { move: "around the tree -> on the lawn", means: "spring", guards: [{ forcedBy: "tree: on the lawn, bagged -> open on the lawn" }] },
      { move: "on the lawn -> in his hands", means: "hands 1" },
      { move: "in his hands -> loosely around the tree", means: "hands 1", guards: [{ on: "tree: open at the door -> loosely re-bagged" }] },
      { move: "loosely around the tree -> on him", means: "spring" },
      { move: "on him -> off him, on the lawn", means: "hands 1" },
      { move: "off him, on the lawn -> in his hands", means: "hands 1" },
      { move: "in his hands -> under the bow", means: "hands 1", guards: [{ on: "tree: sprung open again -> bagged with a bow" }] },
      { move: "under the bow -> on the living-room floor", means: "spring", guards: [{ forcedBy: "rope: tied in a bow -> on the living-room floor" }] },
    ],
    places: {
      "around the tree": on("tree"),
      "on the lawn": "the tree on the lawn",
      "in his hands": held("robot", 1),
      "loosely around the tree": "the tree at the door",
      "on him": worn("robot", "head"),
      "off him, on the lawn": "the bag off him",
      "under the bow": on("tree"),
      "on the living-room floor": "the living-room floor by the tree",
    },
    final: "on the living-room floor",
  },
  {
    // 4.4. He sets the rope down by the door while he re-bags carelessly
    // (decided: the hands rule makes him; the bag and the tree take both).
    name: "rope", owner: "rope", movers: ["robot"],
    states: ["around the bag", "on the lawn, short", "in his hands", "by the door", "tied in a bow", "on the living-room floor"],
    initial: "around the bag",
    moves: [
      { move: "around the bag -> on the lawn, short", means: "hands 1" },
      { move: "on the lawn, short -> in his hands", means: "hands 1" },
      { move: "in his hands -> by the door", means: "hands 1" },
      { move: "by the door -> in his hands", means: "hands 1" },
      { move: "in his hands -> tied in a bow", means: "hands 1" },
      { move: "tied in a bow -> on the living-room floor", means: "hands 1", guards: [{ when: "robot place: in the living room" }] },
    ],
    places: {
      "around the bag": on("bag"),
      "on the lawn, short": "the tree on the lawn",
      "in his hands": held("robot", 1),
      "by the door": "the rope by the door",
      "tied in a bow": on("tree"),
      "on the living-room floor": "the living-room floor by the tree",
    },
    final: "on the living-room floor",
  },
  {
    // 4.5. His chest hatch, his tool stash.
    name: "scissors", owner: "scissors", movers: ["robot"], means: "hands 1",
    states: ["in the hatch", "in his hand", "on the lawn"], initial: "in the hatch",
    moves: ["in the hatch -> in his hand -> on the lawn"],
    places: { "in the hatch": worn("robot", "chest"), "in his hand": held("robot", 1), "on the lawn": "the scissors on the lawn" },
    widths: { "in the hatch": 0.2, "in his hand": 0.2, "on the lawn": 0.2 },
    final: "on the lawn",
  },
  {
    // 4.6.
    name: "front door", owner: "front door",
    states: ["shut", "open for the dog", "shut against the snow", "open for the tree", "shut behind him"], initial: "shut",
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
    // 4.7. The ornaments and the star ride in it; it rides on the side table's top.
    name: "ornament box", owner: "ornament box", movers: ["robot"], means: "hands 2",
    states: ["across the room", "in his arms", "on the side table"], initial: "across the room",
    moves: [
      { move: "across the room -> in his arms", guards: [{ when: "side table: next to the tree" }, { when: "static charge: spent" }] },
      "in his arms -> on the side table",
    ],
    places: { "across the room": "across the room", "in his arms": held("robot", 2), "on the side table": on("side table") },
    final: "on the side table",
  },
  {
    // 4.8.
    name: "side table", owner: "side table", movers: ["robot"], means: "hands 2",
    states: ["beside the armchair", "in his arms", "next to the tree"], initial: "beside the armchair",
    moves: [
      { move: "beside the armchair -> in his arms", guards: [{ when: "robot mood: resourceful" }] },
      "in his arms -> next to the tree",
    ],
    places: { "beside the armchair": "beside the armchair", "in his arms": held("robot", 2), "next to the tree": "next to the tree" },
    widths: { "beside the armchair": 0.5, "in his arms": 0.5, "next to the tree": 0.5 }, heightMetres: 0.6,
    final: "next to the tree",
  },
  {
    // 4.9.
    name: "mitts", owner: "mitts",
    states: ["at hand", "in her hands", "on his hands", "on the counter"], initial: "at hand",
    moves: [
      { move: "at hand -> in her hands", movers: ["wife"], means: "hands 2", guards: [{ when: "wife doing: calling him | helping with the turkey" }] },
      { move: "in her hands -> on his hands", movers: ["wife"], means: "hands 2", guards: [{ when: "robot place: in the kitchen" }, { when: "oven door: banged open" }] },
      { move: "on his hands -> on the counter", movers: ["robot"], means: "hands 2", guards: [{ when: "turkey: on the counter" }] },
    ],
    places: { "at hand": "the mitts at hand", "in her hands": held("wife", 2), "on his hands": worn("robot", "hands"), "on the counter": "the mitts on the counter" },
    final: "on the counter",
  },
  {
    // 4.10.
    name: "turkey", owner: "turkey", movers: ["robot"], means: "hands 2",
    states: ["in the oven", "in his mitts", "on the counter"], initial: "in the oven",
    moves: [
      { move: "in the oven -> in his mitts", guards: [{ when: "mitts: on his hands" }, { when: "oven door: banged open" }] },
      "in his mitts -> on the counter",
    ],
    places: { "in the oven": { inside: "oven" }, "in his mitts": held("robot", 2), "on the counter": "the turkey on the counter" },
    final: "on the counter",
  },
  {
    // 4.11.
    name: "oven door", owner: "oven door",
    states: ["shut", "opened carefully", "shut again", "banged open", "shut behind him"], initial: "shut",
    moves: [
      { move: "shut -> opened carefully", movers: ["wife"], means: "hands 1", guards: [{ when: "wife doing: cooking" }] },
      { move: "opened carefully -> shut again", movers: ["wife"], means: "hands 1" },
      { move: "shut again -> banged open", movers: ["robot"], means: "hands 1", guards: [{ when: "robot place: in the kitchen" }] },
      { move: "banged open -> shut behind him", movers: ["wife"], means: "hands 1", guards: [{ when: "turkey: in his mitts" }] },
    ],
    openStates: ["opened carefully", "banged open"],
    final: "shut behind him",
  },
  {
    // 4.12.
    name: "fridge door", owner: "fridge door", movers: ["wife"], means: "hands 1",
    states: ["shut", "open", "shut again"], initial: "shut",
    moves: ["shut -> open -> shut again"],
    openStates: ["open"],
    final: "shut again",
  },
  {
    // 4.13.
    name: "cat's food", owner: "cat's food", movers: ["wife"],
    states: ["in the refrigerator", "in her hands", "at the end of the counter"], initial: "in the refrigerator",
    moves: [
      { move: "in the refrigerator -> in her hands", means: "hands 2", guards: [{ when: "fridge door: open" }] },
      { move: "in her hands -> at the end of the counter", means: "hands 2" },
    ],
    places: { "in the refrigerator": { inside: "fridge" }, "in her hands": held("wife", 2), "at the end of the counter": "the cat's food's spot" },
    final: "at the end of the counter",
  },
  {
    // 4.14.
    name: "bone", owner: "bone", movers: ["wife"], means: "hands 1",
    states: ["in the jar", "in her hand", "at the end of the counter", "with the dog"], initial: "in the jar",
    moves: ["in the jar -> in her hand", "in her hand <-> at the end of the counter", "in her hand -> with the dog"],
    places: { "in the jar": "in the bone jar", "in her hand": held("wife", 1), "at the end of the counter": "the bone's spot", "with the dog": "the bone by the dog" },
    final: "with the dog",
  },
  {
    // 4.15.
    name: "pine needle", owner: "pine needle", movers: ["cat"], means: "paw",
    states: ["on the tree", "on the cat's paw"], initial: "on the tree",
    moves: [{ move: "on the tree -> on the cat's paw", guards: [{ when: "cat place: in the tree" }] }],
    places: { "on the tree": "the pine needle on the tree", "on the cat's paw": worn("cat", "paw") },
    final: "on the cat's paw",
  },
  {
    // 4.16. Its own first trip (R4); the zap takes it to his antenna.
    name: "star", owner: "star", movers: ["robot"],
    states: ["on top of the ornaments", "in his hand", "on the treetop", "on his antenna"], initial: "on top of the ornaments",
    moves: [
      { move: "on top of the ornaments -> in his hand", means: "hands 1", guards: [{ when: "tree: in the stand, propped" }] },
      { move: "in his hand -> on the treetop", means: "hands 1" },
      { move: "on the treetop -> on his antenna", means: "static", guards: [{ forcedBy: "static charge: charged -> clinging" }] },
    ],
    places: { "on top of the ornaments": on("ornament box", [0, 0, 0.3]), "in his hand": held("robot", 1), "on the treetop": "the treetop", "on his antenna": worn("robot", "antenna") },
    final: "on his antenna",
  },
  ...["medium", "smaller"].map((size) => ({
    // 4.17, with characters.md's two books: the medium one under the west
    // side (too big: it leans east), the smaller under the east side.
    name: `${size} book`, owner: `${size} book`, movers: ["robot"], means: "hands 1",
    states: ["on the shelf", "in his hands", size === "medium" ? "under the stand's west side" : "under the stand's east side"], initial: "on the shelf",
    moves: [
      "on the shelf -> in his hands",
      { move: `in his hands -> ${size === "medium" ? "under the stand's west side" : "under the stand's east side"}`, guards: [{ when: `tree: ${size === "medium" ? "in the stand, leaning west" : "in the stand, leaning east"}` }] },
    ],
    places: { "on the shelf": `the ${size} book on the shelf`, "in his hands": held("robot", 1), [size === "medium" ? "under the stand's west side" : "under the stand's east side"]: size === "medium" ? "under the stand's west side" : "under the stand's east side" },
    final: size === "medium" ? "under the stand's west side" : "under the stand's east side",
  })),
];

// ---- the ornaments (machines.md 6), one machine each from its template ----

const colourOf = (name) => name.replace(" ornament", "");
const FIRST_PASS = ORNAMENTS.slice(0, 8);
const LOW = ORNAMENTS.slice(8);
const DRIFTER = ORNAMENTS[7];
const PINK = "pink ornament";

function ornament(name) {
  const c = colourOf(name);
  const box = on("ornament box", [0, 0, 0.2]);
  const firstPickup = { move: "in the box -> in his hand", movers: ["robot"], means: "hands 1", guards: [{ when: "ornament box: across the room" }, { when: "star: on the treetop" }] };
  const firstHang = { move: "in his hand -> hung, first pass", movers: ["robot"], means: "hands 1", guards: [{ when: "static charge: building" }] };
  if (name === PINK) {
    return {
      name, owner: name,
      states: ["in the box", "in his hand", "hung, first pass", "caught on his back", "in her hand", "hung by her"], initial: "in the box",
      moves: [
        firstPickup, firstHang,
        { move: "hung, first pass -> caught on his back", movers: ["robot"], means: "static", guards: [{ forcedBy: "static charge: charged -> clinging" }] },
        { move: "caught on his back -> in her hand", movers: ["wife"], means: "hands 1", guards: [{ when: "wife doing: hanging the pink one" }, { when: "robot face: big smile" }] },
        { move: "in her hand -> hung by her", movers: ["wife"], means: "hands 1" },
      ],
      places: { "in the box": box, "in his hand": held("robot", 1), "hung, first pass": `${c} first hook`, "caught on his back": worn("robot", "back"), "in her hand": held("wife", 1), "hung by her": "pink's last hook" },
      widths: Object.fromEntries(["in the box", "in his hand", "hung, first pass", "caught on his back", "in her hand", "hung by her"].map((s) => [s, 0.08])),
      final: "hung by her",
    };
  }
  if (LOW.includes(name)) {
    return {
      name, owner: name, movers: ["robot"], means: "hands 1",
      states: ["in the box", "in his hand", "hung low"], initial: "in the box",
      moves: [{ move: "in the box -> in his hand", guards: [{ when: "ornament box: on the side table" }] }, "in his hand -> hung low"],
      places: { "in the box": box, "in his hand": held("robot", 1), "hung low": `${c} low hook` },
      widths: { "in the box": 0.08, "in his hand": 0.08, "hung low": 0.08 },
      final: "hung low",
    };
  }
  // Peeled, high (and the drifter, which must drift before the zap).
  const states = ["in the box", "in his hand", "hung, first pass", ...(name === DRIFTER ? ["drifting"] : []), "on his body", "hung high", "knocked off", "at the dog's paws", "in the dog's mouth", "at the tree's foot"];
  const zap = name === DRIFTER
    ? [{ move: "hung, first pass -> drifting", movers: ["robot"], means: "static", guards: [{ when: "static charge: charged" }] },
       { move: "drifting -> on his body", movers: ["robot"], means: "static", guards: [{ forcedBy: "static charge: charged -> clinging" }] }]
    : [{ move: "hung, first pass -> on his body", movers: ["robot"], means: "static", guards: [{ forcedBy: "static charge: charged -> clinging" }] }];
  return {
    name, owner: name, states, initial: "in the box",
    moves: [
      // Out of the box twice, by one move of the table: the first pass (box
      // across the room, star up) and the re-hang (box on the side table,
      // star on his antenna).
      { move: "in the box -> in his hand", movers: ["robot"], means: "hands 1", guards: [{ when: "ornament box: across the room | on the side table" }, { when: "star: on the treetop | on his antenna" }] },
      firstHang, ...zap,
      { move: "on his body -> in the box", movers: ["robot"], means: "hands 1", guards: [{ when: "static charge: clinging" }, { when: "ornament box: across the room" }] },
      { move: "in his hand -> hung high", movers: ["robot"], means: "hands 1", guards: [{ none: "low ones: in the box | in his hand" }, { when: "ornament box: on the side table" }] },
      { move: "hung high -> knocked off", movers: ["cat"], means: "paw", guards: [{ when: "cat place: in the tree" }] },
      { move: "knocked off -> at the dog's paws", movers: ["cat"], means: "gravity" },
      { move: "at the dog's paws -> in the dog's mouth", movers: ["dog"], means: "mouth" },
      { move: "in the dog's mouth -> at the tree's foot", movers: ["dog"], means: "mouth" },
    ],
    places: {
      "in the box": box, "in his hand": held("robot", 1), "hung, first pass": `${c} first hook`, ...(name === DRIFTER ? { "drifting": `${c} first hook` } : {}),
      "on his body": worn("robot", "chest"), "hung high": `${c} high hook`, "knocked off": `${c} high hook`,
      "at the dog's paws": { resting: true }, "in the dog's mouth": { heldBy: "dog", mouth: true }, "at the tree's foot": "the tree's foot",
    },
    widths: Object.fromEntries(states.map((s) => [s, 0.08])),
    final: "at the dog's paws | at the tree's foot",
  };
}

export const GROUPS = {
  "ornaments": [...ORNAMENTS],
  "first pass": [...FIRST_PASS],
  "low ones": [...LOW],
  "high ones": ORNAMENTS.filter((o) => !LOW.includes(o) && o !== PINK),
  "books": ["medium book", "smaller book"],
};

export function machines() {
  return [...actorMachines, ...propMachines, ...ORNAMENTS.map(ornament)];
}
