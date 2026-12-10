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
    { start: 12.5, end: 28.1, scene: 1, drawn: true, title: "The unwrapping",
      see: "Close on him, no door in sight: a knot that won't give, netting snagged on his fingers and his antenna, scissors that bend, a wipe of the brow, pruning shears. SNIP." },
    { start: 28.1, end: 31.8, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 31.8, end: 39.2, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 39.2, end: 42.0, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the tree, at the netting. '!' Hand to face. He fetches the netting." },
    { start: 42.0, end: 45.0, scene: 1, drawn: true, title: "Re-bagging",
      see: "He wrestles the netting back on from the trunk up, squeezing; one tier bursts back out and swats him." },
    { start: 45.0, end: 49.0, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 49.0, end: 56.6, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 56.6, end: 63.0, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 63.0, end: 69.2, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 69.2, end: 75.2, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 75.2, end: 85.5, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 85.5, end: 90.5, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 90.5, end: 106.0, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 106.0, end: 112.0, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 112.0, end: 119.0, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 119.0, end: 124.0, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 124.0, end: 129.0, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 129.0, end: 134.0, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 134.0, end: 141.0, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, snip: 13.1, spring: 28.1, sit: 28.6, getUp: 30.0, toTrunk: 30.7, push: 31.8,
    shove: 35.0, recoil: 36.0, fume: 36.5, backUp: 37.2, charge: 37.5, strain: 38.1, bounce: 38.6,
    realize: 39.2, fetch: 40.8, rebag: 42.0, slide: 45.0, snipInside: 47.0, springInside: 47.6, end: 49.0,
  },
  // Scene 1's cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  shots: [
    { start: 0, name: "the neighbour's upstairs window", pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46 },
    { start: 5.9, name: "at the tailgate", pos: [7.6, 1.6, 8.4], at: [3.1, 0.9, 10.0], fov: 56 },
    { start: 8.7, name: "across the lawn", pos: [8.9, 1.7, 2.2], at: [6.0, 0.8, 9.7], fov: 62 },
    { start: 13.1, name: "close on the unwrapping", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 30.7, name: "the door revealed", pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    { start: 34.8, name: "at the door", pos: [10.0, 1.5, 12.6], at: [12.6, 1.0, 15.6], fov: 58 },
    { start: 38.6, name: "the penny drops", pos: [15.5, 1.9, 8.5], at: [10.8, 0.8, 13.2], fov: 64 },
    // After the cut: still the old side-on drawing, not yet in the world.
    { start: 40.8, name: "after the cut (side-on, not ported)", view: "side", cam: { x: 1770, zoom: 1.3, backdrop: "yard" } },
  ],
  scene2: {
    start: 49.0, crouch: 49.9, raise: 50.4, letGo: 52.4, lean1: 53.0, push: 54.2,
    letGo2: 55.2, lean2: 55.6, toShelf: 56.6, book: 57.6, toStand: 58.0,
    wedge: 59.4, admire: 60.4, lean3: 61.0, facepalm: 62.4, end: 63.0,
  },
  // The cut being shown: the timeline ends at `end` (the first doorway
  // attempt), holds the last frame `hold` seconds, then shows a "to be
  // continued" card for `card` seconds. Remove it to play the whole story.
  cut: { end: 40.7, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 29.0,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
