// Scene 1, the outdoors: from the truck pulling in to the heel kick that
// shuts the front door (characters.md, the robot's mishaps 1 and 2, the
// dog's beat 1, the wife's beat 1, the cat's beat 1; shots.md, scene 1's
// shots 1 to 9). Events for v3/world's solveStory on the card's world
// (inventory.mjs, machines.mjs, floorplan.mjs). Times come from anchors and
// laws only; gestures and faces are names, drawn later.
//
// Each beat carries its `reason`, the story's why, for the beat sheet
// (tools/beats.mjs); `events()` gives them without it, for solveStory.
//
// Where the world has no motion a beat needs, the beat says so (WORLD):
// the sproing and the charge throw him back where he stands (the fall law
// tips him over; no law carries a body backward), and his head turns are his
// body's facing.

const beat = { law: "pause", args: { pause: "a beat" } };
const aWhile = { law: "pause", args: { pause: "a while" } };
const walk = (...to) => ({ law: "walk", args: { to } });
const run = (...to) => ({ law: "run", args: { to } });
const carry = (...to) => ({ law: "carry", args: { to } });

const BEATS = [
  // ---- Shot 1: the arrival, one establishing wide ----
  { name: "the truck pulls in", actor: "robot", at: 0, law: "drive", args: { to: ["the turn in", "the cab"] },
    reason: "characters.md, mishap 1: he comes home with the tree; shots.md 1: the truck pulls in",
    moves: ["robot place: on the street -> in the cab", "truck: arriving -> parked"] },
  { name: "the cat watches from the sill", actor: "cat", with: "the truck pulls in", ...aWhile, facing: "halfway", gesture: "watches the lawn, a slow blink",
    reason: "the cat 1: he rests on the window sill, watching them" },
  { name: "she opens the front door", actor: "wife", after: "the truck pulls in", plus: "a beat", law: "swing", gesture: "opens the door",
    reason: "the wife 1: she lets the dog out to greet him",
    moves: ["front door: shut -> open for the dog"] },
  { name: "the dog trots out", actor: "dog", after: "she opens the front door", ...walk("the doorstep"), gesture: "trots out, tail up",
    reason: "the dog 1: he comes out to greet the robot",
    moves: ["dog place: in the hall -> outdoors"] },
  { name: "she shuts the door against the snow", actor: "wife", after: "the dog trots out", law: "swing", gesture: "shuts the door",
    reason: "the wife 1: she closes the door behind him, because it's snowing",
    moves: ["front door: open for the dog -> shut against the snow"] },
  { name: "she walks to the kitchen", actor: "wife", after: "she shuts the door against the snow", plus: "a beat", ...walk("by the kitchen door", "the kitchen's middle", "by the oven"),
    reason: "the wife, where she is: she walks to the kitchen off camera",
    moves: ["wife place: in the hall -> in the kitchen", { move: "wife doing: at the door -> cooking", at: "end" }] },

  // ---- Shot 2: the greeting and the knot ----
  { name: "he gets out of the cab", actor: "robot", after: "the truck pulls in", plus: "a beat", ...walk("the cab door", "behind the truck", "by the tailgate"),
    reason: "hasty: out and round to the tailgate",
    moves: ["robot place: in the cab -> outdoors"] },
  { name: "he lifts the bagged tree off the truck", actor: "robot", after: "he gets out of the cab", ...beat, gesture: "lifts it without effort", facing: "behind the truck",
    reason: "mishap 1: real robot muscles; he lifts the whole tree off the truck without effort",
    moves: ["tree: in the truck -> carried off the truck"] },
  { name: "he carries it toward the door", actor: "robot", after: "he lifts the bagged tree off the truck", ...carry("halfway"), gesture: "carries the bagged tree",
    reason: "mishap 1: he carries it toward the front door; strong, but the tree is heavy too" },
  { name: "the dog bounds up", actor: "dog", with: "he carries it toward the door", plus: "a beat", ...run("where the dog greets him"), gesture: "bounds up, tail wagging",
    reason: "the dog 1: he bounds up during the carry" },
  { name: "he gives the dog a warm look", actor: "robot", after: "the dog bounds up", ...beat, facing: "where the dog greets him", face: "warm look",
    reason: "mishap 1: a warm look, no pat: he is busy, already tired, thinking only about the knot" },
  { name: "he sets the tree down, tired", actor: "robot", after: "he carries it toward the door", ...beat, facing: "the tree on the lawn", gesture: "sets it down, tired",
    reason: "mishap 1: about halfway to the door he is tired enough to set it down on the lawn, and starts on it right there",
    moves: ["tree: carried off the truck -> on the lawn, bagged"] },
  { name: "the dog sits to watch", actor: "dog", after: "the dog bounds up", ...beat, facing: "the tree on the lawn", gesture: "sits, watching",
    reason: "the dog 1: he watches the tree escapade; he never looks away for more than a moment" },
  { name: "he tugs at the knot", actor: "robot", after: "he sets the tree down, tired", ...beat, gesture: "tugs at the knot",
    reason: "mishap 1: he tries to get the rope off: he tugs" },
  { name: "he takes the scissors from his chest hatch", actor: "robot", after: "he tugs at the knot", ...beat, gesture: "opens his chest hatch, takes the scissors",
    reason: "mishap 1: the dull scissors from the hatch on his chest, his tool stash",
    moves: ["scissors: in the hatch -> in his hand"] },
  { name: "the first snip fails", actor: "robot", after: "he takes the scissors from his chest hatch", ...beat, gesture: "snips; the dull blades slip",
    reason: "mishap 1: a couple of snips fail" },
  { name: "the second snip fails", actor: "robot", after: "the first snip fails", ...beat, gesture: "snips harder, hamming it a little", face: "frustrated",
    reason: "mishap 1: his frustration builds (he may ham it a little)",
    moves: ["robot face: neutral -> frustrated"] },
  { name: "the third snip cuts", actor: "robot", after: "the second snip fails", ...beat, gesture: "snips; the rope parts; he lets the scissors drop", face: "frustrated",
    reason: "mishap 1: the scissors cut the rope on the third snip, and he drops them on the lawn, where they stay",
    moves: ["rope: around the bag -> on the lawn, short", "scissors: in his hand -> on the lawn"] },

  // ---- Shot 3: the first sproing ----
  { name: "the first sproing", actor: "robot", of: "the third snip cuts", after: "the third snip cuts", law: "spring",
    reason: "mishap 1: the tree springs open, earned by that struggle; the bag pops off onto the ground",
    moves: [{ move: "tree: on the lawn, bagged -> open on the lawn", at: "start" }, { move: "bag: around the tree -> on the lawn", at: "start" }] },
  { name: "he is thrown back", actor: "robot", of: "the third snip cuts", after: "the third snip cuts", law: "fall", gesture: "thrown back south, falling",
    reason: "mishap 1: the sproing throws him backward (WORLD: he falls where he stands)",
    moves: [{ move: "robot body: standing -> thrown back", at: "start" }] },
  { name: "he lands sprawled", actor: "robot", of: "the third snip cuts", with: "he is thrown back#impact",
    reason: "mishap 1: knocked over",
    moves: ["robot body: thrown back -> lying"] },
  { name: "the dog leaps back", actor: "dog", with: "the first sproing", ...run("the dog's watch"), facing: "the tree on the lawn", gesture: "startled: leaps back",
    reason: "the dog 1: the first sproing doesn't send him off; shots.md 4: he has just leapt back" },
  { name: "the dog crouches, ears flat", actor: "dog", after: "the dog leaps back", ...beat, gesture: "crouched, ears flat",
    reason: "shots.md 4: still crouched, ears flat" },

  // ---- Shot 4: the aftermath and the doorway, one take ----
  { name: "he lies sprawled", actor: "robot", after: "he is thrown back", ...beat, gesture: "sprawled",
    reason: "shots.md 4: the robot sprawled" },
  { name: "the dog eases up", actor: "dog", after: "the dog crouches, ears flat", ...beat, gesture: "eases up",
    reason: "shots.md 4: within the shot he eases up" },
  { name: "the dog settles back to watch", actor: "dog", after: "the dog eases up", ...beat, facing: "the tree on the lawn", gesture: "settles, watching",
    reason: "shots.md 4: and settles back to watch" },
  { name: "he sits up, dazed", actor: "robot", after: "he lies sprawled", ...beat, face: "dazed",
    reason: "shots.md 4: then sitting up dazed",
    moves: [{ move: "robot body: lying -> sitting, dazed", at: "start" }, "robot face: frustrated -> neutral"] },
  { name: "he gets up", actor: "robot", after: "he sits up, dazed", ...beat, gesture: "gets up",
    reason: "mishap 2: right after the first sproing he opens the front door",
    moves: ["robot body: sitting, dazed -> standing"] },
  { name: "he goes to the front door", actor: "robot", after: "he gets up", ...walk("the doorstep"),
    reason: "hasty: straight to the door" },
  { name: "he opens the front door", actor: "robot", after: "he goes to the front door", law: "swing", gesture: "swings the door wide open",
    reason: "mishap 2: expecting simply to push the tree through; the door stays open for the rest of the scene",
    moves: ["front door: shut against the snow -> open for the tree"] },
  { name: "he goes back to the tree", actor: "robot", after: "he opens the front door", ...walk("halfway"),
    reason: "hasty: back for the tree" },
  { name: "he takes hold of the opened tree", actor: "robot", after: "he goes back to the tree", ...beat, facing: "the tree on the lawn", gesture: "grabs it by the tip",
    reason: "mishap 2: he drags the opened tree to the door",
    moves: ["tree: open on the lawn -> pushed at the door"] },
  { name: "he drags it to the door", actor: "robot", after: "he takes hold of the opened tree", ...carry("the push spot"), gesture: "drags it by the tip",
    reason: "mishap 2: he drags the opened tree to the door" },
  { name: "the dog watches the doorway", actor: "dog", with: "he drags it to the door", ...beat, facing: "the tree at the door", gesture: "watching",
    reason: "shots.md 4: with the dog still there watching" },
  { name: "he pushes it into the doorway", actor: "robot", after: "he drags it to the door", ...beat, facing: "the tree at the door", gesture: "pushes it at the door",
    reason: "mishap 2: it's wider than the door",
    moves: [{ move: "tree: pushed at the door -> jammed in the doorway", at: "start" }] },
  // Each shove pushes the tree into the doorway (the drawing compresses it
  // there, deeper each time) and, as he lets up, it springs back at him.
  ...[1, 2, 3].flatMap((n) => {
    const shove = `shove ${n}`, back = `the tree springs back from shove ${n}`;
    const prev = n === 1 ? "he pushes it into the doorway" : `he looks along the branches after shove ${n - 1}`;
    return [
      { name: shove, actor: "robot", after: prev, ...beat, facing: "the doorstep", gesture: ["shoves", "shoves harder", "shoves hardest"][n - 1],
        reason: "shots.md 4, v1's escalation: three shoves, each a little harder",
        moves: ["tree: jammed in the doorway -> shoved"] },
      { name: back, actor: "robot", of: shove, after: shove, law: "spring", gesture: "rocked back by the spring",
        reason: "shots.md 4: the tree springing back each time, harder as he shoves harder",
        moves: ["tree: shoved -> jammed in the doorway"] },
      { name: `he stares up at the door frame after shove ${n}`, actor: "robot", after: back, ...beat, facing: "the doorstep", gesture: "stares up at the door frame, measuring it",
        reason: "shots.md 4: after each failed shove he stares at the door, as if it might give" },
      { name: `he turns to us after shove ${n}`, actor: "robot", after: `he stares up at the door frame after shove ${n}`, ...beat, facing: "the charge spot", gesture: "turns to us, baffled",
        reason: "roles.md, the crew 9: his reactions must be seen, so the actor turns toward the camera for them" },
      { name: `he looks along the branches after shove ${n}`, actor: "robot", after: `he turns to us after shove ${n}`, ...beat, facing: "the tree's west side", gesture: "looks along the branches",
        reason: "shots.md 4: then at the tree, as if it might give" },
    ];
  }),
  { name: "steam and a stomp", actor: "robot", after: "he looks along the branches after shove 3", ...beat, gesture: "steam from his vent, a stomp", face: "frustrated",
    reason: "shots.md 4: steam and a stomp; characters.md: frustrated is slow and heavy, with steam from his vent",
    moves: [{ move: "robot mood: hasty -> frustrated", at: "start" }, { move: "robot face: neutral -> frustrated", at: "start" }] },
  { name: "he backs up for a charge", actor: "robot", after: "steam and a stomp", ...walk("the charge spot"), facing: "the tree at the door", gesture: "backs up",
    reason: "shots.md 4: a running charge, his last hasty idea" },
  { name: "he charges", actor: "robot", after: "he backs up for a charge", ...run("the push spot"), facing: "the tree at the door", gesture: "charges, shoulder first",
    reason: "shots.md 4: a running charge",
    moves: ["tree: jammed in the doorway -> charged into"] },
  { name: "the tree springs back from the charge", actor: "robot", of: "he charges", after: "he charges", law: "spring", gesture: "the charge hits",
    reason: "shots.md 4: the tree knocks him back",
    moves: ["tree: charged into -> open at the door"] },
  { name: "it flings him back", actor: "robot", of: "he charges", after: "the tree springs back from the charge", law: "fall", gesture: "flung back south, flat",
    reason: "shots.md 5: the tree has thrown him back, south, away from the door (WORLD: he falls where he stands)",
    moves: [{ move: "robot body: standing -> flung back", at: "start" }] },
  { name: "he lands flat", actor: "robot", of: "he charges", with: "it flings him back#impact",
    reason: "shots.md 4: the director calls cut",
    moves: ["robot body: flung back -> lying"] },

  // ---- Shot 5: the revelation, played from the fling ----
  { name: "he lies flat", actor: "robot", after: "it flings him back", ...beat, gesture: "flat on his back",
    reason: "shots.md 5: three beats after the cut" },
  { name: "he sits up facing south", actor: "robot", after: "he lies flat", ...beat, facing: "the charge spot", face: "dazed",
    reason: "shots.md 5: he sits up dazed facing south, so the north-pointing camera has his face",
    moves: [{ move: "robot body: lying -> sitting, dazed", at: "start" }, "robot face: frustrated -> neutral"] },
  { name: "he looks back toward the bag and the rope", actor: "robot", after: "he sits up facing south", ...beat, facing: "the tree on the lawn", gesture: "turns his head west",
    reason: "mishap 2: he looks over at the bag and rope on the ground; shots.md 5: the one shot where the camera points west" },
  { name: "the aha", actor: "robot", after: "he looks back toward the bag and the rope", ...beat, facing: "the charge spot", gesture: "the aha, a thought bubble", face: "mild smile",
    reason: "mishap 2: his first revelation comes; v1's grammar, the aha and a thought bubble (decided)",
    moves: [{ move: "robot mood: frustrated -> resourceful", at: "start" }, { move: "robot face: neutral -> mild smile", at: "start" }] },
  { name: "his hand over his face", actor: "robot", after: "the aha", ...beat, gesture: "hand over his face, held",
    reason: "shots.md 5: then v1's hand over his face, held",
    moves: ["robot face: mild smile -> neutral"] },

  // ---- Shot 6: the second sproing, one wide ----
  { name: "he gets up for the bag", actor: "robot", after: "his hand over his face", ...beat, gesture: "gets up",
    reason: "hasty again: the idea is good, so now",
    moves: [{ move: "robot mood: resourceful -> hasty", at: "start" }, "robot body: sitting, dazed -> standing"] },
  { name: "he goes to the bag and the rope", actor: "robot", after: "he gets up for the bag", ...walk("halfway"),
    reason: "mishap 2: the bag and rope where they fell" },
  { name: "he gathers the bag and the rope", actor: "robot", after: "he goes to the bag and the rope", ...beat, facing: "the tree on the lawn", gesture: "gathers them up",
    reason: "mishap 2: he gathers the bag and the rope",
    moves: ["bag: on the lawn -> in his hands", "rope: on the lawn, short -> in his hands"] },
  { name: "he carries them to the door", actor: "robot", after: "he gathers the bag and the rope", ...walk("by the door"),
    reason: "mishap 2: he carries them to the tree at the door" },
  { name: "he sets the rope down by the door", actor: "robot", after: "he carries them to the door", ...beat, facing: "the rope by the door", gesture: "drops the rope",
    reason: "decided: the hands rule makes him: the bag takes both hands with the tree",
    moves: ["rope: in his hands -> by the door"] },
  { name: "he bags it carelessly", actor: "robot", after: "he sets the rope down by the door", ...beat, facing: "the tree at the door", gesture: "yanks the bag over it, carelessly",
    reason: "mishap 2: he re-bags the tree carelessly (no thumbs-up: decided)",
    moves: ["bag: in his hands -> loosely around the tree", "tree: open at the door -> loosely re-bagged"] },
  { name: "the second sproing", actor: "robot", of: "he bags it carelessly", after: "he bags it carelessly", law: "spring",
    reason: "mishap 2: it springs open again: the second sproing, a pure comedy beat",
    moves: ["tree: loosely re-bagged -> sprung open again"] },
  { name: "the bag flies onto him", actor: "robot", of: "he bags it carelessly", after: "he bags it carelessly", law: "fling",
    reason: "mishap 2: the bag lands on him, entwining him in it himself",
    moves: [{ move: "bag: loosely around the tree -> on him", at: "#land" }] },
  { name: "he is entwined", actor: "robot", of: "he bags it carelessly", with: "the bag flies onto him#land",
    reason: "mishap 2: entwined",
    moves: ["robot body: standing -> entwined, on his feet"] },
  { name: "the dog startles", actor: "dog", with: "the bag flies onto him#land", ...beat, gesture: "startles visibly: jumps, ears back",
    reason: "the dog 1: at the second sproing, when the robot gets entwined, he startles visibly; a visible startle always comes before he flees",
    moves: ["dog doing: watching the lawn -> startled"] },
  { name: "the dog bolts into the house", actor: "dog", after: "the dog startles", plus: "a beat", ...run("the dog's way round", "the doorstep", "inside the front door"), gesture: "bolts",
    reason: "the dog 1: he runs back inside through the open front door, right after his startle",
    moves: [{ move: "dog doing: startled -> fleeing", at: "start" }, "dog place: outdoors -> in the hall"] },
  { name: "the dog runs on down the hall", actor: "dog", after: "the dog bolts into the house", ...run("the hall's middle"), gesture: "bolts",
    reason: "the dog 1: he runs on inside, out of sight of the lawn" },

  // ---- Shot 7: entwined, close ----
  // The hops wait for the dog's bolt, so the second sproing's wide holds the
  // startle and the flight, and the close-up holds the hops on.
  { name: "he hops twice, stiffly", actor: "robot", after: "the dog bolts into the house", ...walk("hopped clear"), facing: "the push spot", gesture: "two stiff hops in the bag",
    reason: "v1's beats: two stiff hops in the bag (facing east, so he topples across the close-up's frame)" },
  { name: "he topples onto his back", actor: "robot", after: "he hops twice, stiffly", law: "fall", gesture: "topples like a log, onto his back, face up",
    reason: "v1: he topples over like a log; shots.md 7: onto his back, face up toward the camera",
    moves: [{ move: "robot body: entwined, on his feet -> toppled, entwined", at: "#impact" }, "robot mood: hasty -> frustrated"] },
  { name: "he blinks", actor: "robot", after: "he topples onto his back", ...beat, gesture: "lies there and blinks",
    reason: "shots.md 7: his blink, the reaction, is held" },
  { name: "he wriggles free", actor: "robot", after: "he blinks", ...aWhile, gesture: "wriggles free of the bag",
    reason: "mishap 2: he wriggles free",
    moves: ["bag: on him -> off him, on the lawn", "robot body: toppled, entwined -> lying"] },

  // ---- Shot 8: the careful re-bag, in the careless one's frame ----
  { name: "he gets up again", actor: "robot", after: "he wriggles free", plus: "a beat", ...beat, gesture: "gets up",
    reason: "mishap 2: he wriggles free and gets on with it",
    moves: [{ move: "robot body: lying -> sitting, dazed", at: "start" }, "robot body: sitting, dazed -> standing"] },
  { name: "he picks up the bag", actor: "robot", after: "he gets up again", ...beat, facing: "the bag off him", gesture: "picks up the bag",
    reason: "mishap 2: he re-bags the tree carefully",
    moves: ["bag: off him, on the lawn -> in his hands"] },
  { name: "he goes back to the door", actor: "robot", after: "he picks up the bag", ...walk("by the door"),
    reason: "mishap 2: to the tree at the door" },
  { name: "he picks up the rope", actor: "robot", after: "he goes back to the door", ...beat, facing: "the rope by the door", gesture: "picks up the rope",
    reason: "mishap 2: the rope, shorter now, but it still ties",
    moves: ["rope: by the door -> in his hands"] },
  { name: "he re-bags it carefully and ties a bow", actor: "robot", after: "he picks up the rope", ...aWhile, facing: "the tree at the door", gesture: "bags it carefully, then ties the shorter rope in a bow",
    reason: "mishap 2: resourceful, slow and deliberate: he re-bags the tree carefully and ties the rope (shorter now, but it still ties)",
    moves: [
      { move: "robot mood: frustrated -> resourceful", at: "start" },
      { move: "bag: in his hands -> under the bow", at: "start" },
      "tree: sprung open again -> bagged with a bow", "rope: in his hands -> tied in a bow",
    ] },

  // ---- Shot 9: in with the tree, from the failed shoves' angle ----
  { name: "he carries the tree in", actor: "robot", after: "he re-bags it carefully and ties a bow", plus: "a beat", ...carry("the doorstep", "just inside"), gesture: "carries it in; it slides through",
    reason: "mishap 2: he carries the tree through the door",
    moves: [{ move: "tree: bagged with a bow -> carried in", at: "start" }, "robot place: outdoors -> in the hall"] },
  { name: "he heels the door shut", actor: "robot", after: "he carries the tree in", law: "swing", gesture: "heels the door shut, arms full",
    reason: "mishap 2: he heels the door shut with his arms full",
    moves: ["front door: open for the tree -> shut behind him"] },
];

// The events for solveStory: the beats without their reasons.
export function events() {
  return BEATS.map(({ reason, ...e }) => structuredClone(e));
}

// Each beat's reason, by event name, for the beat sheet.
export function reasons() {
  return new Map(BEATS.map((b) => [b.name, b.reason]));
}
