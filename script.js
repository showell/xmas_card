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
    { start: 28.1, end: 30.5, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 30.5, end: 37.9, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 37.9, end: 40.7, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the tree, at the netting. '!' Hand to face. He fetches the netting." },
    { start: 40.7, end: 43.7, scene: 1, drawn: true, title: "Re-bagging",
      see: "He wrestles the netting back on from the trunk up, squeezing; one tier bursts back out and swats him." },
    { start: 43.7, end: 47.7, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 47.7, end: 55.3, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 55.3, end: 61.7, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 61.7, end: 67.9, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 67.9, end: 73.9, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 73.9, end: 84.2, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 84.2, end: 89.2, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 89.2, end: 104.7, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 104.7, end: 110.7, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 110.7, end: 117.7, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 117.7, end: 122.7, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 122.7, end: 127.7, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 127.7, end: 132.7, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 132.7, end: 139.7, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, snip: 13.1, spring: 28.1, sit: 28.6, getUp: 29.0, toTrunk: 29.4, push: 30.5,
    shove: 33.7, recoil: 34.7, fume: 35.2, backUp: 35.9, charge: 36.2, strain: 36.8, bounce: 37.3,
    realize: 37.9, fetch: 39.5, rebag: 40.7, slide: 43.7, snipInside: 45.7, springInside: 46.3, end: 47.7,
  },
  // Scene 1's cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  shots: [
    { start: 0, name: "the neighbour's upstairs window", pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46 },
    { start: 8.7, name: "across the lawn", pos: [9.0, 1.7, 4.0], at: [5.2, 0.8, 9.9], fov: 60 },
    { start: 13.1, name: "close on the unwrapping", pos: [9.8, 1.3, 8.9], at: [8.0, 0.5, 11.7], fov: 60 },
    { start: 29.4, name: "the door revealed", pos: [15.7, 1.8, 7.2], at: [11.0, 1.0, 13.6], fov: 70 },
    { start: 33.5, name: "at the door", pos: [16.4, 1.5, 11.5], at: [14.2, 0.9, 15.4], fov: 56 },
    // After the cut: still the old side-on drawing, not yet in the world.
    { start: 37.3, name: "after the cut (side-on, not ported)", view: "side", cam: { x: 1770, zoom: 1.3, backdrop: "yard" } },
  ],
  scene2: {
    start: 47.7, crouch: 48.6, raise: 49.1, letGo: 51.1, lean1: 51.7, push: 52.9,
    letGo2: 53.9, lean2: 54.3, toShelf: 55.3, book: 56.3, toStand: 56.7,
    wedge: 58.1, admire: 59.1, lean3: 59.7, facepalm: 61.1, end: 61.7,
  },
  // The cut being shown: the timeline ends at `end` (the first doorway
  // attempt), holds the last frame `hold` seconds, then shows a "to be
  // continued" card for `card` seconds. Remove it to play the whole story.
  cut: { end: 34.7, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 27.7,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
