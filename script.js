// The card's running order, as data. Each beat has a start and an end in
// seconds, the scene it belongs to, what we see, and whether the rough cut
// draws it yet. Nothing here draws: the scene modules and the player read it.
"use strict";

const CARD = {
  beats: [
    { start: 0, end: 5.9, scene: 1, drawn: true, title: "Home with the tree",
      see: "From the neighbour's upstairs window: the truck pulls in off the street, nose first up the driveway, the tree in its bed wrapped tight in netting. Out he gets, and the dog comes out of the front door." },
    { start: 5.9, end: 12.5, scene: 1, drawn: true, title: "Easy carry",
      see: "The narrow bundle slides out of the bed and up onto his shoulder. He whistles across the lawn; the dog trots out to meet him." },
    { start: 12.5, end: 17.1, scene: 1, drawn: true, title: "Hi, buddy",
      see: "He sees the dog and sets the bundle down right there on the lawn to greet him: a crouch, a pat on the head, 'hi, buddy!'. The dog trots off to sit and watch; he rubs his hands and turns back to the bundle." },
    { start: 17.1, end: 27.1, scene: 1, drawn: true, title: "The unwrapping",
      see: "Right there on the lawn, the dog watching, tilting his head at each gag: a knot that won't give, netting snagged on his fingers and his antenna, scissors that bend, a wipe of the brow, pruning shears. SNIP." },
    { start: 27.1, end: 30.8, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 30.8, end: 40.4, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 40.4, end: 50.5, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the stuck tree; the idea in a thought bubble (the open tree bumps the frame, the wrapped bundle slides through); 'aha!'; palm over his eye. He scoops up the netting." },
    { start: 50.5, end: 57.7, scene: 1, drawn: true, title: "Re-bagging",
      see: "He hugs the branches in and the netting crawls two-thirds up; a thumbs-up; SPROING: the tree bursts open and the netting flies onto HIM. Bagged, two stiff hops, over like a log." },
    { start: 57.7, end: 60, scene: 1, drawn: true, title: "Wriggling free",
      see: "A blink; he inches like a caterpillar, the bag slips off over his head; he gets up fuming and glares at the tree." },
    { start: 60, end: 63.6, scene: 1, drawn: true, title: "The smart way",
      see: "From the tip this time: the netting slides down toward the trunk and the branches fold back flat. A knot, a dusting of hands, a suspicious look: it holds." },
    { start: 63.6, end: 66.6, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel; the door swings shut behind him." },
    { start: 66.6, end: 72.4, scene: 2, drawn: true, title: "Inside",
      see: "In through the arch, dragging the bundle by its trunk to the corner, whistling; on the way past he stops for a fond scratch on the sleeping dog's head, whose tail thumps. Snip: it springs open and he hops clear. The cat's ear twitches; the dog lifts his head. Thumbs up." },
    { start: 72.4, end: 84.5, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into the stand and kneels to tighten it. He turns to show the dog, thumbs up; behind him it leans at the dog, who scoots off his rug. He wags a finger at the dog, whose head hangs; then he sees it was the tree. He pushes it back; it leans again." },
    { start: 84.5, end: 92.9, scene: 2, drawn: true, title: "The books",
      see: "Books from the shelf, one wedged under the stand's foot: upright! Then it leans the other way. Hand to face. The second book: it holds. He backs away on tiptoe." },
    { start: 92.9, end: 99.9, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 99.9, end: 109.7, scene: 3, drawn: true, title: "Magnetic",
      see: "He leans in close. Close on one ornament: it trembles, leans toward him, and SNAPS onto his chest. A second, quicker; a third, quickest. He peels them off, and gets it." },
    { start: 109.7, end: 116.7, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns away; one leaps onto his back. He doesn't notice." },
    { start: 116.7, end: 119.5, scene: 4, drawn: true, title: "The call",
      see: "From the kitchen: 'Dear! The turkey!' He sets the empty box on the side table by the armchair; the cat's eye opens a slit." },
    { start: 119.5, end: 127.7, scene: 4, drawn: true, title: "Through the house",
      see: "The roof off: out through the arch, up the hall, in at the kitchen door; his wife at the oven. The cat's head lifts." },
    { start: 127.7, end: 173.9, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room: mitts, steam fogging his eye, a turkey that won't budge | the cat climbs the tree and bats the ornaments off; the dog watches, worried. Side by side, a box in a box, a swap." },
    { start: 173.9, end: 185.4, scene: 4, drawn: true, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on his ear." },
    { start: 185.4, end: 193.4, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 193.4, end: 198.4, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 198.4, end: 203.4, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 203.4, end: 209.4, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 209.4, end: 218.4, scene: 6, drawn: false, title: "Family photo",
      see: "She puts the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, greet: 13.1, snip: 17.1, spring: 27.1, sit: 27.6, getUp: 29, toTrunk: 29.7, push: 30.8,
    shove: 34, recoil: 35.6, fume: 36.1, backUp: 36.8, charge: 37.1, strain: 37.7, bounce: 38.2,
    realize: 40.4, fetch: 49, rebag: 50.5, wriggle: 57.7, tipFirst: 60, slide: 63.6, end: 66.6,
  },
  // Scene 1's cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  shots: [
    { start: 0, name: "the neighbour's upstairs window", pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46 },
    // The dog comes out of the front door just after he gets out of the cab.
    { start: 5.5, name: "at the tailgate", pos: [7.6, 1.6, 8.4], at: [3.1, 0.9, 10.0], fov: 56 },
    // The hoist and the carry, with the door in view behind: the dog
    // waiting on the path, then trotting across the lawn to meet him, and
    // he sets the bundle down. (The tailgate shot, without the dog, is kept
    // to 2 s.)
    { start: 7.5, name: "across the lawn", pos: [8.9, 1.7, 2.2], at: [6.6, 0.8, 10.5], fov: 72 },
    // One unbroken two-shot: hi, buddy (a pat), the dog off to sit and
    // watch, and the unwrapping starts right there.
    { start: 13.1, name: "close on the lawn: hi, buddy", pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    { start: 19, name: "the snag, closer", pos: [10.3, 1.1, 9.0], at: [9.2, 0.75, 11.1], fov: 58 },
    { start: 20.2, name: "close on the unwrapping, again", pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    // The dog's reaction to the antenna snag, low from his side, the
    // robot in the frame with him: up, a step back, a long head tilt.
    { start: 21.7, name: "the dog reacts", pos: [12.4, 0.85, 10.9], at: [9.45, 0.55, 12.0], fov: 62 },
    { start: 22.5, name: "the scissors, closer", pos: [10.3, 1.0, 9.1], at: [9.3, 0.65, 11.1], fov: 54 },
    { start: 24.3, name: "close on the unwrapping, last", pos: [11.2, 1.35, 7.9], at: [9.0, 0.5, 11.6], fov: 60 },
    // The tree bowls him toward the dog, who bolts back in at the door:
    // the robot, the tree, the dog and the door all in the frame.
    { start: 27.75, name: "the dog bolts", pos: [10.4, 1.4, 7.6], at: [10.6, 0.6, 13.8], fov: 56 },
    { start: 28.75, name: "back on his feet, close", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 29.7, name: "the door revealed", pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    { start: 32.6, name: "at the door", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 34, name: "the shoves, from the side", pos: [9.6, 1.2, 15.0], at: [12.6, 0.8, 15.4], fov: 60 },
    { start: 35.8, name: "fuming, close", pos: [10.6, 1.4, 13.2], at: [12.6, 1.3, 15.0], fov: 58 },
    { start: 36.6, name: "at the door, wide again", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 70 },
    { start: 38.2, name: "flung", pos: [9.8, 1.5, 11.6], at: [13.4, 0.6, 14.0], fov: 60 },
    { start: 40.4, name: "he turns to the netting", pos: [10.4, 1.5, 9.6], at: [13.0, 1.0, 12.8], fov: 56 },
    { start: 40.9, name: "the netting, over his shoulder", pos: [14.7, 1.7, 12.3], at: [8.5, 0.2, 10.8], fov: 50, camTo: { fov: 30 } },
    { start: 42.3, name: "he looks at the stuck tree", pos: [10.4, 1.5, 9.6], at: [12.9, 1.0, 13.2], fov: 56 },
    { start: 43.4, name: "the idea", pos: [10.0, 1.6, 9.0], at: [12.8, 1.5, 12.6], fov: 66 },
    { start: 46.4, name: "aha", pos: [10.0, 1.6, 9.0], at: [12.8, 1.5, 12.6], fov: 66, camTo: { pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 } },
    { start: 47.4, name: "hand to face, held", pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 },
    { start: 49, name: "scooping up the netting", pos: [10.9, 1.3, 8.4], at: [8.7, 0.5, 10.9], fov: 56 },
    { start: 49.8, name: "re-bagging, side on", pos: [8.4, 1.3, 14.4], at: [12.4, 0.6, 14.0], fov: 74 },
    { start: 56.2, name: "bagged, close", pos: [10.6, 1.1, 14.2], at: [12.1, 0.0, 12.65], fov: 64 },
    { start: 59.9, name: "the smart way, side on", pos: [8.4, 1.4, 14.6], at: [12.4, 0.6, 14.2], fov: 72 },
    { start: 63.6, name: "in with ease", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    // Inside (indoors.js): the living room.
    { start: 66.6, name: "inside: in through the arch", pos: [17.2, 1.9, 16.3], at: [16.6, 0.7, 22.0], fov: 80 },
    // On the way past, a fond scratch on the sleeping dog's head; his tail thumps.
    { start: 68.15, name: "a scratch for the dog", pos: [17.9, 1.15, 25.4], at: [16.6, 0.5, 23.1], fov: 60 },
    { start: 70.7, name: "the snip", pos: [19.3, 1.3, 20.6], at: [17.9, 0.5, 23.3], fov: 60 },
    { start: 71.35, name: "the cat's ear", pos: [15.7, 1.0, 22.4], at: [14.25, 0.55, 24.2], fov: 40 },
    { start: 71.85, name: "thumbs up, the dog looks up", pos: [16.0, 1.5, 18.4], at: [17.8, 0.8, 23.2], fov: 64 },
    { start: 72.4, name: "standing it up", pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    // Always blamed: the tree leans at the dog, who scoots; he wags a finger
    // at the dog, whose ears droop; then he sees it was the tree.
    // From his side, so the box sits beside his heel, not in front of him.
    { start: 77.2, name: "tsk tsk: at the dog", pos: [19.3, 1.5, 18.95], at: [17.15, 0.7, 23.0], fov: 62 },
    // Side on as the ornament rolls to the dog and he turns on him: him, the dog with the ornament at his
    // paws, and the tree behind them, all clear of each other.
    { start: 78.3, name: "tsk tsk: side on, the dog and the ornament", pos: [14.7, 1.15, 20.7], at: [16.75, 0.55, 22.6], fov: 62 },
    { start: 81.25, name: "standing it up, again", pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    { start: 84.5, name: "to the bookshelf", pos: [14.2, 1.6, 19.5], at: [19.0, 0.9, 20.5], fov: 72 },
    { start: 87.1, name: "the wedge", pos: [17.9, 0.9, 21.7], at: [18.2, 0.35, 24.0], fov: 62 },
    { start: 88.7, name: "it leans the other way", pos: [16.0, 1.5, 19.4], at: [18.4, 1.0, 23.8], fov: 60 },
    { start: 92.9, name: "decorating", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    // The magnetic gag: close on the purple one by his head as it trembles
    // and leans toward him; SNAP onto his head; then from the side for the
    // next two, quicker, and his reactions.
    { start: 100.45, name: "the pull, extreme close", pos: [18.3, 0.74, 22.55], at: [18.1, 0.72, 23.6], fov: 56, camTo: { fov: 44 }, camFor: 1.5 },
    { start: 102.01, name: "clink: from the side", pos: [19.6, 1.1, 22.3], at: [18.05, 0.88, 23.8], fov: 48 },
    // He turns his magnetism down: tight on the panel on his forearm.
    { start: 107.3, name: "the magnetism panel, close", pos: [18.50, 0.98, 23.22], at: [17.95, 0.89, 23.71], fov: 30 },
    { start: 109.3, name: "arm's length", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    // Two hung, then a cut (and a skip, CARD.holds) to the last one.
    { start: 111.35, name: "arm's length, the last one", pos: [16.0, 1.3, 20.6], at: [18.0, 0.9, 23.6], fov: 56 },
    { start: 115.2, name: "clink, on his back", pos: [19.3, 1.2, 23.0], at: [16.4, 0.9, 23.2], fov: 44 },
    // The turkey: the call, the walk through the house (a cutaway, the
    // roof off, craning toward the kitchen), then the split screen.
    { start: 116.7, name: "the call", pos: [16.4, 1.9, 18.8], at: [15.6, 0.7, 23.2], fov: 70 },
    { start: 119.5, name: "through the house (cutaway)", cutaway: true, pos: [17.5, 10, 10.5], at: [11.8, 0, 22.0], fov: 60, camTo: { pos: [15.5, 8.5, 13.5] } },
    // The split screen, one grammar. It opens side by side: the kitchen at
    // the left, where the action is; the living room calm at the right.
    { start: 127.7, name: "split: kitchen | living room", under: { cutaway: true, pos: [15.5, 8.5, 13.5], at: [11.8, 0, 22.0], fov: 60 }, panes: [
      { name: "kitchen", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [-478, 0, 478, 540], rectTo: [0, 0, 478, 540], rectFor: 0.7 },
      { name: "living room: the armchair and the dog", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, rect: [960, 0, 478, 540], rectTo: [482, 0, 478, 540], rectFor: 0.7 },
    ] },
    // The cat's trick starts: he takes the frame, the kitchen shrinking to
    // a box at the left; the camera goes with him from the chair to the tree.
    // Under the panes, the living room full frame, so no gap shows while
    // its pane grows over the kitchen's.
    { start: 133.8, name: "the cat takes the frame, the kitchen boxed at the left", under: { pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60 }, panes: [
      { name: "living room: the chair to the tree", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, camTo: { pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40 }, camFor: 3.2, rect: [482, 0, 478, 540], rectTo: [0, 0, 960, 540], rectFor: 0.5 },
      { name: "kitchen inset", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [0, 0, 478, 540], rectTo: [24, 336, 320, 180], rectFor: 0.7 },
    ] },
    // He is the subject now: the kitchen box closes, and the living room
    // eases out to take in the whole tree for the mischief.
    { start: 139.4, name: "the mischief: the kitchen box closes", panes: [
      { name: "living room", pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40, camTo: { pos: [15.95, 1.1, 20.9], at: [17.7, 0.85, 24.0], fov: 58 }, camFor: 2.0, rect: [0, 0, 960, 540] },
      { name: "kitchen inset, closing", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [24, 336, 320, 180], rectTo: [184, 426, 0, 0], rectFor: 0.5 },
    ] },
    // A slow push in as he works his way round the tree, wide enough for
    // the dog below, flinching, and the ornaments landing.
    { start: 143.4, name: "the mischief, pushing in", pos: [15.95, 1.1, 20.9], at: [17.7, 0.85, 24.0], fov: 58, camTo: { at: [17.7, 0.95, 24.0], fov: 54 }, camFor: 14.0 },
    // The last one drops into the frame onto the dog's ear: close on him;
    // then the cat on the treetop, pleased, and the dog below, one two-shot.
    { start: 158.15, name: "the ornament on the dog's ear", pos: [16.3, 0.75, 22.85], at: [16.95, 0.5, 23.72], fov: 40 },
    { start: 159.9, name: "the cat on the treetop", pos: [15.2, 1.2, 19.6], at: [17.4, 1.1, 24.0], fov: 56, camTo: { at: [17.45, 1.0, 24.0], fov: 51 }, camFor: 2.5 },
    // The mischief done, a fade back to the kitchen: the last heave, CLANG,
    // the eye wiped, the turkey on the counter, and off he goes.
    { start: 162.4, name: "back in the kitchen", fadeIn: 0.7, pos: [10.6, 1.4, 21.9], at: [8.4, 0.8, 24.4], fov: 64 },
    // Following him, low, from behind: out of the kitchen, up the hall,
    // simmering (indoors.js sets the camera, `follow`).
    // He sets off from the counter: low, from behind, a step back, so he
    // walks away from us, out of the kitchen and round into the hall.
    { start: 170.15, name: "he sets off, simmering, from behind", pos: [8.1, 0.8, 24.4], at: [10.8, 0.85, 23.4], fov: 70 },
    // His clanking steps: the cat's ears go up; the dash back, full frame:
    // low, panning with him across the floor in front of the dog and up
    // onto the armchair.
    { start: 174.4, name: "the dash back", pos: [16.2, 0.55, 20.9], at: [17.1, 0.3, 22.9], fov: 52, camTo: { at: [14.5, 0.45, 24.1] }, camFor: 1.25 },
    { start: 175.8, name: "the fake nap", pos: [15.0, 1.4, 19.6], at: [16.0, 0.8, 23.8], fov: 66, camTo: { pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 }, camFor: 2.2 },
    // Behind him again as he comes into the living room; the cat's slit
    // eye on him; the two-shot the cut ends on: the dog in the wreckage in
    // front, the smug cat on the armchair behind.
    { start: 179.7, name: "following him into the living room", follow: true, pos: [12.6, 0.45, 19.5], at: [13.9, 0.75, 18.0], fov: 80 },
    { start: 181.9, name: "the cat's slit eye, watching him", pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 },
    { start: 183.4, name: "the dog in the wreckage, the cat behind", pos: [19.0, 0.65, 20.6], at: [16.08, 0.29, 23.33], fov: 24 },
  ],
  // Indoors (indoors.js): the second each move starts, from the door
  // swinging shut behind him to the fake nap.
  indoors: {
    doorShut: 66.1, start: 66.6, scratch: [68.3, 69.7], dragEnd: 70.4, snip: 71, spring: 71.2, thumb: 71.7,
    stand: 72.4, raise: 73.4, upright: 75.4, letGo: 76.1, bump: 77.6, wag: 78.8, lean1: 80, sees: 81.2, push: 82.5, letGo2: 83.1, lean2: 83.4, glare: 84.1,
    books: 84.5, shelf: 86.1, back: 86.7, wedge: 88.1, admire: 88.7, lean3: 89.5, facepalm: 90.3, book2: 90.9, holds: 91.5, tiptoe: 91.9,
    decorate: 92.9, hang: [93.9, 95.1, 96.3, 97.5, 98.7], magnetic: 99.9, pull: 100.45, snaps: [101.95, 102.5, 103], peel: 103.35, getsIt: 104.5, setDown: 106.3, dial: 107.3,
    arms: 109.7, armHang: [109.9, 110.6, 111.3, 112, 112.7, 113.4], admire2: 114.1, turnAway: 114.9, onBack: 115.3,
    call: 116.7, setBox: 119.1, goes: 119.7, atOven: 126.7, split: 127.7, ovenOpen: 129.7, steam: 130.1, sniff: 130.4, leapUp: 134.7, pounce: 136.1, climb: 137.3,
    knocks: [140.9, 142.9, 148.3, 149.9, 153.3, 154.9, 156.3, 158.1],
    heave: 139.7, clang: 164.4, wipe: 166.5, toCounter: 168.2, proud: 169.4, leaves: 170.1, catDown: 173.9, fakeNap: 177.1, backIn: 182,
  },
  // The cut being shown: the timeline ends at `end` (inside the last
  // drawn beat), holds the last frame
  // `hold` seconds, then shows a "to be continued" card for `card`
  // seconds. Remove it to play the whole story.
  cut: { end: 184.8, hold: 1.5, card: 2.5 },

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
    // The dog comes out of the front door, given time to read.
    { at: 4.3, for: 1.0, rate: 0.5 },
    // The pat: the payoff of the greeting, slowed.
    { at: 14.0, for: 1.0, rate: 0.5 },
    { at: 18, for: 0.4, rate: 0.5 },
    { at: 19.3, for: 1.5, rate: 0.4, cam: { push: 0.08 } },
    { at: 21.4, for: 0.95, rate: 0.3 },
    { at: 21.69, for: 0.5 },
    { at: 21.9, for: 1.8, rate: 0.25, cam: { push: 0.12, fov: -4 } },
    { at: 23.9, for: 0.95, rate: 0.4 },
    // The bolt at a bit under half speed, so it reads: he keeps running.
    { at: 27.8, for: 2.0, rate: 0.45, cam: { push: 0.06 } },
    { at: 28.8, for: 1.2, cam: { push: 0.06 } },
    { at: 33, for: 1.4, rate: 0.5 },
    { at: 34.05, for: 0.6, rate: 0.5 },
    { at: 36.2, for: 1.3, cam: { push: 0.1 } },
    { at: 37.8, for: 0.8, rate: 0.4 },
    { at: 40.4, for: 1.6, rate: 0.3, cam: { push: 0.08 } },
    { at: 40.88, for: 0.45 },
    { at: 41.2, for: 1.2, rate: 0.4 },
    { at: 42.8, for: 0.4, cam: { push: 0.12, look: [0, 0.05, 0] } },
    { at: 48.2, for: 0.6 },
    { at: 49, for: 0.5, cam: { push: 0.05 } },
    { at: 49, for: 1.5, rate: 0.5 },
    { at: 67, for: 1.0, rate: 0.5 },
    { at: 70.72, for: 0.6, rate: 0.4 },
    { at: 71.05, for: 1.05 },
    { at: 71.36, for: 2.4, rate: 0.2, cam: { push: 0.15, fov: -6 } },
    { at: 71.88, for: 2.0, rate: 0.25 },
    // The knock that frames the dog, slowed so a first-time viewer sees it;
    // the dog's hung head, held.
    { at: 77.6, for: 1.6, rate: 0.375 },
    { at: 79.45, for: 0.6, rate: 0.25 },
    { at: 87.6, for: 0.8, rate: 0.4 },
    { at: 100.5, for: 1.0, rate: 0.5 },
    // The long look down at the handful; then "...magnetic." lingers, his
    // head tilting as it sinks in, a slow push-in.
    { at: 104.34, for: 0.8, rate: 0.25 },
    { at: 104.55, for: 3.0, rate: 0.5, cam: { push: 0.1 } },
    { at: 108.85, for: 0.6, cam: { push: 0.06 } },
    { at: 111.35, skip: 2.0 },
    { at: 115.6, for: 1.0, cam: { push: 0.08 } },
    // The treetop: the payoff, held.
    { at: 161.8, for: 1.0, cam: { push: 0.05 } },
    { at: 174.5, for: 1.6, rate: 0.6 },
    { at: 182.3, for: 0.7, cam: { push: 0.05 } },
    { at: 183.7, for: 1.0, cam: { push: 0.08 } },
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

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
