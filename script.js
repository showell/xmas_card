// The card's running order, as data. Each beat has a start and an end in
// seconds, the scene it belongs to, what we see, and whether the rough cut
// draws it yet. Nothing here draws: the scene modules and the player read it.
"use strict";

const CARD = {
  beats: [
    { start: 0, end: 2.4, scene: 1, drawn: true, title: "Home with the tree",
      see: "From the neighbour's upstairs window: the house, the truck in the driveway, the tree in its bed wrapped tight in netting." },
    { start: 2.4, end: 7.4, scene: 1, drawn: true, title: "Easy carry",
      see: "The narrow bundle slides out of the bed and up onto his shoulder. He whistles across the lawn and sets it down." },
    { start: 7.4, end: 23, scene: 1, drawn: true, title: "The unwrapping",
      see: "Close on him, no door in sight: a knot that won't give, netting snagged on his fingers and his antenna, scissors that bend, a wipe of the brow, pruning shears. SNIP." },
    { start: 23, end: 25.4, scene: 1, drawn: true, title: "Sprung",
      see: "The tree springs open to full width and bowls him into the snow. Stars." },
    { start: 25.4, end: 32.8, scene: 1, drawn: true, title: "The doorway",
      see: "The door revealed. The wide end jams, three shoves, it springs back, steam and a stomp, a charge, a strain; it flings him off." },
    { start: 32.8, end: 35.6, scene: 1, drawn: true, title: "The penny drops",
      see: "He looks at the netting on the lawn, at the tree, at the netting. '!' Hand to face. He fetches the netting." },
    { start: 35.6, end: 38.6, scene: 1, drawn: true, title: "Re-bagging",
      see: "He wrestles the netting back on from the trunk up, squeezing; one tier bursts back out and swats him." },
    { start: 38.6, end: 42.6, scene: 1, drawn: true, title: "In with ease",
      see: "The bundle slides through the door; he ducks the lintel. Inside, snip: it springs open; the cat's ear twitches. Thumbs up." },
    { start: 42.6, end: 50.2, scene: 2, drawn: true, title: "Standing it up",
      see: "He walks the tree up hand over hand into its stand. It leans. He pushes it back. It leans again." },
    { start: 50.2, end: 56.6, scene: 2, drawn: true, title: "The book",
      see: "He fetches a book and wedges it under the stand. Upright! Then it leans the other way. Hand to face." },
    { start: 56.6, end: 62.8, scene: 3, drawn: true, title: "Decorating",
      see: "Crouching to the low branches, tiptoe to the high ones. The dog follows each ornament like a ball; the cat naps." },
    { start: 62.8, end: 68.8, scene: 3, drawn: true, title: "Magnetic",
      see: "He bends close: ornaments leap off the branches and stick to him. He picks one off and hangs it; it jumps back." },
    { start: 68.8, end: 79.1, scene: 3, drawn: true, title: "Arm's length",
      see: "He hangs them leaning away at arm's length, and they stay. Proud, he turns to go; one leaps onto his back." },
    { start: 79.1, end: 84.1, scene: 4, drawn: true, title: "The turkey call",
      see: "The robot wife calls from the kitchen. He sets the ornament box on the armchair's arm and goes." },
    { start: 84.1, end: 99.6, scene: 4, drawn: true, title: "Split screen",
      see: "Kitchen | living room. Oven mitts, steam fogging his eye, a heavy turkey | the cat wakes, stretches, climbs the tree and bats ornaments off; the dog watches, worried." },
    { start: 99.6, end: 105.6, scene: 4, drawn: false, title: "The fake nap",
      see: "Footsteps: the cat dashes back to the armchair, one eye cracked. The dog stands among the wreckage, a hook on its ear." },
    { start: 105.6, end: 112.6, scene: 5, drawn: false, title: "The lecture",
      see: "He comes back, sees the damage, and lectures the dog sternly, finger wagging. Ears droop. (The ornament still on his back.)" },
    { start: 112.6, end: 117.6, scene: 5, drawn: false, title: "She knows",
      see: "The wife walks in. She didn't see it, but she knows. She catches his wagging arm to stop the lecture." },
    { start: 117.6, end: 122.6, scene: 5, drawn: false, title: "The cat bolts",
      see: "She turns to the cat. The cat knows she's on to it: it leaps off the armchair and escapes from the room." },
    { start: 122.6, end: 127.6, scene: 5, drawn: false, title: "First slice",
      see: "She gives the dog the turkey's first slice and pets him lovingly. His tail goes wild." },
    { start: 127.6, end: 134.6, scene: 6, drawn: false, title: "Family photo",
      see: "She hangs the star on his antenna: he's the second tree. The family photo, ornaments and all. Merry Christmas." },
  ],

  // Scene 1's moves: the second each one starts. scene1.js asks these and
  // nothing else knows when things happen.
  scene1: {
    walk: 0.4, turn: 2.0, reach: 2.4, pullOut: 3.0, hoist: 4.6, turnRight: 5.2, carry: 5.6,
    setDown: 7.4, snip: 8.0, spring: 23.0, sit: 23.5, getUp: 23.9, toTrunk: 24.3, push: 25.4,
    shove: 28.6, recoil: 29.6, fume: 30.1, backUp: 30.8, charge: 31.1, strain: 31.7, bounce: 32.2,
    realize: 32.8, fetch: 34.4, rebag: 35.6, slide: 38.6, snipInside: 40.6, springInside: 41.2, end: 42.6,
  },
  // The layout, from above (north up; the house faces south onto the street):
  //
  //        trees, the side yard's hedge
  //    +--------+-----------------------------+
  //    | garage |   house front      [door]   |   z = 13 (the door at x 15 m)
  //    +--------+-----------------------------+
  //    |drive-  |  lawn:  unwrap spot           |
  //    | way    |  (x 7-9 m, z 8.5)   front path|
  //    | [truck]|                       |       |
  //    ==========================================  pavement, z = 0
  //    -----------------  street  ---------------
  //       the neighbour's upstairs window (camera 1, looking north)
  //
  // East is to the right whenever the camera looks north: the window shot,
  // the lawn shot, and the two door shots (on the lawn west of the door,
  // looking north-east at the facade on a slant, the yard's hedge behind).
  // The close-up looks the other way, south toward the street (so the door
  // is behind the camera): it's mirrored, east on the left, the houses
  // across the street behind him.
  //
  // Scene 1's camera: each shot from its start second until the next. A
  // "street" shot is drawn in perspective from a camera at x (metres along
  // the street), z (metres from the house's side of the street, negative
  // across it), h (metres up), with focal length f (pixels) and the horizon
  // at screen y `horizon`. A "side" shot looks at the action side on,
  // centred on world x (pixels), zoomed by `zoom`.
  shots: [
    { start: 0, name: "the neighbour's upstairs window", view: "street", cam: { x: 5.5, z: -14, h: 6.5, f: 960, horizon: -40 }, camTo: { x: 5.0, f: 1180, horizon: -90 } },
    { start: 5.2, name: "across the lawn", view: "street", cam: { x: 6.6, z: 1.5, h: 1.9, f: 620, horizon: 160 } },
    { start: 8.0, name: "close on the unwrapping", view: "side", cam: { x: 850, zoom: 1.75, mirror: true, backdrop: "street" } },
    { start: 24.3, name: "the door revealed", view: "side", cam: { x: 1180, zoom: 0.82, backdrop: "yard" } },
    { start: 28.4, name: "at the door", view: "side", cam: { x: 1470, zoom: 1.3, backdrop: "yard" } },
  ],
  scene2: {
    start: 42.6, crouch: 43.5, raise: 44.0, letGo: 46.0, lean1: 46.6, push: 47.8,
    letGo2: 48.8, lean2: 49.2, toShelf: 50.2, book: 51.2, toStand: 51.6,
    wedge: 53.0, admire: 54.0, lean3: 54.6, facepalm: 56.0, end: 56.6,
  },
  // The cut being shown: the timeline ends at `end` (the first doorway
  // attempt), holds the last frame `hold` seconds, then shows a "to be
  // continued" card for `card` seconds. Remove it to play the whole story.
  cut: { end: 29.6, hold: 1.5, card: 2.5 },
  // Scene 3's keyframes are written from 34 s; it starts this much later.
  scene3Shift: 22.6,

};

CARD.length = CARD.beats[CARD.beats.length - 1].end;

// The beat on screen at second `t`.
CARD.beatAt = (t) => CARD.beats.find((b) => t < b.end) || CARD.beats[CARD.beats.length - 1];
