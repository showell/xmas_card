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
    { start: 12.5, end: 24.1, scene: 1, drawn: true, title: "The unwrapping",
      see: "Close on him, no door in sight: a knot that won't give, netting snagged on his fingers and his antenna, scissors that bend, a wipe of the brow, pruning shears. SNIP." },
    { start: 24.1, end: 27.8, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 27.8, end: 37.4, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 37.4, end: 43.2, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the tree, at the netting. '!' Hand to face. He fetches the netting." },
    { start: 43.2, end: 46.2, scene: 1, drawn: true, title: "Re-bagging",
      see: "He wrestles the netting back on from the trunk up, squeezing; one tier bursts back out and swats him." },
    { start: 46.2, end: 50.2, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 50.2, end: 57.8, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 57.8, end: 64.2, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 64.2, end: 70.4, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 70.4, end: 76.4, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 76.4, end: 86.7, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 86.7, end: 91.7, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 91.7, end: 107.2, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 107.2, end: 113.2, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 113.2, end: 120.2, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 120.2, end: 125.2, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 125.2, end: 130.2, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 130.2, end: 135.2, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 135.2, end: 142.2, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    parked: 3.2, walk: 3.9, turn: 5.5, reach: 5.9, pullOut: 6.5, hoist: 8.1, turnRight: 8.7, carry: 9.1,
    setDown: 12.5, snip: 13.1, spring: 24.1, sit: 24.6, getUp: 26.0, toTrunk: 26.7, push: 27.8,
    shove: 31.0, recoil: 32.6, fume: 33.1, backUp: 33.8, charge: 34.1, strain: 34.7, bounce: 35.2,
    realize: 37.4, fetch: 42.0, rebag: 43.2, slide: 46.2, snipInside: 48.2, springInside: 48.8, end: 50.2,
  },
  // Scene 1's cameras: each shot from its start second until the next: a
  // position and a point it looks at, in world.js's metres (x east, y up, z
  // north), and a field of view in degrees. The layout is the map at the
  // top of world.js (press M or add ?map to see it with the cameras).
  shots: [
    { start: 0, name: "the neighbour's upstairs window", pos: [6.0, 5.6, -15.8], at: [7.5, 1.2, 12.0], fov: 46 },
    { start: 5.0, name: "at the tailgate", pos: [7.6, 1.6, 8.4], at: [3.1, 0.9, 10.0], fov: 56 },
    // The carry, with the door in view behind: we'll want it later.
    { start: 8.7, name: "across the lawn", pos: [8.9, 1.7, 2.2], at: [7.0, 0.8, 10.5], fov: 70 },
    { start: 13.1, name: "close on the unwrapping", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 15.1, name: "the snag, closer", pos: [10.3, 1.1, 9.0], at: [9.2, 0.75, 11.1], fov: 58 },
    { start: 17.0, name: "close on the unwrapping, again", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 19.2, name: "the scissors, closer", pos: [10.3, 1.0, 9.1], at: [9.3, 0.65, 11.1], fov: 54 },
    { start: 21.0, name: "close on the unwrapping, last", pos: [9.9, 1.3, 7.6], at: [8.5, 0.5, 10.8], fov: 60 },
    { start: 26.7, name: "the door revealed", pos: [9.6, 2.2, 3.0], at: [11.2, 1.0, 12.5], fov: 58 },
    { start: 29.6, name: "at the door", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 31.0, name: "the shoves, from the side", pos: [9.6, 1.2, 15.0], at: [12.6, 0.9, 15.4], fov: 50 },
    { start: 33.1, name: "fuming, close", pos: [10.8, 1.3, 13.4], at: [12.6, 1.0, 15.0], fov: 46 },
    { start: 33.8, name: "at the door, wide again", pos: [9.0, 1.6, 11.0], at: [12.4, 0.8, 14.6], fov: 66 },
    { start: 36.8, name: "back on his feet", pos: [9.5, 1.9, 7.0], at: [10.6, 0.9, 12.8], fov: 66 },
    { start: 37.4, name: "the netting, close", pos: [8.9, 0.9, 9.0], at: [8.5, 0.1, 10.8], fov: 50 },
    { start: 38.0, name: "him and the stuck tree", pos: [10.6, 1.4, 11.6], at: [12.4, 1.0, 14.2], fov: 54 },
    { start: 38.6, name: "the netting, again", pos: [8.9, 0.9, 9.0], at: [8.5, 0.1, 10.8], fov: 50 },
    { start: 39.0, name: "the idea", pos: [10.4, 1.5, 11.6], at: [12.4, 1.3, 14.2], fov: 60 },
    { start: 40.1, name: "hand to face, pushing in", pos: [10.4, 1.5, 11.6], at: [12.5, 1.3, 14.0], fov: 60, camTo: { fov: 38 } },
    // After the cut: still the old side-on drawing, not yet in the world.
    { start: 42.1, name: "after the cut (side-on, not ported)", view: "side", cam: { x: 1770, zoom: 1.3, backdrop: "yard" } },
  ],
  scene2: {
    start: 50.2, crouch: 51.1, raise: 51.6, letGo: 53.6, lean1: 54.2, push: 55.4,
    letGo2: 56.4, lean2: 56.8, toShelf: 57.8, book: 58.8, toStand: 59.2,
    wedge: 60.6, admire: 61.6, lean3: 62.2, facepalm: 63.6, end: 64.2,
  },
  // The cut being shown: the timeline ends at `end` (the first doorway
  // attempt), holds the last frame `hold` seconds, then shows a "to be
  // continued" card for `card` seconds. Remove it to play the whole story.
  cut: { end: 41.9, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 30.2,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
