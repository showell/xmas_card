// The card's running order, as data. Each beat has a start and an end in
// seconds, the scene it belongs to, what we see, and whether the rough cut
// draws it yet. Nothing here draws: the scene modules and the player read it.
"use strict";

const CARD = {
  beats: [
    { start: 0, end: 5.9, scene: 1, drawn: true, title: "Home with the tree",
      see: "From the neighbour's upstairs window: the truck pulls in off the street, nose first up the driveway, the tree in its bed wrapped tight in netting. Out he gets." },
    { start: 5.9, end: 12.5, scene: 1, drawn: true, title: "Easy carry",
      see: "The narrow bundle slides out of the bed and up onto his shoulder. He whistles across the lawn and sets it down." },
    { start: 12.5, end: 23.1, scene: 1, drawn: true, title: "The unwrapping",
      see: "Close on him, no door in sight: a knot that won't give, netting snagged on his fingers and his antenna, scissors that bend, a wipe of the brow, pruning shears. SNIP." },
    { start: 23.1, end: 26.8, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 26.8, end: 36.4, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 36.4, end: 46.5, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the stuck tree; the idea in a thought bubble (the open tree bumps the frame, the wrapped bundle slides through); 'aha!'; palm over his eye. He scoops up the netting." },
    { start: 46.5, end: 53.7, scene: 1, drawn: true, title: "Re-bagging",
      see: "He hugs the branches in and the netting crawls two-thirds up; a thumbs-up; SPROING: the tree bursts open and the netting flies onto HIM. Bagged, two stiff hops, over like a log." },
    { start: 53.7, end: 56.0, scene: 1, drawn: true, title: "Wriggling free",
      see: "A blink; he inches like a caterpillar, the bag slips off over his head; he gets up fuming and glares at the tree." },
    { start: 56.0, end: 59.6, scene: 1, drawn: true, title: "The smart way",
      see: "From the tip this time: the netting slides down toward the trunk and the branches fold back flat. A knot, a dusting of hands, a suspicious look: it holds." },
    { start: 59.6, end: 62.6, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel; the door swings shut behind him." },
    { start: 62.6, end: 68.4, scene: 2, drawn: true, title: "Inside",
      see: "In through the arch, dragging the bundle by its trunk to the corner, whistling; on the way past he stops for a fond scratch on the sleeping dog's head, whose tail thumps. Snip: it springs open and he hops clear. The cat's ear twitches; the dog lifts his head. Thumbs up." },
    { start: 68.4, end: 80.5, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into the stand and kneels to tighten it. He turns to show the dog, thumbs up; behind him it leans at the dog, who scoots off his rug. He wags a finger at the dog, whose head hangs; then he sees it was the tree. He pushes it back; it leans again." },
    { start: 80.5, end: 88.9, scene: 2, drawn: true, title: "The books",
      see: "Books from the shelf, one wedged under the stand's foot: upright! Then it leans the other way. Hand to face. The second book: it holds. He backs away on tiptoe." },
    { start: 88.9, end: 95.9, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 95.9, end: 103.3, scene: 3, drawn: true, title: "Magnetic",
      see: "He leans in close. Close on one ornament: it trembles, leans toward him, and SNAPS onto his chest. A second, quicker; a third, quickest. He peels them off, and gets it." },
    { start: 103.3, end: 110.3, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns away; one leaps onto his back. He doesn't notice." },
    { start: 110.3, end: 113.1, scene: 4, drawn: true, title: "The call",
      see: "From the kitchen: 'Dear! The turkey!' He sets the empty box on the side table by the armchair; the cat's eye opens a slit." },
    { start: 113.1, end: 121.3, scene: 4, drawn: true, title: "Through the house",
      see: "The roof off: out through the arch, up the hall, in at the kitchen door; his wife at the oven. The cat's head lifts." },
    { start: 121.3, end: 167.5, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room: mitts, steam fogging his eye, a turkey that won't budge | the cat climbs the tree and bats the ornaments off; the dog watches, worried. Side by side, a box in a box, a swap." },
    { start: 167.5, end: 179.0, scene: 4, drawn: true, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on his ear." },
    { start: 179.0, end: 187.0, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 187.0, end: 192.0, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 192.0, end: 197.0, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 197.0, end: 203.0, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 203.0, end: 212.0, scene: 6, drawn: false, title: "Family photo",
      see: "She puts the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, snip: 13.1, spring: 23.1, sit: 23.6, getUp: 25.0, toTrunk: 25.7, push: 26.8,
    shove: 30.0, recoil: 31.6, fume: 32.1, backUp: 32.8, charge: 33.1, strain: 33.7, bounce: 34.2,
    realize: 36.4, fetch: 45.0, rebag: 46.5, wriggle: 53.7, tipFirst: 56.0, slide: 59.6, end: 62.6,
  },
  // Scene 1's cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  shots: [
    { start: 0, name: "the neighbour's upstairs window", pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46 },
    { start: 5.0, name: "at the tailgate", pos: [7.6, 1.6, 8.4], at: [3.1, 0.9, 10.0], fov: 56 },
    // The carry, with the door in view behind: we'll want it later.
    { start: 8.7, name: "across the lawn", pos: [8.9, 1.7, 2.2], at: [6.6, 0.8, 10.5], fov: 72 },
    { start: 13.1, name: "close on the unwrapping", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 15.0, name: "the snag, closer", pos: [10.3, 1.1, 9.0], at: [9.2, 0.75, 11.1], fov: 58 },
    { start: 16.2, name: "close on the unwrapping, again", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    // The dog at a safe distance, tilting his head at it all.
    { start: 17.7, name: "the dog watches", pos: [13.4, 0.75, 11.3], at: [11.55, 0.5, 13.85], fov: 56 },
    { start: 18.5, name: "the scissors, closer", pos: [10.3, 1.0, 9.1], at: [9.3, 0.65, 11.1], fov: 54 },
    { start: 20.3, name: "close on the unwrapping, last", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    // The dog bolts back in at the door.
    { start: 23.75, name: "the dog bolts", pos: [10.2, 1.1, 11.0], at: [12.3, 0.45, 15.4], fov: 52 },
    { start: 24.75, name: "back on his feet, close", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 25.7, name: "the door revealed", pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    { start: 28.6, name: "at the door", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 30.0, name: "the shoves, from the side", pos: [9.6, 1.2, 15.0], at: [12.6, 0.8, 15.4], fov: 60 },
    { start: 31.8, name: "fuming, close", pos: [10.6, 1.4, 13.2], at: [12.6, 1.3, 15.0], fov: 58 },
    { start: 32.6, name: "at the door, wide again", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 70 },
    { start: 34.2, name: "flung", pos: [9.8, 1.5, 11.6], at: [13.4, 0.6, 14.0], fov: 60 },
    { start: 36.4, name: "he turns to the netting", pos: [10.4, 1.5, 9.6], at: [13.0, 1.0, 12.8], fov: 56 },
    { start: 36.9, name: "the netting, over his shoulder", pos: [14.7, 1.7, 12.3], at: [8.5, 0.2, 10.8], fov: 50, camTo: { fov: 30 } },
    { start: 38.3, name: "he looks at the stuck tree", pos: [10.4, 1.5, 9.6], at: [12.9, 1.0, 13.2], fov: 56 },
    { start: 39.4, name: "the idea", pos: [10.0, 1.6, 9.0], at: [12.8, 1.5, 12.6], fov: 66 },
    { start: 42.4, name: "aha", pos: [10.0, 1.6, 9.0], at: [12.8, 1.5, 12.6], fov: 66, camTo: { pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 } },
    { start: 43.4, name: "hand to face, held", pos: [11.9, 1.3, 10.8], at: [13.3, 0.95, 12.3], fov: 48 },
    { start: 45.0, name: "scooping up the netting", pos: [10.9, 1.3, 8.4], at: [8.7, 0.5, 10.9], fov: 56 },
    { start: 45.8, name: "re-bagging, side on", pos: [8.4, 1.3, 14.4], at: [12.4, 0.6, 14.0], fov: 74 },
    { start: 52.2, name: "bagged, close", pos: [10.6, 1.1, 14.2], at: [12.1, 0.0, 12.65], fov: 64 },
    { start: 55.9, name: "the smart way, side on", pos: [8.4, 1.4, 14.6], at: [12.4, 0.6, 14.2], fov: 72 },
    { start: 59.6, name: "in with ease", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    // Inside (indoors.js): the living room.
    { start: 62.6, name: "inside: in through the arch", pos: [17.2, 1.9, 16.3], at: [16.6, 0.7, 22.0], fov: 80 },
    // On the way past, a fond scratch on the sleeping dog's head; his tail thumps.
    { start: 64.15, name: "a scratch for the dog", pos: [17.9, 1.15, 25.4], at: [16.6, 0.5, 23.1], fov: 60 },
    { start: 66.7, name: "the snip", pos: [19.3, 1.3, 20.6], at: [17.9, 0.5, 23.3], fov: 60 },
    { start: 67.35, name: "the cat's ear", pos: [15.7, 1.0, 22.4], at: [14.25, 0.55, 24.2], fov: 40 },
    { start: 67.85, name: "thumbs up, the dog looks up", pos: [16.0, 1.5, 18.4], at: [17.8, 0.8, 23.2], fov: 64 },
    { start: 68.4, name: "standing it up", pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    // Always blamed: the tree leans at the dog, who scoots; he wags a finger
    // at the dog, whose ears droop; then he sees it was the tree.
    // From his side, so the box sits beside his heel, not in front of him.
    { start: 73.2, name: "tsk tsk: at the dog", pos: [19.3, 1.5, 18.95], at: [17.15, 0.7, 23.0], fov: 62 },
    { start: 77.25, name: "standing it up, again", pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    { start: 80.5, name: "to the bookshelf", pos: [14.2, 1.6, 19.5], at: [19.0, 0.9, 20.5], fov: 72 },
    { start: 83.1, name: "the wedge", pos: [17.9, 0.9, 21.7], at: [18.2, 0.35, 24.0], fov: 62 },
    { start: 84.7, name: "it leans the other way", pos: [16.0, 1.5, 19.4], at: [18.4, 1.0, 23.8], fov: 60 },
    { start: 88.9, name: "decorating", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    // The magnetic gag: close on the purple one by his head as it trembles
    // and leans toward him; SNAP onto his head; then from the side for the
    // next two, quicker, and his reactions.
    { start: 96.45, name: "the pull, extreme close", pos: [18.3, 0.74, 22.55], at: [18.1, 0.72, 23.6], fov: 56, camTo: { fov: 44 }, camFor: 1.5 },
    { start: 98.01, name: "clink: from the side", pos: [19.6, 1.1, 22.3], at: [18.05, 0.88, 23.8], fov: 48 },
    // He turns his magnetism down: tight on the panel on his forearm.
    { start: 100.9, name: "the magnetism panel, close", pos: [18.50, 0.98, 23.22], at: [17.95, 0.89, 23.71], fov: 30 },
    { start: 102.9, name: "arm's length", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    // Two hung, then a cut (and a skip, CARD.holds) to the last one.
    { start: 104.95, name: "arm's length, the last one", pos: [16.0, 1.3, 20.6], at: [18.0, 0.9, 23.6], fov: 56 },
    { start: 108.8, name: "clink, on his back", pos: [19.3, 1.2, 23.0], at: [16.4, 0.9, 23.2], fov: 44 },
    // The turkey: the call, the walk through the house (a cutaway, the
    // roof off, craning toward the kitchen), then the split screen.
    { start: 110.3, name: "the call", pos: [16.4, 1.9, 18.8], at: [15.6, 0.7, 23.2], fov: 70 },
    { start: 113.1, name: "through the house (cutaway)", cutaway: true, pos: [17.5, 10, 10.5], at: [11.8, 0, 22.0], fov: 60, camTo: { pos: [15.5, 8.5, 13.5] } },
    // The split screen, one grammar. It opens side by side: the kitchen at
    // the left, where the action is; the living room calm at the right.
    { start: 121.3, name: "split: kitchen | living room", under: { cutaway: true, pos: [15.5, 8.5, 13.5], at: [11.8, 0, 22.0], fov: 60 }, panes: [
      { name: "kitchen", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [-478, 0, 478, 540], rectTo: [0, 0, 478, 540], rectFor: 0.7 },
      { name: "living room: the armchair and the dog", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, rect: [960, 0, 478, 540], rectTo: [482, 0, 478, 540], rectFor: 0.7 },
    ] },
    // The cat's trick starts: he takes the frame, the kitchen shrinking to
    // a box at the left; the camera goes with him from the chair to the tree.
    { start: 127.4, name: "the cat takes the frame, the kitchen boxed at the left", panes: [
      { name: "living room: the chair to the tree", pos: [15.7, 1.3, 19.9], at: [15.75, 0.5, 24.0], fov: 60, camTo: { pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40 }, camFor: 3.2, rect: [482, 0, 478, 540], rectTo: [0, 0, 960, 540], rectFor: 0.7 },
      { name: "kitchen inset", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [0, 0, 478, 540], rectTo: [24, 336, 320, 180], rectFor: 0.7 },
    ] },
    // He is the subject now: the kitchen box closes, and the living room
    // eases out to take in the whole tree for the mischief.
    { start: 133.0, name: "the mischief: the kitchen box closes", panes: [
      { name: "living room", pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40, camTo: { pos: [16.3, 1.15, 21.4], at: [17.85, 0.95, 24.0], fov: 44 }, camFor: 2.0, rect: [0, 0, 960, 540] },
      { name: "kitchen inset, closing", pos: [9.9, 1.35, 22.85], at: [8.1, 0.85, 24.8], fov: 54, rect: [24, 336, 320, 180], rectTo: [184, 426, 0, 0], rectFor: 0.5 },
    ] },
    // A slow push in as he works his way round the tree.
    { start: 137.0, name: "the mischief, pushing in", pos: [16.3, 1.15, 21.4], at: [17.85, 0.95, 24.0], fov: 44, camTo: { at: [17.85, 1.2, 24.0], fov: 42 }, camFor: 14.0 },
    // The last one drops into the frame onto the dog's ear: close on him;
    // then up to the cat on the treetop, pleased, the dog below him.
    { start: 151.75, name: "the ornament on the dog's ear", pos: [16.3, 0.75, 22.85], at: [16.95, 0.5, 23.72], fov: 40 },
    { start: 153.5, name: "the cat on the treetop", pos: [15.5, 1.4, 20.3], at: [17.5, 1.25, 24.0], fov: 56, camTo: { at: [18.0, 1.75, 24.05], fov: 38 }, camFor: 2.5 },
    // The mischief done, a fade back to the kitchen: the last heave, CLANG,
    // the eye wiped, the turkey on the counter, and off he goes.
    { start: 156.0, name: "back in the kitchen", fadeIn: 0.7, pos: [10.6, 1.4, 21.9], at: [8.4, 0.8, 24.4], fov: 64 },
    // Following him, low, from behind: out of the kitchen, up the hall,
    // simmering (indoors.js sets the camera, `follow`).
    // He sets off from the counter: low, from behind, a step back, so he
    // walks away from us, out of the kitchen and round into the hall.
    { start: 163.75, name: "he sets off, simmering, from behind", pos: [8.1, 0.8, 24.4], at: [10.8, 0.85, 23.4], fov: 70 },
    // His clanking steps: the cat's ears go up; the dash back, full frame:
    // low, panning with him across the floor in front of the dog and up
    // onto the armchair.
    { start: 168.0, name: "the dash back", pos: [16.2, 0.55, 20.9], at: [17.1, 0.3, 22.9], fov: 52, camTo: { at: [14.5, 0.45, 24.1] }, camFor: 1.25 },
    { start: 169.4, name: "the fake nap", pos: [15.0, 1.4, 19.6], at: [16.0, 0.8, 23.8], fov: 66, camTo: { pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 }, camFor: 2.2 },
    // Behind him again as he comes into the living room; the cat's slit
    // eye on him; the two-shot the cut ends on: the dog in the wreckage in
    // front, the smug cat on the armchair behind.
    { start: 173.3, name: "following him into the living room", follow: true, pos: [12.6, 0.45, 19.5], at: [13.9, 0.75, 18.0], fov: 80 },
    { start: 175.5, name: "the cat's slit eye, watching him", pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 },
    { start: 177.0, name: "the dog in the wreckage, the cat behind", pos: [19.0, 0.65, 20.6], at: [16.08, 0.29, 23.33], fov: 24 },
  ],
  // Indoors (indoors.js): the second each move starts, from the door
  // swinging shut behind him to the fake nap.
  indoors: {
    doorShut: 62.1, start: 62.6, scratch: [64.3, 65.7], dragEnd: 66.4, snip: 67.0, spring: 67.2, thumb: 67.7,
    stand: 68.4, raise: 69.4, upright: 71.4, letGo: 72.1, bump: 73.6, wag: 74.8, lean1: 76.0, sees: 77.2, push: 78.5, letGo2: 79.1, lean2: 79.4, glare: 80.1,
    books: 80.5, shelf: 82.1, back: 82.7, wedge: 84.1, admire: 84.7, lean3: 85.5, facepalm: 86.3, book2: 86.9, holds: 87.5, tiptoe: 87.9,
    decorate: 88.9, hang: [89.9, 91.1, 92.3, 93.5, 94.7], magnetic: 95.9, pull: 96.45, snaps: [97.95, 98.5, 99.0], peel: 99.35, getsIt: 100.25, dial: 100.9,
    arms: 103.3, armHang: [103.5, 104.2, 104.9, 105.6, 106.3, 107.0], admire2: 107.7, turnAway: 108.5, onBack: 108.9,
    call: 110.3, setBox: 112.7, goes: 113.3, atOven: 120.3, split: 121.3, ovenOpen: 123.3, steam: 123.7, sniff: 124.0, leapUp: 128.3, pounce: 129.7, climb: 130.9,
    knocks: [134.5, 136.5, 141.9, 143.5, 146.9, 148.5, 149.9, 151.7],
    heave: 133.3, clang: 158.0, wipe: 160.1, toCounter: 161.8, proud: 163.0, leaves: 163.7, catDown: 167.5, fakeNap: 170.7, backIn: 175.6,
  },
  // The cut being shown: the timeline ends at `end` (inside the last
  // drawn beat), holds the last frame
  // `hold` seconds, then shows a "to be continued" card for `card`
  // seconds. Remove it to play the whole story.
  cut: { end: 178.4, hold: 1.5, card: 2.5 },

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
    { at: 14.0, for: 0.4, rate: 0.5 },
    { at: 15.3, for: 1.5, rate: 0.4, cam: { push: 0.08 } },
    { at: 17.4, for: 0.95, rate: 0.3 },
    { at: 17.69, for: 0.5 },
    { at: 17.9, for: 1.8, rate: 0.25, cam: { push: 0.12, fov: -4 } },
    { at: 19.9, for: 0.95, rate: 0.4 },
    { at: 23.8, for: 1.1, cam: { push: 0.06 } },
    { at: 24.8, for: 1.2, cam: { push: 0.06 } },
    { at: 29.0, for: 1.4, rate: 0.5 },
    { at: 30.05, for: 0.6, rate: 0.5 },
    { at: 32.2, for: 1.3, cam: { push: 0.1 } },
    { at: 33.8, for: 0.8, rate: 0.4 },
    { at: 36.4, for: 1.6, rate: 0.3, cam: { push: 0.08 } },
    { at: 36.88, for: 0.45 },
    { at: 37.2, for: 1.2, rate: 0.4 },
    { at: 38.8, for: 0.4, cam: { push: 0.12, look: [0, 0.05, 0] } },
    { at: 44.2, for: 0.6 },
    { at: 45.0, for: 0.5, cam: { push: 0.05 } },
    { at: 45.0, for: 1.5, rate: 0.5 },
    { at: 63.0, for: 1.0, rate: 0.5 },
    { at: 66.72, for: 0.6, rate: 0.4 },
    { at: 67.05, for: 1.05 },
    { at: 67.36, for: 2.4, rate: 0.2, cam: { push: 0.15, fov: -6 } },
    { at: 67.88, for: 2.0, rate: 0.25 },
    // The knock that frames the dog, slowed so a first-time viewer sees it;
    // the dog's hung head, held.
    { at: 73.6, for: 1.0, rate: 0.4 },
    { at: 75.45, for: 0.6, rate: 0.25 },
    { at: 83.6, for: 0.8, rate: 0.4 },
    { at: 96.5, for: 1.0, rate: 0.5 },
    { at: 100.22, for: 1.2, cam: { push: 0.06 } },
    { at: 100.6, for: 0.9 },
    { at: 102.45, for: 0.6, cam: { push: 0.06 } },
    { at: 104.95, skip: 2.0 },
    { at: 109.2, for: 1.0, cam: { push: 0.08 } },
    // The treetop: the payoff, held.
    { at: 155.4, for: 1.0, cam: { push: 0.05 } },
    { at: 168.1, for: 1.6, rate: 0.6 },
    { at: 175.9, for: 0.7, cam: { push: 0.05 } },
    { at: 177.3, for: 1.0, cam: { push: 0.08 } },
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
