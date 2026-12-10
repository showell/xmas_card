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
    { start: 46.5, end: 55.1, scene: 1, drawn: true, title: "Re-bagging",
      see: "He hugs the branches in and the netting crawls two-thirds up; a thumbs-up; SPROING: the tree bursts open and the netting flies onto HIM. Bagged, two stiff hops, over like a log. Then he wriggles out and gets it on." },
    { start: 55.1, end: 59.1, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 59.1, end: 66.7, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 66.7, end: 73.1, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 73.1, end: 79.3, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 79.3, end: 85.3, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 85.3, end: 95.6, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 95.6, end: 100.6, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 100.6, end: 116.1, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 116.1, end: 122.1, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 122.1, end: 129.1, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 129.1, end: 134.1, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 134.1, end: 139.1, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 139.1, end: 144.1, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 144.1, end: 151.1, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, snip: 13.1, spring: 23.1, sit: 23.6, getUp: 25.0, toTrunk: 25.7, push: 26.8,
    shove: 30.0, recoil: 31.6, fume: 32.1, backUp: 32.8, charge: 33.1, strain: 33.7, bounce: 34.2,
    realize: 36.4, fetch: 45.0, rebag: 46.5, slide: 55.1, snipInside: 57.1, springInside: 57.7, end: 59.1,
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
    // After the cut: still the old side-on drawing, not yet in the world.
    { start: 53.5, name: "after the cut (side-on, not ported)", view: "side", cam: { x: 1770, zoom: 1.3, backdrop: "yard" } },
  ],
  scene2: {
    start: 59.1, crouch: 60.0, raise: 60.5, letGo: 62.5, lean1: 63.1, push: 64.3,
    letGo2: 65.3, lean2: 65.7, toShelf: 66.7, book: 67.7, toStand: 68.1,
    wedge: 69.5, admire: 70.5, lean3: 71.1, facepalm: 72.5, end: 73.1,
  },
  // The cut being shown: the timeline ends at `end` (him bagged in the
  // netting, lying like a log, after the re-bag), holds the last frame
  // `hold` seconds, then shows a "to be continued" card for `card`
  // seconds. Remove it to play the whole story.
  cut: { end: 53.4, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 39.1,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
