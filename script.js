// The card's running order, as data. Each beat has a start and an end in
// seconds, the scene it belongs to, what we see, and whether the rough cut
// draws it yet. Nothing here draws: the scene modules and the player read it.
"use strict";

const CARD = {
  beats: [
    { start: 0, end: 2.4, scene: 1, drawn: true, title: "Home with the tree",
      see: "Pickup at the curb, the tree in its bed wrapped tight in netting. He walks to the tailgate." },
    { start: 2.4, end: 7.4, scene: 1, drawn: true, title: "Easy carry",
      see: "The narrow bundle slides out of the bed and up onto his shoulder. He whistles across the lawn." },
    { start: 7.4, end: 10.3, scene: 1, drawn: true, title: "The unwrapping",
      see: "On the lawn he snips the netting. The tree springs open to full width and bowls him into the snow." },
    { start: 10.3, end: 17.2, scene: 1, drawn: true, title: "The doorway",
      see: "Now it won't go in: the wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 17.2, end: 20, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the tree, at the netting. '!' Hand to face. He fetches the netting." },
    { start: 20, end: 23, scene: 1, drawn: true, title: "Re-bagging",
      see: "He wrestles the netting back on from the trunk up, squeezing; one tier bursts back out and swats him." },
    { start: 23, end: 27, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 27, end: 34.6, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 34.6, end: 41, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 41, end: 47.2, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 47.2, end: 53.2, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 53.2, end: 63.5, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 63.5, end: 68.5, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 68.5, end: 84, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 84, end: 90, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 90, end: 97, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 97, end: 102, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 102, end: 107, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 107, end: 112, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 112, end: 119, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    walk: 0.4, turn: 2.0, reach: 2.4, pullOut: 3.0, hoist: 4.6, turnRight: 5.2, carry: 5.6,
    setDown: 7.4, snip: 8.0, spring: 8.6, sit: 9.1, getUp: 9.8, toTrunk: 10.3, push: 11.0,
    shove: 13.0, recoil: 14.0, fume: 14.5, backUp: 15.2, charge: 15.5, strain: 16.1, bounce: 16.6,
    realize: 17.2, fetch: 18.8, rebag: 20.0, slide: 23.0, snipInside: 25.0, springInside: 25.6, end: 27,
  },
  scene2: {
    start: 27, crouch: 27.9, raise: 28.4, letGo: 30.4, lean1: 31.0, push: 32.2,
    letGo2: 33.2, lean2: 33.6, toShelf: 34.6, book: 35.6, toStand: 36.0,
    wedge: 37.4, admire: 38.4, lean3: 39.0, facepalm: 40.4, end: 41,
  },
  // The cut being shown: the timeline ends at `end` (the first doorway
  // attempt), holds the last frame `hold` seconds, then shows a "to be
  // continued" card for `card` seconds. Remove it to play the whole story.
  cut: { end: 14.0, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 7,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
