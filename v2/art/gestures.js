// The gestures: what each character's event does to its pose (poses.js
// draws them), keyed by event id. A path law walks its actor without an
// entry here; an entry gives the gesture (`g`, a function in Poses.PERSON
// for him and her; for the pets, options laid over the attitude's pose),
// what it looks at or reaches for, and its lettering.
//
// A `stub` is a gesture the art doesn't animate yet: the actor is drawn in
// the closest still pose and a caption says what happens. STUBS.md lists
// them by event (node v2/tools/stubs.mjs prints the list), so later lanes
// can burn it down.
//
// No gesture letters anything: every word on screen is on the lettering
// list (v2/story/lettering.js), and the check `lettering` refuses a gesture
// with `letters` or a `bang`.
"use strict";

const Gestures = (() => {
  const T = {
    // ---- scene 1 ----
    "1.2": {},
    "1.3": { g: "reach", at: "door" },
    "1.4": {},
    "1.6": { g: "wave" },
    "1.6a": { g: "shiver" },
    "1.7": { g: "reach", at: "door" },
    "1.8": { g: "slide" },
    "1.9": { g: "carry" },
    "1.10": { wag: 0.8, perk: 0.5 },
    "1.11": { g: "carry", look: "dog", lookWhileWalking: true },
    "1.12": { g: "setdown", look: "dog" },
    "1.13": { smile: "mild", g: "pat", on: "dog head", look: "dog" },
    "1.14": { wag: 1, perk: 0.8, tilt: -0.2 },
    "1.15": {},
    "1.16": { g: "tug", at: "tree tip", look: "tree tip" },
    "1.17": { tilt: 0.45, perk: 0.4 },
    "1.18": { g: "hatch", look: "tree tip" },
    "1.19": { perk: 1 },
    "1.20": { g: "tug", at: "tree tip", tool: "scissors", look: "tree tip" },
    "1.21": { g: "fume" },
    "1.22": { worried: 1, tilt: -0.3 },
    "1.23": { g: "tug", at: "tree tip", tool: "bent", look: "tree tip", steam: true },
    "1.24": { g: "toss" },
    "1.25": { smile: "mild", g: "think" },
    "1.26": {},
    "1.27": {},
    "1.28": { g: "tug", at: "tree tip", tool: "shears", look: "tree tip" },
    "1.29": {},
    "1.30": { g: "fall", stars: true },
    "1.31": { hop: 14, rise: 1, perk: 1, worried: 1 },
    "1.32": { worried: 0.6 },
    "1.33": { g: "situp", dazed: true },
    "1.34": { g: "look", look: "tree", up: true },
    "1.35": { g: "getup", look: "house" },
    "1.36": {},
    "1.37": { g: "shove", at: "door", look: "door" },
    "1.38": {},
    "1.39": {},
    // ---- scene 2 ----
    "2.1": { g: "push", end: "tip" },
    "2.2": {},
    "2.3": { g: "push", end: "tip", strain: true },
    "2.4": { g: "tug", at: "tree tip", push: true, look: "door" },
    "2.5": {},
    "2.6": { g: "fume" },
    "2.7": { g: "push", end: "tip", strain: true },
    "2.8": { g: "fall", stars: true },
    "2.9": { worried: 1, hop: 10, perk: 1 },
    "2.10": { g: "situp", dazed: true },
    "2.11": { g: "look", look: "heap" },
    "2.12": { g: "look", look: "tree" },
    "2.13": { g: "idea" },
    "2.14": { smile: "mild", g: "bulb" },
    "2.15": { g: "palm" },
    "2.16": {},
    "2.16a": { g: "dial" },
    "2.16b": {},
    "2.16c": { g: "stow" },
    "2.17": { g: "pull" },
    "2.18": { g: "bag", look: "tree" },
    "2.19": { smile: "mild", g: "thumb" },
    "2.20": {},
    "2.21": {},
    "2.21s": { hop: 14, rise: 1, perk: 1, worried: 1 },
    "2.22": { worried: 1 },
    "2.23": { g: "hop" },
    "2.24": { g: "fall", log: true },
    "2.25": { g: "blink" },
    "2.26": { g: "wriggle" },
    "2.27": { g: "look", look: "tree" },
    "2.28": { g: "bag", look: "tree", strain: true },
    "2.29": { g: "tie" },
    "2.30": { g: "carry" },
    "2.31": { g: "heel" },
    // ---- scene 3 ----
    "3.1": { g: "push", end: "tip" },
    "3.2": { up: 1, worried: 0.6 },
    "3.3": { smile: "mild", g: "pat", on: "dog head", look: "dog", scratch: true },
    "3.4a": { eye: 1 },
    "3.4": { thump: 0.8 },
    "3.4b": { g: "push", end: "tip" },
    "3.5": { g: "tug", at: "tree tip", tool: "shears", look: "tree tip" },
    "3.6": {},
    "3.7": { smile: "mild", g: "thumb" },
    "3.8": { hop: 8, worried: 1, up: 1, pose: "lying" },
    "3.9": { twitch: true },
    "3.9a": {}, "3.9b": {}, "3.9c": {},
    "3.10": { g: "raise" },
    "3.11": {},
    "3.12": { look: "tree", lookWhileWalking: false },
    "3.13": { g: "stagger" },
    "3.14": {},
    "3.15": { g: "finger", rights: true, look: "dog" },
    "3.16": { tilt: 0.4 },
    "3.17": { worried: 1 },
    "3.18": {},
    "3.18s": { hop: 10, worried: 1, up: 1 },
    "3.18a": { worried: 1 },
    "3.19": { g: "look", look: "tree" },
    "3.20": { g: "shoveTree" },
    "3.21": {},
    "3.21b": { g: "fume", look: "tree" },
    "3.22": { g: "books" },
    "3.23": { look: 0.6 },
    "3.24": { g: "wedge", lift: true, look: "stand" },
    "3.25": {},
    "3.26": { g: "palm", look: "tree" },
    "3.27": { g: "wedge", lift: true, look: "stand" },
    "3.28": { look: "tree", lookWhileWalking: false, tiptoe: true },
    "3.29": {},
    "3.30": { g: "hang", high: true, look: "tree" },
    "3.31": {},
    // ---- scene 4 ----
    "4.1": { g: "hang", close: true, look: "tree" },
    "4.2": {}, "4.3": {},
    "4.4": { g: "hang", close: true, look: "tree" },
    "4.4a": {},
    "4.5": { g: "hang", close: true, look: "tree" },
    "4.5a": {},
    "4.6": { g: "crossEyed" },
    "4.7": { smile: "mild", g: "plate" },
    "4.8": { g: "cup" },
    "4.9": { g: "dial", off: true, cup: true },
    "4.10": { perk: 1 },
    "4.11": { g: "hang", close: true, look: "tree" },
    "4.12": { smile: "mild", g: "thumb", look: "tree" },
    // ---- scene 5 ----
    "5.1": { g: "hang", look: "tree" },
    "5.2": { g: "reach", at: "fridge" },
    "5.2a": {},
    "5.2b": { g: "dish", look: "fridge" },
    "5.2c": { g: "reach", at: "fridge" },
    "5.2d": {},
    "5.3": { g: "dish" },
    "5.4": { g: "sigh", look: "box" },
    "5.5": { g: "hang", look: "tree", crouchLast: true },
    "5.6": {},
    "5.7": { g: "pullMitts" },
    "5.7o": { g: "reach", at: "oven", low: true },
    "5.7a": {},
    "5.7t": { g: "strain", mitts: true, wife: true },
    "5.7s": { g: "reach", at: "oven", low: true },
    "5.7b": {},
    "5.8": { g: "call" },
    "5.9": { g: "look", up: true },
    "5.10": { g: "backOut", look: "tree", lookWhileWalking: false },
    "5.11": { g: "boxCarry" },
    "5.12": { nod: -0.3, eye: 1 },
    "5.13": {},
    // ---- scene 6 ----
    "6.1": { g: "reach", at: "oven", low: true },
    "6.1a": {},
    "6.1b": {},
    "6.4a": { g: "holdMitts", look: "robot" },
    "6.2": { stretch: true },
    "6.3": { g: "grab", look: "oven" },
    "6.4": { g: "strain", look: "oven" },
    "6.5": { up: 1, perk: 0.8 },
    "6.6": {}, "6.6a": { gallop: true }, "6.6b": {}, "6.6c": {},
    "6.7": { swipe: true },
    "6.8": {},
    "6.9": { g: "mittsOn" },
    "6.10": { g: "strain", mitts: true, look: "oven" },
    "6.11": { swipe: true },
    "6.11a": { worried: 1, hop: 8 },
    "6.12": { swipe: true },
    "6.12a": { pose: "sit", worried: 0.8 },
    "6.13": { g: "lift", look: "oven" },
    "6.13a": { worried: 1, backward: true },
    "6.13b": { creep: true },
    "6.14": { g: "carryTurkey", tiptoe: true },
    "6.15": { g: "reach", at: "oven", low: true },
    "6.15a": {},
    "6.15b": {},
    "6.16": { swipe: true },
    "6.17": { worried: 1 },
    "6.18": { smug: true },
    "6.19": {},
    "6.20": { smile: "mild", g: "setTurkey", look: "counter" },
    "6.21": { g: "carve", look: "counter" },
    // ---- scene 7 ----
    "7.1": { march: true },
    "7.2": { twitch: true },
    "7.3": {}, "7.3a": { gallop: true },
    "7.3b": {},
    "7.3c": {},
    "7.4": { innocent: true },
    "7.5": {},
    "7.5a": { g: "stop", look: "tree" },
    "7.6": { smile: "mild", g: "pat", on: "cat head", look: "cat", standing: true },
    "7.7": { eye: 0.5, look: 0.8 },
    "7.7b": { g: "look", look: "dog" },
    "7.8a": { g: "pickUp" },
    // Turned toward the dog's side of D's frame (east of him), so the finger
    // wags at the dog on screen; facing the dog himself (north-east) turns his
    // back to D.
    "7.8": { g: "lecture", look: "east of the dog" },
    "7.9": { worried: 1 },
    // ---- scene 8 ----
    "8.1": { g: "idle" },
    "8.2": { g: "lookUp" },
    "8.3": { g: "armTouch", look: "robot" },
    "8.4": { g: "lowered", look: "wife" },
    "8.5": { g: "lookUp", look: "hooks" },
    "8.5p": { g: "look", look: "cat" },
    "8.5a": { nod: 0.6, eye: 1 },
    "8.5b": { look: "cat" },
    "8.5s": { crouch: true },
    "8.6": {}, "8.6a": { gallop: true },
    "8.7": { g: "look", look: "cat" },
    "8.8": { g: "unhook", look: "dog" },
    "8.9": { g: "give", look: "dog" },
    "8.9a": { pose: "sit", wag: 1, chew: true },
    "8.10": { g: "nod", look: "dog" },
    // Turned to the dog's thumping tail, east of him: square to D's lens, so
    // the close-up sees his face whole.
    "8.11": { g: "smile", look: "east of the dog" },
    "8.17": { g: "look", look: "south-east of the dog" },
    "8.12": { g: "pat", on: "dog head", look: "dog" },
    "8.13": { up: 1 },
    "8.14": { g: "pluck", look: "robot" },
    "8.15": { g: "hang", noBox: true, look: "tree", high: true },
    "8.16": { look: "tree", lookWhileWalking: false },
  };

  // Gestures that are only part done: the closest still pose, captioned.
  // `part`: only while that part of a seq is under way.
  // None left: each is posed now (STUBS.md says how), so the card is
  // wordless apart from its sound lettering and her one line.
  const STUBS = {};
  for (const [id, s] of Object.entries(STUBS)) T[id] = { ...(T[id] || {}), stub: s.text, stubPart: s.part };

  // An event's gesture entry (or null), a `does` tag standing in for a
  // missing one.
  const DOES = { palms: "palm", "palms face": "palm", fumes: "fume", blinks: "blink", falls: "fall", "sits up": "situp", shivers: "shiver", staggers: "stagger", sighs: "sigh", smiles: "smile" };
  function of(e) {
    if (T[e.id]) return T[e.id];
    if (e.does && DOES[e.does]) return { g: DOES[e.does] };
    return null;
  }

  // The first smile: the start of the event whose gesture is "smile".
  function smileFrom(solved) {
    const e = solved.events.find((x) => T[x.id] && T[x.id].g === "smile");
    return e ? e.start : Infinity;
  }
  // When he first thumbs the slider (the panel on his forearm shows from then).
  function firstSwitch(solved) {
    const e = solved.events.find((x) => T[x.id] && T[x.id].g === "dial");
    return e ? e.start : Infinity;
  }

  return { TABLE: T, STUBS, of, smileFrom, firstSwitch };
})();
