// The card's script, as data: the one source of the story, the shots and
// the timing. Each beat has a start and an end in seconds, the scene it
// belongs to, what we see, and whether the rough cut draws it yet. Nothing
// here draws: the scene modules and the player read it. `node
// tools/beats.mjs` prints it as a beat sheet, every time worked out.
"use strict";

const CARD = {
  beats: [
    { start: 0, end: 5.9, scene: 1, drawn: true, title: "Home with the tree",
      see: "From the neighbour's upstairs window, held wide, the lens narrowing slowly with the truck and the front door both in frame: the truck pulls in off the street, nose first up the driveway, the tree in its bed wrapped tight in netting. As he gets out, his wife opens the front door, the dog trots out barking, 'woof! woof!', and she gives a little shiver at the snow and shuts the door again." },
    { start: 5.9, end: 12.5, scene: 1, drawn: true, title: "Easy carry",
      see: "Still from the window, he slides the narrow bundle out of the bed; from across the lawn, the dog waiting by the door, he hoists it onto his shoulder and comes across the lawn, whistling, and the dog trots across to meet him. He sees the dog, stops whistling, smiles, and sets the bundle down right there on the lawn, well away from the door." },
    { start: 12.5, end: 17.1, scene: 1, drawn: true, title: "Hi, buddy",
      see: "Close on the two of them: he crouches and pats the dog's head, 'hi, buddy!', the dog's tail going; the dog trots off a safe way beyond the bundle and sits to watch; he rubs his hands and turns back to the bundle." },
    { start: 17.1, end: 27.1, scene: 1, drawn: true, title: "The unwrapping",
      see: "He starts on the netting where it lies. The dog is our witness, in the frame with him: tugs that drag the bundle but not the knot (a head tilt); up, and scissors out of the hatch on his chest, his tool stash (ears up); two snips at the knot, nothing; he lifts it to look, and his head vents a puff of steam (close on the dog, worried, with him behind); down low, three hard snips, and the dull blades bend (the dog up, a step back); a bigger puff, and over his shoulder they go; off past the dog for the pruning shears (his head follows him); SNIP, and the dog is up." },
    { start: 27.1, end: 29.7, scene: 1, drawn: true, title: "Sprung",
      see: "The tree bursts open and bowls him a metre back into the snow, toward the dog, who jumps up, startled, but stays. Stars. He sits up slowly and looks up at the huge tree." },
    { start: 29.7, end: 39.2, scene: 1, drawn: true, title: "Door open",
      see: "He turns to the house: the front door is shut. Straight over to it at a run, a shove, and it swings wide open; he leaves it open and hurries back across the lawn for the tree. The dog, sat on the lawn, watches it all." },
    { start: 39.2, end: 48.8, scene: 1, drawn: true, title: "The doorway",
      see: "He drags the tree across the lawn to the front path (the dog trots after and sits by the house to watch) and pushes it at the door head on: the wide tiers jam on both jambs and the wall. Three shoves, each a push and a stop; it springs back, steam and a stomp, a charge, a strain, and it flings him flat on his back, stars." },
    { start: 48.8, end: 58.9, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting heap on the lawn (over his shoulder), at the stuck tree; the idea in a thought bubble (the open tree bumps the frame, the wrapped bundle slides through); 'aha!'; a slow hand over his face, held. Then he scoops up the netting." },
    { start: 58.9, end: 66.1, scene: 1, drawn: true, title: "Re-bagging",
      see: "Beside the tree he hugs its branches in; the tree narrows and the netting crawls two-thirds up. Almost: a smile, a thumbs-up to us, a beat of stillness. SPROING: the branches burst out, shoving him back a stumble; the netting flies off the tree and drops over HIM, cinched tight like the tree was, one eye peeking out. That's enough for the dog: he bolts in through the open door. Two stiff hops, and over he goes like a log beside the wide-open tree." },
    { start: 66.1, end: 68.4, scene: 1, drawn: true, title: "Wriggling free",
      see: "A beat lying there; a blink. He inches along like a caterpillar, the bag rides up over his head and off; he sits up, kicks it off his feet, steam, and glares at the tree." },
    { start: 68.4, end: 72, scene: 1, drawn: true, title: "The smart way",
      see: "This time he starts at the TIP: the netting slides down the tree toward the trunk and the branches fold back flat as it goes, easy. At the trunk, a knot; he dusts his hands; a suspicious glance at it: it holds." },
    { start: 72, end: 75, scene: 1, drawn: true, title: "In with ease",
      see: "Up on his shoulder, whistling; the bundle slides through the door, he ducks the lintel; just inside, arms full, he kicks the door shut behind him with his heel." },
    { start: 75, end: 80.8, scene: 2, drawn: true, title: "Inside",
      see: "The first look inside, the living room: he backs in through the arch, dragging the bundle by its trunk to the corner, whistling. On the way past the dog, curled on his rug but still uneasy, head up, ears back, he stops, turns, crouches and gives him a fond scratch on the head; the dog settles, his eyes close, and he dozes off, his tail thumping on the floor. On to the corner; snip; it springs open, and this time he hops clear: a smug thumbs-up. On the armchair the cat's ear twitches; on his rug the dog lifts his head." },
    { start: 80.8, end: 92.9, scene: 2, drawn: true, title: "Standing it up",
      see: "The red stand in the corner. He walks the tree up hand over hand and drops the trunk in; kneels to tighten the screws. He lets go and backs away admiring it, all the way across the room, until his heel knocks the open ornament box: one ornament jumps out and rolls to the paws of the dog, resting on his rug, whose head comes up. He turns, sees the dog with the ornament, and wags a finger at him, 'tsk tsk!'; the dog's head hangs, ears back. We saw who did it. Behind him the tree leans at the dog, who scoots off his rug (guilty, as he sees it). Then he turns: '!', the tree. He dashes over and pushes it back, lets go: it leans again." },
    { start: 92.9, end: 101.3, scene: 2, drawn: true, title: "The books",
      see: "To the bookshelf for two books; he kneels and wedges one under the stand's foot: upright! He steps back, hands on hips; it leans slowly the other way. Hand to face. A second book: it stays. He backs away on tiptoe, not trusting it." },
    { start: 101.3, end: 108.3, scene: 3, drawn: true, title: "Decorating",
      see: "The box of ornaments on the floor. He crouches for the low branches (knees bent, back flat, the way a robot crouches) and goes up on tiptoe for the high ones; the dog, sat by the box, follows each ornament with his head like a ball; the cat naps on the armchair." },
    { start: 108.3, end: 118.1, scene: 3, drawn: true, title: "Magnetic",
      see: "He leans in close to hang one. Close on the red ornament on its branch, his metal shoulder at the edge of the frame: it trembles, leans toward him on its string, holds there; SNAP, it flies onto his chest (a flash, the frame shakes, CLINK!). From the side: the purple one leans and snaps onto his head, quicker; the blue onto his belly, quickest. He peels them off into his hand and looks down at them, a long look; then '...magnetic.', hand to his brow, held while it sinks in (his head tilts, a slow push-in). He bends and sets them down under the branches. Tight on his forearm: a panel with a magnet on it, three amber bars and a slider. He pulls the slider all the way down; the bars go out one by one and the light goes dark: off." },
    { start: 118.1, end: 127.6, scene: 3, drawn: true, title: "The fix holds",
      see: "The test: the orange one off the pile, hung up close, leaning right in; his hand stays by it; it stays. A smile, a thumbs-up. The rest go on quickly (a cut), the last one low, crouched in under the branches. Off for the box in a hurry: he turns round and squeezes out along under the branches with his back to them; as he straightens up, the pink ornament's hook catches on a bolt on his back and comes off its branch with him; he doesn't notice." },
    { start: 127.6, end: 130.4, scene: 4, drawn: true, title: "The call",
      see: "From the kitchen, a bubble through the arch: 'Dear! The turkey!' He sets the empty ornament box on the side table by the armchair; as he goes, the cat's eye opens a slit." },
    { start: 130.4, end: 138.6, scene: 4, drawn: true, title: "Through the house",
      see: "The cutaway, the roof off, from high in the south: out through the arch, up the hall, in at the kitchen door; his wife at the oven. The camera cranes down; the living room is still in the frame, and the cat's head lifts." },
    { start: 138.6, end: 184.8, scene: 4, drawn: true, title: "Split screen",
      see: "The heart of the idea, one grammar. Side by side: the kitchen at the left, where the action is, the living room calm at the right; she points him at the oven, puts the mitts in his hands, the oven opens, steam fogs his eye, she fans it off him | the dog lifts his nose and sniffs toward the kitchen; the cat wakes and stretches. The cat takes the frame: the living room grows to full frame, the kitchen shrinks to a box at the bottom left (he gropes, blind); the cat hops off the armchair, bounds across, leaps onto the tree low down, and climbs. The mischief: the kitchen box closes; the cat swipes the ornaments off one by one and they smash, the dog below flinching at each; the dog turns toward the kitchen and whines for him, nobody comes, and he shrinks back from the tree; the cat looks straight down at the dog, aims, and taps the last one off onto the dog's ear; the cat on the treetop, pleased, the dog below. Back in the kitchen, a fade: he heaves, a foot up on the oven, she pumps her fists, CLANG, the turkey comes out and he staggers; she wipes his eye with a towel; the turkey thumps onto the counter, and he lays the mitts down beside it. Low, from behind: he walks away from us, out of the kitchen and into the hall, pleased with himself, whistling, clank, clank, the ornament still on his back." },
    { start: 184.8, end: 196.3, scene: 4, drawn: true, title: "The fake nap",
      see: "Low, panning with the cat: he gallops across the floor in front of the dog and springs onto the armchair. On the armchair, the dog in the wreckage beside him: he settles smugly, curled, eyes shut, the tip of his tail curling; one eye opens to a slit, watching, and shuts again. Behind our guy as he comes in through the arch, still whistling: the tree, the dog in the wreckage; he stops dead, and the steam starts. From behind the armchair, the cat's slit eye, watching him. The cut ends over his shoulder, the ornament still on his back: the dog sitting on his rug, worried, glass shards between his paws, an ornament hanging from his ear on its hook; the smug cat on the armchair." },
    { start: 196.3, end: 204.3, scene: 5, drawn: false, title: "The lecture",
      see: "He comes in through the arch and stops dead; steam. He turns on the dog and lectures him, finger wagging; the dog's ears and tail droop. (The ornament is still on his back, in view.)" },
    { start: 204.3, end: 209.3, scene: 5, drawn: false, title: "She knows",
      see: "She comes in behind him and takes it in: the dog, the cat's cracked eye. She didn't see it, but she knows. She catches his wagging arm." },
    { start: 209.3, end: 214.3, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the armchair; the cat's eye snaps open; it bolts out through the arch and away down the hall." },
    { start: 214.3, end: 220.3, scene: 5, drawn: false, title: "First slice",
      see: "She brings in the turkey; the first slice goes to the dog, and a pet; his tail goes wild. He pats the dog too, sheepish." },
    { start: 220.3, end: 229.3, scene: 6, drawn: false, title: "Family photo",
      see: "The tree redone. She has the star, and puts it on his antenna: he's the second tree, the ornament still on his back. By the tree: him, her, the dog with his slice, the cat peeking round the arch. A flash; the frame freezes as a photo. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, wifeOpens: 3.1, walk: 3.9, wifeShuts: 4.6, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, greet: 13.1, snip: 17.1, spring: 27.1, sit: 27.6, getUp: 29, toDoor: 29.7, openDoor: 33.2, doorBack: 33.95, push: 39.2,
    shove: 42.4, recoil: 44, fume: 44.5, backUp: 45.2, charge: 45.5, strain: 46.1, bounce: 46.6,
    realize: 48.8, fetch: 57.4, rebag: 58.9, wriggle: 66.1, tipFirst: 68.4, slide: 72, end: 75,
  },
  // The kinds of shot, a fixed list: every shot names one by its id, so a
  // word means the same thing every time. The plain meanings are what
  // director's mode and the beat sheet show; docs/how-to-direct.md says
  // more about each.
  techniques: [
    { id: "establishing", name: "establishing shot", meaning: "wide, opens a place: where are we?" },
    { id: "wide", name: "wide shot", meaning: "the whole action and its surroundings" },
    { id: "medium", name: "medium shot", meaning: "a character from about the waist up, or a group" },
    { id: "close-up", name: "close-up", meaning: "a face, a hand, one thing, big" },
    { id: "extreme-close-up", name: "extreme close-up", meaning: "a detail: an eye, a knot, an ornament" },
    { id: "insert", name: "insert", meaning: "a short close-up of a thing, cut into the action" },
    { id: "reaction", name: "reaction shot", meaning: "someone responding to what just happened" },
    { id: "two-shot", name: "two-shot", meaning: "two characters in one frame" },
    { id: "over-the-shoulder", name: "over the shoulder", meaning: "past one character, at what they see" },
    { id: "tracking", name: "tracking shot", meaning: "the camera moves with a character" },
    { id: "pan", name: "pan", meaning: "the camera turns to follow" },
    { id: "push-in", name: "push-in", meaning: "the camera moves slowly closer, for emphasis" },
    { id: "cutaway", name: "cutaway (doll's house)", meaning: "the roof off, the house from above" },
    { id: "split-screen", name: "split screen", meaning: "two places side by side" },
    { id: "box-in-box", name: "box in a box", meaning: "one place full frame, another in a small box" },
  ],

  // The cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  // Beside the numbers, each shot says in words what they do, for the
  // directors: `camera` (where we watch from), `technique` (an id from
  // CARD.techniques) and `why` (one sentence). Director's mode and
  // tools/beats.mjs read these words from the shot itself, the object that
  // drives the camera, so whoever changes a camera has its words on the
  // same line; tools/shotcheck.mjs fails on a shot without them.
  shots: [
    // Held wide: the truck pulls in, he gets out, his wife lets the dog out
    // of the front door and shuts it again, and he slides the bundle out of
    // the bed, all from the one window. The lens narrows gently the whole
    // time, centred between the truck and the door, so both stay in frame.
    { start: 0, name: "the neighbour's upstairs window",
      camera: "high, from the neighbour's upstairs window across the street, the lens narrowing slowly, the truck and the front door both kept in frame", technique: "establishing",
      why: "Shows the street, the house, the driveway and the truck, then holds wide so his wife letting the dog out and his sliding the bundle out of the bed play in one frame.",
      pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46, camTo: { at: [7.2, 1.1, 12.0], fov: 25 }, camFor: 4.5 },
    // The hoist and the carry, with the door in view behind: the dog
    // waiting on the path, then trotting across the lawn to meet him, and
    // he sets the bundle down.
    { start: 7.5, name: "across the lawn",
      camera: "from the south-east corner of the lawn, looking back across it to the truck and the door", technique: "wide",
      why: "The hoist, the carry and the dog trotting over all read in one frame, with the door they are heading for behind.",
      pos: [8.9, 1.7, 2.2], at: [6.6, 0.8, 10.5], fov: 72 },
    // One unbroken two-shot: hi, buddy (a pat), the dog off to sit and
    // watch, and the unwrapping starts right there.
    { start: 13.1, name: "close on the lawn: hi, buddy",
      camera: "close, from the lawn's south side, a little above them", technique: "two-shot",
      why: "The greeting causes everything after it, so it plays unbroken with the robot and the dog together, and the unwrapping starts in the same frame.",
      pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    { start: 19, name: "the tool stash, closer",
      camera: "closer, low, from in front of him", technique: "medium",
      why: "Close enough to read the hatch in his chest opening and the scissors coming out, with the dog still in the back of the frame.",
      pos: [10.3, 1.1, 9.0], at: [9.2, 0.75, 11.1], fov: 58 },
    { start: 20.1, name: "the first snips",
      camera: "close, from the lawn's south side, a little above them (the hi-buddy camera)", technique: "two-shot",
      why: "The two of them for the first snips that cut nothing and the puff of steam, so the dog's look reads as his reaction.",
      pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    // The dog's reaction to the steam, low from his side, the robot in the
    // frame with him going down for the hard snips: a long head tilt.
    { start: 22.05, name: "the dog reacts",
      camera: "low, at the dog's height, from his side, the robot behind him", technique: "reaction",
      why: "The dog large in front with his worried head tilt, and the cause of it, steaming at the knot, behind him.",
      pos: [12.4, 0.85, 10.9], at: [9.45, 0.55, 12.0], fov: 62 },
    { start: 22.7, name: "the scissors, closer",
      camera: "closer, low, from in front of him", technique: "medium",
      why: "Close enough to see the hard snips, the dull scissors bend and the bigger puff of steam, with the dog watching from behind.",
      pos: [10.3, 1.0, 9.1], at: [9.3, 0.65, 11.1], fov: 54 },
    { start: 24.3, name: "close on the unwrapping, last",
      camera: "close, from the lawn's south side, a little above them (the hi-buddy camera)", technique: "two-shot",
      why: "The two-shot again for the fuming, the run for the shears and the snip, so the dog never leaves the frame.",
      pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    // The tree bowls him toward the dog, who jumps up, startled, and stays:
    // the robot, the tree, the dog and the door all in the frame.
    { start: 27.75, name: "the dog jumps",
      camera: "from the lawn's west side, looking north toward the front door", technique: "reaction",
      why: "The robot bowled over toward the dog, who jumps up startled, in one frame, so the jump reads as a reaction to the fall.",
      pos: [10.4, 1.4, 7.6], at: [10.6, 0.6, 13.8], fov: 56 },
    { start: 28.75, name: "back on his feet, close",
      camera: "close, from just south-west of him on the lawn", technique: "medium",
      why: "Holds on him dazed under the circling stars before he gets up.",
      pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 29.7, name: "the door revealed",
      camera: "far back across the lawn, from the south, a little above head height", technique: "wide",
      why: "Shows the whole front of the house and its shut door, the one the huge tree has to go through, as he runs over to open it.",
      pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    // He opens the door and leaves it open, the dog watching in front.
    { start: 31.7, name: "he opens the door",
      camera: "from the lawn south-west of the front door, behind the dog", technique: "two-shot",
      why: "The dog in front watching and, past him, the shove that swings the door wide open, the door the tree will need.",
      pos: [8.0, 1.5, 9.8], at: [12.0, 0.8, 14.6], fov: 60 },
    // Back across the lawn for the tree, the door left open behind him.
    { start: 34.6, name: "back for the tree",
      camera: "from the lawn's east side, looking back across it to the tree", technique: "wide",
      why: "His hurry back across the lawn and the drag to the path, with the open door at the edge of the frame.",
      pos: [13.8, 1.5, 8.2], at: [10.45, 0.8, 11.92], fov: 76 },
    // The jam and the three shoves, held wide: the dog sat by the house
    // watching at the left.
    { start: 41, name: "at the door",
      camera: "from the lawn just south-west of the front door", technique: "wide",
      why: "The tree against the door frame and the three shoves, the whole jam in view, with the dog watching at the left.",
      pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 44.2, name: "fuming, close",
      camera: "close, a little south-west of him at the door", technique: "close-up",
      why: "His face and the steam, held, so his anger lands before the charge.",
      pos: [10.6, 1.4, 13.2], at: [12.6, 1.3, 15.0], fov: 58 },
    // Wide again for the charge, the strain and the fling, which lands him
    // flat east of the tree at the right; the dog watching at the left.
    { start: 45, name: "at the door, wide again",
      camera: "from the lawn just south-west of the front door, a wider lens", technique: "wide",
      why: "Wide again so the charge, the strain and the fling have room, the dog watching at the left and him landing flat at the right.",
      pos: [9.0, 1.6, 11.0], at: [12.15, 0.75, 14.2], fov: 74 },
    { start: 48.8, name: "he turns to the netting",
      camera: "from the lawn south-west of him, at his height", technique: "two-shot",
      why: "His turn toward the netting, slowed, so we know where his look is going, with the dog sat by the house watching him.",
      pos: [10.4, 1.5, 9.6], at: [11.85, 1.0, 13.33], fov: 70 },
    { start: 49.3, name: "the netting, over his shoulder",
      camera: "behind him, over his shoulder, looking back across the lawn, the lens narrowing", technique: "over-the-shoulder",
      why: "We see what he sees: the netting he threw away, the camera narrowing in on it.",
      pos: [14.7, 1.7, 12.3], at: [8.5, 0.2, 10.8], fov: 50, camTo: { fov: 30 } },
    // His look at the stuck tree runs on into the idea, one wide frame with
    // the dog watching him from beside the house.
    { start: 50.7, name: "he looks at the stuck tree; the idea",
      camera: "from the lawn south-west of him, wide, with room above him", technique: "wide",
      why: "His look from the netting to the stuck tree, then the thought bubble beside him (wrapped slides through, open jams), the dog watching him the whole time.",
      pos: [10.0, 1.6, 9.0], at: [11.72, 1.5, 13.16], fov: 66 },
    { start: 54.8, name: "aha",
      camera: "starts where the idea's camera was and moves in close to him", technique: "push-in",
      why: "The move in carries the 'aha!' to his face.",
      pos: [10.0, 1.6, 9.0], at: [11.72, 1.5, 13.16], fov: 66, camTo: { pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 } },
    { start: 55.8, name: "hand to face, held",
      camera: "close on him, where the push-in ended", technique: "close-up",
      why: "The palm over his eye, held: the payoff of the realisation.",
      pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 },
    { start: 57.4, name: "scooping up the netting",
      camera: "from the lawn south-east of the netting, looking north-west across the lawn", technique: "medium",
      why: "Shows him crouching for the netting where it lies, the dog trotting over to sit nearer the tree.",
      pos: [10.9, 1.3, 8.4], at: [9.5, 0.5, 11.4], fov: 56 },
    { start: 58.2, name: "re-bagging, side on",
      camera: "side on, west of the front step, along the house's wall", technique: "wide",
      why: "The whole tree and him in one frame for the hug, the sproing, the bag flying onto him and the dog bolting in at the open door.",
      pos: [8.4, 1.3, 14.4], at: [12.4, 0.6, 14.0], fov: 74 },
    { start: 64.6, name: "bagged, close",
      camera: "close, looking down on him from beside the step", technique: "close-up",
      why: "Close on him trussed in the netting, so the hops, the fall and the blink read.",
      pos: [10.6, 1.1, 14.2], at: [12.1, 0.0, 12.65], fov: 64 },
    { start: 68.3, name: "the smart way, side on",
      camera: "side on, west of the front step (the re-bagging camera)", technique: "wide",
      why: "The same view as the re-bag, so the right way reads against the wrong one.",
      pos: [8.4, 1.4, 14.6], at: [12.4, 0.6, 14.2], fov: 72 },
    { start: 72.45, name: "in with ease",
      camera: "from the lawn just south-west of the front door (the at-the-door camera)", technique: "wide",
      why: "The same view as the failed shoves, so the easy slide through the door is the payoff, and his heel kicks the door shut behind him.",
      pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    // Inside (indoors.js): the living room.
    { start: 75, name: "inside: in through the arch",
      camera: "high in the living room's corner by the arch, looking across the room", technique: "establishing",
      why: "The first look inside: the room, the dog curled uneasy on his rug, the cat's armchair and the tree's corner.",
      pos: [17.2, 1.9, 16.3], at: [16.6, 0.7, 22.0], fov: 80 },
    // On the way past, a fond scratch on the sleeping dog's head; his tail
    // thumps. Wide from the south-west, so the cat asleep on the armchair
    // and the corner he drags the tree on to are in the frame too.
    { start: 76.55, name: "a scratch for the dog",
      camera: "low, from the room's south-west, across the rug to the tree's corner", technique: "wide",
      why: "Him and the uneasy dog for the fond scratch that settles him to sleep, his tail thumping, the cat asleep on the armchair and the corner the tree is going to.",
      pos: [15.0, 1.25, 19.3], at: [16.06, 0.8, 23.57], fov: 66 },
    { start: 79.1, name: "the snip",
      camera: "from the room's east side, looking at the tree's corner", technique: "medium",
      why: "The snip and the spring, with the dog and the cat asleep behind, about to be woken.",
      pos: [19.3, 1.3, 20.6], at: [17.9, 0.5, 23.3], fov: 60 },
    // The cat's ear and the thumbs-up in one frame: the camera as near the
    // armchair as it can be with him at the tree still in view, the dog on
    // his rug between them.
    { start: 79.75, name: "the cat's ear, the thumbs-up",
      camera: "low, from the room's south side, across the rug, as near the armchair as keeps the tree in view", technique: "wide",
      why: "Introduces the cat, asleep on the armchair at the left, one ear flick, slowed so a first-time viewer sees him, with the smug thumbs-up at the right and the dog lifting his head between them.",
      pos: [15.75, 1.15, 19.7], at: [16.7, 0.5, 23.5], fov: 78 },
    { start: 80.8, name: "standing it up",
      camera: "from the room's south-east, above head height, across to the tree's corner", technique: "wide",
      why: "The whole room: the tree in its stand, the dog on his rug and the open box on the floor, set up for the blame gag.",
      pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    // Always blamed: the tree leans at the dog, who scoots; he wags a finger
    // at the dog, whose ears droop; then he sees it was the tree.
    // From his side, so the box sits beside his heel, not in front of him.
    { start: 85.6, name: "tsk tsk: at the dog",
      camera: "from his side, in the room's south-east, at his height", technique: "two-shot",
      why: "From his side, so the box beside his heel shows it was he who knocked the ornament out, not the dog.",
      pos: [19.3, 1.5, 18.95], at: [17.15, 0.7, 23.0], fov: 62 },
    // From the west as the ornament rolls to the dog and he turns on him:
    // him, the dog with the ornament at his paws, the tree behind them and
    // the cat on the armchair, all clear of each other.
    { start: 86.7, name: "tsk tsk: from the west, the dog and the ornament",
      camera: "from the room's west side, just inside the arch", technique: "wide",
      why: "Him, the dog with the ornament at his paws, the leaning tree behind and the cat looking on from the armchair, all clear of each other, so we see the wrong one blamed.",
      pos: [14.3, 1.35, 18.6], at: [15.73, 0.75, 22.34], fov: 64 },
    { start: 89.65, name: "standing it up, again",
      camera: "from the room's south-east, above head height (the standing-it-up camera)", technique: "wide",
      why: "The whole room again as he turns, sees it was the tree and pushes it back.",
      pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    { start: 92.9, name: "to the bookshelf",
      camera: "high in the living room's corner by the arch (the first look's camera), turned east to the bookshelf", technique: "wide",
      why: "Takes in the bookshelf and the tree together as he fetches the books, the dog and the cat looking on.",
      pos: [17.2, 1.9, 16.3], at: [18.45, 0.7, 22.17], fov: 80 },
    { start: 95.5, name: "the wedge",
      camera: "from the room's south-east, above head height (the standing-it-up camera)", technique: "wide",
      why: "The book going under the stand's foot, with the dog and the cat looking on.",
      pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    { start: 97.1, name: "it leans the other way",
      camera: "from the room's south side, at his height, across the room to the tree's corner", technique: "wide",
      why: "Him and the tree for the lean the other way, the hand to the face and the second book, the dog and the cat in the frame.",
      pos: [16.0, 1.5, 19.4], at: [16.36, 0.8, 24.0], fov: 64 },
    { start: 101.3, name: "decorating",
      camera: "from the room's south-west, toward the tree's corner, the dog in front", technique: "wide",
      why: "The dog in front following each ornament like a ball, with the tree and him behind and the cat napping on the armchair.",
      pos: [15.0, 1.25, 19.3], at: [16.2, 0.85, 23.55], fov: 66 },
    // The magnetic gag: close on the purple one by his head as it trembles
    // and leans toward him; SNAP onto his head; then from the side for the
    // next two, quicker, and his reactions.
    { start: 108.85, name: "the pull, extreme close",
      camera: "tight beside the tree at ornament height, his shoulder at the frame's edge, the lens narrowing", technique: "extreme-close-up",
      why: "Close enough to see one ornament tremble and lean toward him before it snaps.",
      pos: [18.3, 0.74, 22.55], at: [18.1, 0.72, 23.6], fov: 56, camTo: { fov: 44 }, camFor: 1.5 },
    { start: 110.41, name: "clink: from the side",
      camera: "from the tree's east side, beside him, at his height", technique: "medium",
      why: "From the side for the next two snaps, onto his head and his belly, and the peel.",
      pos: [19.6, 1.1, 22.3], at: [18.05, 0.88, 23.8], fov: 48 },
    // The snaps done, wide: his long look at the handful and '...magnetic.',
    // the dog and the cat looking on.
    { start: 112.74, name: "...magnetic.",
      camera: "from the room's south-east, above head height (the standing-it-up camera)", technique: "wide",
      why: "His long look at the handful and '...magnetic.', held while it sinks in, with the dog and the cat in the frame.",
      pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    // He turns his magnetism down: tight on the panel on his forearm.
    { start: 115.7, name: "the magnetism panel, close",
      camera: "tight on his forearm", technique: "insert",
      why: "Close enough to read the panel and see the bars go out as he turns his magnetism down.",
      pos: [18.50, 0.98, 23.22], at: [17.95, 0.89, 23.71], fov: 30 },
    // The fix, tested: one hung up close, it stays, a thumbs-up.
    { start: 117.7, name: "the test: one hung up close",
      camera: "from the tree's east side, at his height (the clink camera), turned west across the room", technique: "wide",
      why: "Where the magnets got him, so we see him lean right in with the orange one and nothing leap, then his thumbs-up, the dog and the cat across the room.",
      pos: [19.6, 1.1, 22.3], at: [16.7, 0.85, 23.1], fov: 64 },
    // A cut (and a skip, CARD.holds) to the last few, hung quickly.
    { start: 120.9, name: "the rest, quickly",
      camera: "from the room's south-west, toward the tree's corner (the decorating camera)", technique: "wide",
      why: "Back to the decorating view as he hangs the rest quickly, the last one crouched low under the branches.",
      pos: [15.0, 1.25, 19.3], at: [16.2, 0.85, 23.55], fov: 66 },
    { start: 124.1, name: "hooked on his back",
      camera: "from the tree's east side, at his height (the test's camera), across the room", technique: "wide",
      why: "Side on to him with his back to the tree, so we see the hook catch the bolt on his back as he straightens up, and he doesn't, the dog and the cat in the frame.",
      pos: [19.6, 1.1, 22.3], at: [16.7, 0.85, 23.1], fov: 64 },
    // The turkey: the call, the walk through the house (a cutaway, the
    // roof off, craning toward the kitchen), then the split screen.
    { start: 127.6, name: "the call",
      camera: "high, from the room's south side near the arch", technique: "wide",
      why: "The bubble from the kitchen, the box set down by the armchair and the cat's eye opening a slit, all in one view.",
      pos: [16.4, 1.9, 18.8], at: [15.6, 0.7, 23.2], fov: 70 },
    { start: 130.4, name: "through the house (cutaway)",
      camera: "high in the south, above the house with the roof off, craning lower", technique: "cutaway",
      why: "Follows him through the house to the kitchen while the living room stays in the frame.",
      cutaway: true, pos: [17.5, 10, 10.5], at: [11.8, 0, 22.0], fov: 60, camTo: { pos: [15.5, 8.5, 13.5] } },
    // The split screen, one grammar. It opens side by side: the kitchen at
    // the left, where the action is; the living room calm at the right.
    { start: 138.6, name: "split: kitchen | living room",
      camera: "two cameras: in the kitchen by the oven, and low in the living room facing the armchair and the dog", technique: "split-screen",
      why: "Both rooms at once, the kitchen at the left where the action is and the living room calm at the right.",
      under: { cutaway: true, pos: [15.5, 8.5, 13.5], at: [11.8, 0, 22.0], fov: 60 }, panes: [
      { name: "kitchen", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [-478, 0, 478, 540], rectTo: [0, 0, 478, 540], rectFor: 0.7 },
      { name: "living room: the armchair and the dog", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, rect: [960, 0, 478, 540], rectTo: [482, 0, 478, 540], rectFor: 0.7 },
    ] },
    // The cat's trick starts: he takes the frame, the kitchen shrinking to
    // a box at the left; the camera goes with him from the chair to the tree.
    // Under the panes, the living room full frame, so no gap shows while
    // its pane grows over the kitchen's.
    { start: 144.7, name: "the cat takes the frame, the kitchen boxed at the left",
      camera: "the living-room camera, moving in with the cat from the armchair to the tree; the kitchen in a small box at the bottom left", technique: "box-in-box",
      why: "The cat becomes the subject while the box keeps the robot's blind groping going.",
      under: { pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60 }, panes: [
      { name: "living room: the chair to the tree", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, camTo: { pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40 }, camFor: 3.2, rect: [482, 0, 478, 540], rectTo: [0, 0, 960, 540], rectFor: 0.5 },
      { name: "kitchen inset", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [0, 0, 478, 540], rectTo: [24, 336, 320, 180], rectFor: 0.7 },
    ] },
    // He is the subject now: the kitchen box closes, and the living room
    // eases out to take in the whole tree for the mischief.
    { start: 150.3, name: "the mischief: the kitchen box closes",
      camera: "the living-room camera easing out to take in the whole tree; the kitchen box shrinking to nothing", technique: "box-in-box",
      why: "The kitchen box closes, so all eyes are on the cat's mischief.",
      panes: [
      { name: "living room", pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40, camTo: { pos: [15.95, 1.1, 20.9], at: [17.7, 0.85, 24.0], fov: 58 }, camFor: 2.0, rect: [0, 0, 960, 540] },
      { name: "kitchen inset, closing", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [24, 336, 320, 180], rectTo: [184, 426, 0, 0], rectFor: 0.5 },
    ] },
    // A slow push in as he works his way round the tree, wide enough for
    // the dog below, flinching, and the ornaments landing.
    { start: 154.3, name: "the mischief, pushing in",
      camera: "low, from the room's south-west, moving slowly in toward the tree", technique: "push-in",
      why: "A slow push-in as the ornaments fall, wide enough for the dog below flinching at each.",
      pos: [15.95, 1.1, 20.9], at: [17.7, 0.85, 24.0], fov: 58, camTo: { at: [17.7, 0.95, 24.0], fov: 54 }, camFor: 14.0 },
    // The last one, aimed: the cat high in the branches looks down at the
    // dog, nudges it, and it drops onto the dog's ear, both in one frame;
    // then close on the dog with it hanging there; then the cat on the
    // treetop, pleased, and the dog below.
    { start: 167.7, name: "the last one, aimed",
      camera: "low, from the room's south side, the tree's side and the dog below it", technique: "two-shot",
      why: "The cat looks straight down at the dog, nudges the last ornament off and it drops onto the dog's ear, all in one frame: an aim, not luck.",
      pos: [17.45, 0.95, 20.8], at: [17.6, 1.02, 23.7], fov: 66 },
    { start: 169.6, name: "the ornament on the dog's ear",
      camera: "low and close on the dog, from beside the rug", technique: "close-up",
      why: "The ornament hanging from the dog's ear: the frame-up takes shape.",
      pos: [16.3, 0.75, 22.85], at: [16.95, 0.5, 23.72], fov: 40 },
    { start: 170.8, name: "the cat on the treetop",
      camera: "from the room's south-west at standing height, a slight move in", technique: "two-shot",
      why: "The dog below and the pleased cat on the treetop in one frame: who did it, and who will be blamed.",
      pos: [15.2, 1.2, 19.6], at: [17.4, 1.1, 24.0], fov: 56, camTo: { at: [17.45, 1.0, 24.0], fov: 51 }, camFor: 2.5 },
    // The mischief done, a fade back to the kitchen: the last heave, CLANG,
    // the eye wiped, the turkey on the counter, and off he goes.
    { start: 173.3, name: "back in the kitchen",
      camera: "in the kitchen's corner by the hall door, looking at the oven and the counter", technique: "two-shot",
      why: "Him and his wife for the last heave, the CLANG, the wiped eye and the turkey thumped onto the counter, faded in from the living room.",
      fadeIn: 0.7, pos: [11.2, 1.4, 21.2], at: [9.3, 0.8, 23.75], fov: 64 },
    // Following him, low, from behind: out of the kitchen, up the hall,
    // simmering (indoors.js sets the camera, `follow`).
    // He sets off from the counter: low, from behind, a step back, so he
    // walks away from us, out of the kitchen and round into the hall.
    { start: 181.05, name: "he sets off, pleased, from behind",
      camera: "low in the kitchen by the oven, behind him", technique: "medium",
      why: "He walks away from us out of the kitchen, pleased and whistling, so his back and the ornament on it show.",
      pos: [8.1, 0.8, 24.4], at: [10.8, 0.85, 23.4], fov: 70 },
    // His clanking steps: the cat's ears go up; the dash back, full frame:
    // low, panning with him across the floor in front of the dog and up
    // onto the armchair.
    { start: 185.3, name: "the dash back",
      camera: "low on the living-room floor, turning with the cat from the tree to the armchair", technique: "pan",
      why: "The camera turns with the cat's gallop past the dog and up onto the armchair, the dog kept in the frame.",
      pos: [16.2, 0.55, 20.9], at: [17.1, 0.3, 22.9], fov: 70, camTo: { at: [15.62, 0.45, 24.05] }, camFor: 1.25 },
    { start: 186.7, name: "the fake nap",
      camera: "starts wide on the armchair and moves in on the cat, stopping where the dog is still in view", technique: "push-in",
      why: "The move in lands on the cat settling smug, eyes shut, faking it, with the dog in the wreckage beside him.",
      pos: [15.0, 1.4, 19.6], at: [16.0, 0.8, 23.8], fov: 66, camTo: { pos: [14.9, 1.0, 21.0], at: [15.55, 0.6, 23.82], fov: 62 }, camFor: 2.2 },
    // Behind him again as he comes into the living room; the cat's slit
    // eye on him from behind the armchair, him and the dog beyond; the cut
    // ends over his shoulder on the dog in the wreckage and the smug cat.
    { start: 190.6, name: "following him into the living room",
      camera: "low behind him, moving with him through the arch", technique: "tracking",
      why: "We come in with him and see what he sees, the tree and the dog in the wreckage, as he stops dead and starts to steam.",
      follow: true, pos: [12.6, 0.45, 19.5], at: [13.9, 0.75, 18.0], fov: 80 },
    { start: 192.8, name: "the cat's slit eye, watching him",
      camera: "low, just behind the armchair by the north wall, looking past the cat to the arch", technique: "over-the-shoulder",
      why: "The slit eye watching him, big in front, tells us the nap is fake, with him steaming at the arch and the dog in the wreckage beyond.",
      pos: [14.5, 1.05, 25.7], at: [15.45, 0.55, 22.9], fov: 72 },
    { start: 194.3, name: "the dog in the wreckage, the cat behind",
      camera: "low behind him, over his shoulder, a long lens", technique: "over-the-shoulder",
      why: "Past his back, the ornament still on it, the worried dog in the wreckage and the smug cat on the armchair: the frame-up in one frame, and the cut's last.",
      pos: [15.6, 1.4, 17.9], at: [15.4, 0.55, 23.5], fov: 52 },
  ],
  // Indoors (indoors.js): the second each move starts, from the door
  // swinging shut behind him to the fake nap.
  indoors: {
    doorShut: 74.5, start: 75, scratch: [76.7, 78.1], dragEnd: 78.8, snip: 79.4, spring: 79.6, thumb: 80.1,
    stand: 80.8, raise: 81.8, upright: 83.8, letGo: 84.5, bump: 86, wag: 87.2, lean1: 88.4, sees: 89.6, push: 90.9, letGo2: 91.5, lean2: 91.8, glare: 92.5,
    books: 92.9, shelf: 94.5, back: 95.1, wedge: 96.5, admire: 97.1, lean3: 97.9, facepalm: 98.7, book2: 99.3, holds: 99.9, tiptoe: 100.3,
    decorate: 101.3, hang: [102.3, 103.5, 104.7, 105.9, 107.1], magnetic: 108.3, pull: 108.85, snaps: [110.35, 110.9, 111.4], peel: 111.75, getsIt: 112.9, setDown: 114.7, dial: 115.7,
    rehang: 118.1, rehangs: [118.3, 121.2, 121.75, 122.3, 122.85, 123.4, 124.0], thumbs: 119.9, rise: 124.75, squeeze: 125.0, up: 125.4, snag: 125.68,
    call: 127.6, setBox: 130, goes: 130.6, atOven: 137.6, split: 138.6, ovenOpen: 140.6, steam: 141, sniff: 141.3, leapUp: 145.6, pounce: 147, climb: 148.2,
    knocks: [151.8, 153.8, 159.2, 160.8, 164.2, 165.8, 167.2, 169],
    heave: 150.6, clang: 175.3, wipe: 177.4, toCounter: 179.1, proud: 180.3, leaves: 181, catDown: 184.8, fakeNap: 188, backIn: 192.9,
  },
  // The cut being shown: the timeline ends at `end` (inside the last
  // drawn beat), holds the last frame
  // `hold` seconds, then shows a "to be continued" card for `card`
  // seconds. Remove it to play the whole story.
  cut: { end: 195.7, hold: 1.5, card: 2.5 },

  // Holds: where the movie's clock runs ahead of the story's, so a story
  // element gets the two seconds a first-time viewer needs to take it in.
  // Every time above is a story second; a hold at story second `at` adds
  // `for` seconds of movie during which the story runs at `rate` (0 holds
  // it still, 0.4 plays it at 0.4 speed). The snow, the steam, breathing,
  // tails and blinks run on the movie's clock, so a hold never goes dead.
  // `cam` moves the camera slowly over the hold and keeps it there to the
  // shot's end: `push` (a fraction of the way toward the point it looks
  // at), `fov` (degrees added), `look` (metres added to the point it looks
  // at). A hold's story stretch, `at` to `at + rate * for`, stays inside its
  // shot. A `skip` instead jumps the story ahead that many seconds, at a cut.
  // In order of `at`.
  holds: [
    // The truck parked, the story at half speed: his wife opens the door,
    // the dog trots out, she shivers and shuts it (the shot's own lens
    // narrows over it).
    { at: 2.9, for: 1.6, rate: 0.5 },
    // The dog comes out of the front door, given time to read.
    { at: 4.3, for: 1.0, rate: 0.5 },
    // The pat: the payoff of the greeting, slowed.
    { at: 14.0, for: 1.0, rate: 0.5 },
    // The three tugs at half speed, so each reads as a heave, not a flicker.
    { at: 18, for: 1.7, rate: 0.5 },
    // The scissors out of the hatch; each snip given its beat; the steam;
    // the dog's tilt; the hard snips and the bend.
    { at: 19.3, for: 1.6, rate: 0.4, cam: { push: 0.08 } },
    { at: 20.2, for: 1.6, rate: 0.5 },
    { at: 21.85, for: 0.6, rate: 0.4 },
    { at: 22.1, for: 1.9, rate: 0.25, cam: { push: 0.12, fov: -4 } },
    { at: 22.75, for: 1.2, rate: 0.5 },
    { at: 23.6, for: 0.95, rate: 0.4 },
    // The spring and the dog's startled jump, at a bit under half speed.
    { at: 27.8, for: 2.0, rate: 0.45, cam: { push: 0.06 } },
    { at: 28.8, for: 1.2, cam: { push: 0.06 } },
    // The run to the door and back: a cut and a skip over part of each
    // way; the door swung wide, a beat on it.
    { at: 31.7, skip: 0.9 },
    { at: 33.65, for: 0.6, rate: 0.5 },
    { at: 34.6, skip: 1.3 },
    { at: 41.4, for: 1.4, rate: 0.5 },
    { at: 42.45, for: 0.6, rate: 0.5 },
    { at: 44.6, for: 1.3, cam: { push: 0.1 } },
    { at: 46.2, for: 0.8, rate: 0.4 },
    { at: 48.8, for: 1.6, rate: 0.3, cam: { push: 0.08 } },
    { at: 49.28, for: 0.45 },
    { at: 49.6, for: 1.2, rate: 0.4 },
    { at: 50.8, for: 0.9, rate: 0.4 },
    { at: 51.2, for: 0.4 },
    // The aha push-in, slowed so it carries.
    { at: 54.85, for: 1.7, rate: 0.4 },
    { at: 56.6, for: 0.6 },
    { at: 57.4, for: 0.5, cam: { push: 0.05 } },
    { at: 57.4, for: 1.5, rate: 0.5 },
    // Just inside, the heel kick that shuts the door: slowed, a push-in.
    { at: 74.1, for: 1.0, rate: 0.5, cam: { push: 0.3 } },
    { at: 75.4, for: 1.0, rate: 0.5 },
    { at: 79.12, for: 0.6, rate: 0.4 },
    { at: 79.45, for: 1.05 },
    { at: 79.76, for: 2.4, rate: 0.2, cam: { push: 0.05 } },
    { at: 80.28, for: 2.0, rate: 0.25 },
    // The knock that frames the dog, slowed so a first-time viewer sees it;
    // the dog's hung head, held.
    { at: 86, for: 1.6, rate: 0.375 },
    { at: 87.85, for: 0.6, rate: 0.25 },
    { at: 96, for: 0.8, rate: 0.4 },
    { at: 108.9, for: 1.0, rate: 0.5 },
    // The long look down at the handful; then "...magnetic." lingers, his
    // head tilting as it sinks in, a slow push-in.
    { at: 112.74, for: 0.8, rate: 0.25 },
    { at: 112.95, for: 3.0, rate: 0.5, cam: { push: 0.1 } },
    { at: 117.25, for: 0.6, cam: { push: 0.06 } },
    { at: 120.9, skip: 1.15 },
    // The hook catching on the bolt as he straightens up: slowed.
    { at: 125.5, for: 1.0, rate: 0.35 },
    // The treetop: the payoff, held.
    // The cat aims the last one; it lands on the dog's ear, held.
    { at: 168.2, for: 1.2, rate: 0.4 },
    { at: 169.6, for: 0.85, cam: { push: 0.05 } },
    { at: 172.7, for: 1.0, cam: { push: 0.05 } },
    { at: 185.4, for: 1.6, rate: 0.6 },
    { at: 193.2, for: 0.7, cam: { push: 0.05 } },
    { at: 194.6, for: 1.0, cam: { push: 0.08 } },
  ],
};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The story's clock at movie second `m`: { story }, and inside a hold also
// `hold` (the hold) and `u` (0..1 through it).
CARD.clockAt = (m) => {
  let ahead = 0;
  for (const h of CARD.holds) {
    const at = h.at + ahead, r = h.rate || 0;
    if (m < at) break;
    if (h.skip) { ahead -= h.skip; continue; }
    if (m < at + h.for) return { story: h.at + (m - at) * r, hold: h, u: (m - at) / h.for };
    ahead += h.for * (1 - r);
  }
  return { story: m - ahead };
};

// The movie second that story second `story` plays at (after a hold that
// holds it still).
CARD.movieAt = (story) => {
  let ahead = 0;
  for (const h of CARD.holds) {
    const r = h.rate || 0;
    if (story < h.at) break;
    if (h.skip) { if (story < h.at + h.skip) return h.at + ahead; ahead -= h.skip; continue; }
    if (story < h.at + r * h.for) return h.at + ahead + (story - h.at) / r;
    ahead += h.for * (1 - r);
  }
  return story + ahead;
};

// The first movie second whose story second is `story` or later: where a
// shot or a beat that starts at story second `story` first shows. Unlike
// CARD.movieAt it counts a hold that holds `story` still from the hold's
// start, since that hold is already on screen. tools/beats.mjs reads it.
CARD.shownAt = (story) => {
  let ahead = 0;
  for (const h of CARD.holds) {
    const at = h.at + ahead, r = h.rate || 0;
    if (story <= h.at) return story + ahead;
    if (h.skip) { if (story < h.at + h.skip) return at; ahead -= h.skip; continue; }
    if (r > 0 && story <= h.at + r * h.for) return at + (story - h.at) / r;
    ahead += h.for * (1 - r);
  }
  return story + ahead;
};

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
