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
    { start: 62.6, end: 67.0, scene: 2, drawn: true, title: "Inside",
      see: "In through the arch, dragging the bundle by its trunk to the corner, whistling. Snip: it springs open and he hops clear. The cat's ear twitches; the dog lifts his head. Thumbs up." },
    { start: 67.0, end: 74.0, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into the stand and kneels to tighten it. It leans, toward the dog, who scoots off his rug. He pushes it back; it leans again." },
    { start: 74.0, end: 82.4, scene: 2, drawn: true, title: "The books",
      see: "Books from the shelf, one wedged under the stand's foot: upright! Then it leans the other way. Hand to face. The second book: it holds. He backs away on tiptoe." },
    { start: 82.4, end: 89.4, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 89.4, end: 94.4, scene: 3, drawn: true, title: "Magnetic",
      see: "He leans in close. Close on one ornament: it trembles, leans toward him, and SNAPS onto his chest. A second, quicker; a third, quickest. He peels them off, and gets it." },
    { start: 94.4, end: 101.4, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns away; one leaps onto his back. He doesn't notice." },
    { start: 101.4, end: 104.2, scene: 4, drawn: true, title: "The call",
      see: "From the kitchen: 'Dear! The turkey!' He sets the empty box on the side table by the armchair; the cat's eye opens a slit." },
    { start: 104.2, end: 112.4, scene: 4, drawn: true, title: "Through the house",
      see: "The roof off: out through the arch, up the hall, in at the kitchen door; his wife at the oven. The cat's head lifts." },
    { start: 112.4, end: 151.4, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room: mitts, steam fogging his eye, a turkey that won't budge | the cat climbs the tree and bats the ornaments off; the dog watches, worried. Side by side, a box in a box, a swap." },
    { start: 151.4, end: 158.4, scene: 4, drawn: true, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on his ear." },
    { start: 158.4, end: 166.4, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 166.4, end: 171.4, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 171.4, end: 176.4, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 176.4, end: 182.4, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 182.4, end: 191.4, scene: 6, drawn: false, title: "Family photo",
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
    { start: 18.7, name: "the scissors, closer", pos: [10.3, 1.0, 9.1], at: [9.3, 0.65, 11.1], fov: 54 },
    { start: 20.3, name: "close on the unwrapping, last", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    // The dog bolts back in at the door.
    { start: 23.9, name: "the dog bolts", pos: [10.2, 1.1, 11.0], at: [12.3, 0.45, 15.4], fov: 52 },
    { start: 24.75, name: "back on his feet, close", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 25.7, name: "the door revealed", pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    { start: 28.6, name: "at the door", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 30.0, name: "the shoves, from the side", pos: [9.6, 1.2, 15.0], at: [12.6, 0.8, 15.4], fov: 60 },
    { start: 31.8, name: "fuming, close", pos: [10.6, 1.4, 13.2], at: [12.6, 1.3, 15.0], fov: 58 },
    { start: 32.6, name: "at the door, wide again", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 70 },
    { start: 34.2, name: "flung", pos: [9.8, 1.5, 11.6], at: [13.4, 0.6, 14.0], fov: 60 },
    { start: 35.7, name: "back on his feet", pos: [9.5, 1.9, 7.0], at: [11.2, 0.9, 12.8], fov: 66 },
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
    { start: 65.3, name: "the snip", pos: [19.3, 1.3, 20.6], at: [17.9, 0.5, 23.3], fov: 60 },
    { start: 65.95, name: "the cat's ear", pos: [15.7, 1.0, 22.4], at: [14.25, 0.55, 24.2], fov: 40 },
    { start: 66.45, name: "thumbs up, the dog looks up", pos: [16.0, 1.5, 18.4], at: [17.8, 0.8, 23.2], fov: 64 },
    { start: 67.0, name: "standing it up", pos: [18.5, 1.7, 17.4], at: [17.6, 1.0, 23.4], fov: 66 },
    { start: 74.0, name: "to the bookshelf", pos: [14.2, 1.6, 19.5], at: [19.0, 0.9, 20.5], fov: 72 },
    { start: 76.6, name: "the wedge", pos: [17.9, 0.9, 21.7], at: [18.2, 0.35, 24.0], fov: 62 },
    { start: 78.2, name: "it leans the other way", pos: [16.0, 1.5, 19.4], at: [18.4, 1.0, 23.8], fov: 60 },
    { start: 82.4, name: "decorating", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    { start: 89.9, name: "magnetic, close", pos: [16.6, 1.3, 21.4], at: [18.0, 1.0, 23.4], fov: 50 },
    // The magnetic gag: close on the purple one by his head as it trembles
    // and leans toward him; SNAP onto his head; then from the side for the
    // next two, quicker, and his reactions.
    { start: 90.3, name: "the pull, extreme close", pos: [18.3, 0.74, 22.55], at: [18.2, 0.7, 23.6], fov: 40, camTo: { fov: 33 }, camFor: 1.15 },
    { start: 91.51, name: "clink: from the side", pos: [19.6, 1.1, 22.3], at: [18.05, 0.88, 23.8], fov: 48 },
    { start: 94.4, name: "arm's length", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    { start: 99.9, name: "clink, on his back", pos: [19.3, 1.2, 23.0], at: [16.4, 0.9, 23.2], fov: 44 },
    { start: 100.7, name: "off to the box", pos: [15.0, 1.25, 19.3], at: [18.0, 0.85, 23.6], fov: 66 },
    // The turkey: the call, the walk through the house (a cutaway, the
    // roof off, craning toward the kitchen), then the split screen.
    { start: 101.4, name: "the call", pos: [16.4, 1.9, 18.8], at: [15.6, 0.7, 23.2], fov: 70 },
    { start: 104.2, name: "through the house (cutaway)", cutaway: true, pos: [17.5, 10, 10.5], at: [11.8, 0, 22.0], fov: 60, camTo: { pos: [15.5, 8.5, 13.5] } },
    // The split screen. Panes slide in over the cutaway; at each change of
    // layout the pane that stays is there full size underneath, and the
    // other shrinks into the inset off it (or grows out of it).
    { start: 112.4, name: "split: kitchen | living room", under: { cutaway: true, pos: [15.5, 8.5, 13.5], at: [11.8, 0, 22.0], fov: 60 }, panes: [
      { name: "kitchen", pos: [10.4, 1.4, 22.4], at: [8.5, 0.8, 25.0], fov: 60, rect: [-478, 0, 478, 540], rectTo: [0, 0, 478, 540], rectFor: 0.7 },
      { name: "living room: the armchair", pos: [15.6, 1.2, 21.6], at: [14.6, 0.6, 24.0], fov: 52, rect: [960, 0, 478, 540], rectTo: [482, 0, 478, 540], rectFor: 0.7 },
    ] },
    { start: 117.4, name: "steam | the leap and the climb", panes: [
      { name: "kitchen", pos: [10.4, 1.4, 22.4], at: [8.5, 0.8, 25.0], fov: 60, rect: [0, 0, 478, 540] },
      { name: "living room: the chair to the tree", pos: [15.6, 1.2, 21.6], at: [14.6, 0.6, 24.0], fov: 52, camTo: { pos: [16.1, 1.2, 21.3], at: [17.25, 0.75, 24.1], fov: 40 }, camFor: 1.6, rect: [482, 0, 478, 540] },
    ] },
    { start: 124.4, name: "box in a box: the living room, the kitchen inset", panes: [
      { name: "living room", pos: [16.4, 1.15, 21.3], at: [17.9, 0.8, 24.0], fov: 50, rect: [0, 0, 960, 540] },
      { name: "kitchen inset", pos: [10.4, 1.4, 22.4], at: [8.5, 0.8, 25.0], fov: 60, rect: [0, 0, 478, 540], rectTo: [24, 24, 320, 180], rectFor: 0.6 },
    ] },
    { start: 129.4, name: "the swap: the kitchen, the living room inset", panes: [
      { name: "kitchen", pos: [10.6, 1.4, 21.9], at: [8.4, 0.8, 24.4], fov: 64, rect: [0, 0, 960, 540] },
      { name: "living room inset", pos: [16.4, 1.15, 21.3], at: [17.9, 0.8, 24.0], fov: 50, rect: [0, 0, 960, 540], rectTo: [616, 24, 320, 180], rectFor: 0.6 },
    ] },
    // Back to the living room for two more, the kitchen in the box again.
    { start: 132.0, name: "the swap back: the living room, the kitchen inset", panes: [
      { name: "living room", pos: [16.4, 1.15, 21.3], at: [17.9, 0.8, 24.0], fov: 50, rect: [0, 0, 960, 540] },
      { name: "kitchen inset", pos: [10.6, 1.4, 21.9], at: [8.4, 0.8, 24.4], fov: 64, rect: [0, 0, 960, 540], rectTo: [24, 24, 320, 180], rectFor: 0.6 },
    ] },
    { start: 136.4, name: "side by side, pushing in", panes: [
      { name: "living room", pos: [16.3, 1.15, 21.4], at: [17.85, 0.95, 24.0], fov: 44, camTo: { fov: 38 }, camFor: 6.0, rect: [482, 0, 478, 540] },
      { name: "kitchen", pos: [11.0, 1.5, 21.4], at: [8.8, 0.9, 24.7], fov: 62, camTo: { pos: [10.8, 1.45, 21.9], fov: 56 }, camFor: 5.0, rect: [0, 0, 478, 540] },
    ] },
    // The last one drops onto the dog's ear: close on him, then back out
    // to the cat on the treetop.
    { start: 143.0, name: "side by side: the ornament on the dog's ear", panes: [
      { name: "kitchen", pos: [10.9, 1.45, 21.6], at: [8.6, 0.9, 24.2], fov: 72, rect: [0, 0, 478, 540] },
      { name: "living room: the dog's ear, close", pos: [16.4, 0.8, 22.9], at: [17.05, 0.6, 23.76], fov: 34, rect: [482, 0, 478, 540] },
    ] },
    { start: 145.6, name: "side by side: the cat on the treetop", panes: [
      { name: "kitchen", pos: [10.9, 1.45, 21.6], at: [8.6, 0.9, 24.2], fov: 72, rect: [0, 0, 478, 540] },
      { name: "living room", pos: [16.3, 1.15, 21.4], at: [17.85, 0.95, 24.0], fov: 40, rect: [482, 0, 478, 540] },
    ] },
    { start: 148.7, name: "footsteps: the hall | the living room", panes: [
      { name: "the hall", pos: [12.6, 1.6, 16.5], at: [12.6, 1.0, 24.0], fov: 60, rect: [0, 0, 478, 540] },
      { name: "living room", pos: [15.6, 1.3, 20.4], at: [16.0, 0.8, 23.6], fov: 60, rect: [482, 0, 478, 540] },
    ] },
    { start: 151.4, name: "the fake nap", pos: [15.0, 1.4, 19.6], at: [16.0, 0.8, 23.8], fov: 66, camTo: { pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 }, camFor: 2.2 },
    // The two-shot the cut ends on: the dog in the wreckage in front, the
    // smug cat on the armchair behind.
    { start: 154.0, name: "the dog in the wreckage, the cat behind", pos: [19.5, 1.0, 21.2], at: [16.2, 0.4, 23.95], fov: 42 },
    { start: 155.3, name: "the cat's slit eye, once more", pos: [14.75, 0.95, 23.0], at: [14.3, 0.62, 24.2], fov: 40 },
    { start: 156.8, name: "the dog in the wreckage, the cat behind, again", pos: [19.5, 1.0, 21.2], at: [16.2, 0.4, 23.95], fov: 42 },
  ],
  // Indoors (indoors.js): the second each move starts, from the door
  // swinging shut behind him to the fake nap.
  indoors: {
    doorShut: 62.1, start: 62.6, dragEnd: 65.0, snip: 65.6, spring: 65.8, thumb: 66.3,
    stand: 67.0, raise: 68.0, upright: 70.0, letGo: 70.7, lean1: 71.2, push: 72.0, letGo2: 72.6, lean2: 72.9, glare: 73.6,
    books: 74.0, shelf: 75.6, back: 76.2, wedge: 77.6, admire: 78.2, lean3: 79.0, facepalm: 79.8, book2: 80.4, holds: 81.0, tiptoe: 81.4,
    decorate: 82.4, hang: [83.4, 84.6, 85.8, 87.0, 88.2], magnetic: 89.4, pull: 90.3, snaps: [91.45, 92.05, 92.3], peel: 92.7, getsIt: 93.65,
    arms: 94.4, armHang: [94.6, 95.3, 96.0, 96.7, 97.4, 98.1], admire2: 98.8, turnAway: 99.6, onBack: 100.0,
    call: 101.4, setBox: 103.8, goes: 104.4, atOven: 111.4, split: 112.4, ovenOpen: 117.6, steam: 118.0, leapUp: 117.5, pounce: 118.9, climb: 120.1,
    knocks: [125.6, 127.6, 133.0, 134.6, 138.0, 139.6, 141.0, 142.8],
    heave: 124.4, clang: 141.9, wipe: 144.0, toCounter: 145.7, proud: 146.9, leaves: 147.6, catDown: 148.2, fakeNap: 151.4,
  },
  // The cut being shown: the timeline ends at `end` (inside the last
  // drawn beat), holds the last frame
  // `hold` seconds, then shows a "to be continued" card for `card`
  // seconds. Remove it to play the whole story.
  cut: { end: 158.0, hold: 1.5, card: 2.5 },

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
