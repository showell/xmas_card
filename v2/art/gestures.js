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
// `letters` are comic sound effects the events don't carry as `sounds`
// (the woofs, the snips, the SPROINGs): { at: "start" | "end" | "#mark" |
// a share of the event 0..1, text, kind }. The events' own `sounds` are
// lettered as they are.
"use strict";

const Gestures = (() => {
  const T = {
    // ---- scene 1 ----
    "1.2": { letters: [{ at: 0, text: "woof! woof!", kind: "voice" }] },
    "1.3": { g: "reach", at: "door" },
    "1.4": {},
    "1.6": { g: "wave" },
    "1.6a": { g: "shiver" },
    "1.7": { g: "reach", at: "door" },
    "1.8": { g: "slide", letters: [{ at: 0.8, text: "HUP!", kind: "grunt" }] },
    "1.9": { g: "carry", letters: [{ at: 0.1, text: "hff", kind: "grunt" }, { at: 0.55, text: "hff", kind: "grunt" }] },
    "1.10": { wag: 0.8, perk: 0.5 },
    "1.11": { g: "carry", look: "dog", lookWhileWalking: true, letters: [{ at: 0.2, text: "!", kind: "noise" }] },
    "1.12": { g: "setdown", look: "dog", letters: [{ at: 0.85, text: "THUD", kind: "noise" }] },
    "1.13": { g: "pat", on: "dog head", look: "dog", letters: [{ at: 0.15, text: "pat pat", kind: "grunt" }] },
    "1.14": { wag: 1, perk: 0.8, tilt: -0.2 },
    "1.15": {},
    "1.16": { g: "tug", at: "tree tip", look: "tree tip", letters: [{ at: "#pull1", text: "hnn!", kind: "grunt" }, { at: "#pull3", text: "HNN!", kind: "grunt" }] },
    "1.17": { tilt: 0.45, perk: 0.4 },
    "1.18": { g: "hatch", look: "tree tip", letters: [{ at: 0.3, text: "click", kind: "grunt" }] },
    "1.19": { perk: 1 },
    "1.20": { g: "tug", at: "tree tip", tool: "scissors", look: "tree tip", letters: [{ at: "#pull1", text: "snip", kind: "grunt" }, { at: "#pull2", text: "snip", kind: "grunt" }] },
    "1.21": { g: "fume", letters: [{ at: 0.1, text: "PFFT!", kind: "noise" }] },
    "1.22": { worried: 1, tilt: -0.3 },
    "1.23": { g: "tug", at: "tree tip", tool: "bent", look: "tree tip", steam: true, letters: [{ at: "#pull1", text: "SNIP!", kind: "noise" }, { at: "#pull2", text: "SNIP!", kind: "noise" }, { at: "#pull3", text: "...boing", kind: "grunt" }] },
    "1.24": { g: "toss", letters: [{ at: 0.7, text: "fwip", kind: "grunt" }] },
    "1.25": { g: "think" },
    "1.26": { letters: [{ at: 0.45, text: "clatter", kind: "grunt" }] },
    "1.27": { lookAt: "robot" },
    "1.28": { g: "tug", at: "tree tip", tool: "shears", look: "tree tip", letters: [{ at: 0.6, text: "SNIP!", kind: "noise" }] },
    "1.29": { letters: [{ at: 0.05, text: "SPROING!", kind: "noise" }] },
    "1.30": { g: "fall", stars: true, letters: [{ at: "#impact", text: "WHUMP", kind: "noise" }] },
    "1.31": { hop: 14, rise: 1, perk: 1, worried: 1, letters: [{ at: 0.1, text: "yip!", kind: "voice" }] },
    "1.32": { worried: 0.6 },
    "1.33": { g: "situp", dazed: true },
    "1.34": { g: "look", look: "tree", up: true, bang: "!" },
    "1.35": { g: "getup", look: "house" },
    "1.36": {},
    "1.37": { g: "shove", at: "door", look: "door", letters: [{ at: 0.5, text: "SHOVE", kind: "noise" }] },
    "1.38": {},
    "1.39": { lookAt: "robot" },
    // ---- scene 2 ----
    "2.1": { g: "push", end: "tip", letters: [{ at: 0.05, text: "heave", kind: "grunt" }] },
    "2.2": {},
    "2.3": { g: "push", end: "tip", strain: true, letters: [{ at: 0.9, text: "CRUNCH", kind: "noise" }] },
    "2.4": { g: "tug", at: "tree tip", push: true, look: "door", letters: [{ at: "#pull1", text: "SHOVE", kind: "noise" }, { at: "#pull2", text: "SHOVE", kind: "noise" }, { at: "#pull3", text: "SHOVE!", kind: "noise" }] },
    "2.5": { letters: [{ at: 0.1, text: "boing", kind: "noise" }] },
    "2.6": { g: "fume", letters: [{ at: 0.1, text: "STOMP", kind: "noise" }] },
    "2.7": { g: "push", end: "tip", strain: true, letters: [{ at: 0.6, text: "CHARGE!", kind: "noise" }] },
    "2.8": { g: "fall", stars: true, letters: [{ at: 0.05, text: "SPROING!", kind: "noise" }, { at: "#impact", text: "WHUMP", kind: "noise" }] },
    "2.9": { worried: 1, hop: 10, perk: 1 },
    "2.10": { g: "situp", dazed: true },
    "2.11": { g: "look", look: "heap" },
    "2.12": { g: "look", look: "tree" },
    "2.13": { g: "idea" },
    "2.14": { g: "bulb", letters: [{ at: 0.1, text: "AHA!", kind: "magic" }] },
    "2.15": { g: "palm", letters: [{ at: 0.5, text: "smack", kind: "grunt" }] },
    "2.16": {},
    "2.16a": { g: "dial", letters: [{ at: 0.6, text: "bzzt", kind: "magic" }] },
    "2.16b": {},
    "2.16c": { g: "stow" },
    "2.17": { g: "pull", letters: [{ at: 0.05, text: "hnn", kind: "grunt" }] },
    "2.18": { g: "bag", look: "tree" },
    "2.19": { g: "thumb", letters: [{ at: 0.3, text: "done!", kind: "grunt" }] },
    "2.20": { letters: [{ at: 0.05, text: "SPROING!", kind: "noise" }] },
    "2.21": { letters: [{ at: 0.5, text: "FLUMP", kind: "noise" }] },
    "2.22": { worried: 1, letters: [{ at: 0.05, text: "yelp!", kind: "voice" }] },
    "2.23": { g: "hop", letters: [{ at: 0.2, text: "boing", kind: "grunt" }, { at: 0.7, text: "boing", kind: "grunt" }] },
    "2.24": { g: "fall", log: true, letters: [{ at: "#impact", text: "THUD", kind: "noise" }] },
    "2.25": { g: "blink", letters: [{ at: 0.3, text: "blink blink", kind: "grunt" }] },
    "2.26": { g: "wriggle", letters: [{ at: 0.3, text: "wriggle", kind: "grunt" }] },
    "2.27": { g: "look", look: "tree", letters: [{ at: 0.4, text: "hmm...", kind: "grunt" }] },
    "2.28": { g: "bag", look: "tree", strain: true },
    "2.29": { g: "tie", letters: [{ at: 0.1, text: "tug, tug", kind: "grunt" }, { at: 0.2, text: "dust dust", kind: "grunt" }] },
    "2.30": { g: "carry" },
    "2.31": { g: "heel", letters: [{ at: 0.6, text: "kick", kind: "grunt" }] },
    // ---- scene 3 ----
    "3.1": { g: "push", end: "tip" },
    "3.2": { up: 1, worried: 0.6, lookAt: "robot" },
    "3.3": { g: "pat", on: "dog head", look: "dog", scratch: true, letters: [{ at: 0.3, text: "scritch scritch", kind: "grunt" }] },
    "3.4a": { eye: 1 },
    "3.4": { thump: 0.8, letters: [{ at: 0.4, text: "thump thump", kind: "grunt" }] },
    "3.4b": { g: "push", end: "tip" },
    "3.5": { g: "tug", at: "tree tip", tool: "shears", look: "tree tip", letters: [{ at: 0.6, text: "SNIP!", kind: "noise" }] },
    "3.6": { letters: [{ at: 0.05, text: "SPROING!", kind: "noise" }] },
    "3.7": { g: "thumb" },
    "3.8": { hop: 8, worried: 1, up: 1, pose: "lying" },
    "3.9": { twitch: true },
    "3.9a": {}, "3.9b": {}, "3.9c": {},
    "3.10": { g: "raise", letters: [{ at: 0.45, text: "heave", kind: "grunt" }, { at: 0.75, text: "squeak squeak", kind: "grunt" }] },
    "3.11": {},
    "3.12": { look: "tree", lookWhileWalking: false },
    "3.13": { g: "stagger", letters: [{ at: 0.15, text: "WHOA!", kind: "noise" }, { at: 0.3, text: "CRASH", kind: "noise" }] },
    "3.14": {},
    "3.15": { g: "finger", rights: true, look: "dog", letters: [{ at: 0.1, text: "hmph", kind: "grunt" }, { at: 0.6, text: "tsk tsk!", kind: "voice" }] },
    "3.16": { tilt: 0.4 },
    "3.17": { worried: 1 },
    "3.18": { letters: [{ at: 0.5, text: "creak...", kind: "grunt" }] },
    "3.18a": { worried: 1 },
    "3.19": { g: "look", look: "tree", bang: "!" },
    "3.20": { g: "shoveTree" },
    "3.21": { letters: [{ at: 0.5, text: "creak...", kind: "grunt" }] },
    "3.21b": { g: "fume", look: "tree", letters: [{ at: 0.1, text: "PFFT!", kind: "noise" }] },
    "3.22": { g: "books" },
    "3.23": { look: 0.6 },
    "3.24": { g: "wedge", lift: true, look: "stand" },
    "3.25": { letters: [{ at: 0.5, text: "creak...", kind: "grunt" }] },
    "3.26": { g: "palm", look: "tree", letters: [{ at: 0.5, text: "smack", kind: "grunt" }] },
    "3.27": { g: "wedge", lift: true, look: "stand" },
    "3.28": { look: "tree", lookWhileWalking: false, tiptoe: true },
    "3.29": {},
    "3.30": { g: "hang", high: true, look: "tree" },
    "3.31": { lookAt: "robot" },
    // ---- scene 4 ----
    "4.1": { g: "hang", close: true, look: "tree" },
    "4.2": {}, "4.3": {},
    "4.4": { g: "hang", close: true, look: "tree" },
    "4.4a": {},
    "4.5": { g: "hang", close: true, look: "tree" },
    "4.5a": {},
    "4.6": { g: "crossEyed" },
    "4.7": { g: "plate" },
    "4.8": { g: "cup" },
    "4.9": { g: "dial", off: true, cup: true, letters: [{ at: 0.85, text: "clunk", kind: "grunt" }] },
    "4.10": { perk: 1 },
    "4.11": { g: "hang", close: true, look: "tree" },
    "4.12": { g: "thumb", look: "tree" },
    // ---- scene 5 ----
    "5.1": { g: "hang", look: "tree" },
    "5.2": { g: "reach", at: "fridge" },
    "5.2a": {},
    "5.2b": { g: "dish", look: "fridge" },
    "5.2c": { g: "reach", at: "fridge" },
    "5.2d": {},
    "5.3": { g: "dish" },
    "5.4": { g: "sigh", look: "box", letters: [{ at: 0.4, text: "sigh...", kind: "grunt" }] },
    "5.5": { g: "hang", look: "tree", crouchLast: true },
    "5.6": { lookAt: "robot" },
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
    "6.1b": { g: "holdMitts" },
    "6.2": { stretch: true },
    "6.3": { g: "grab", look: "oven" },
    "6.4": { g: "strain", look: "oven" },
    "6.5": { up: 1, perk: 0.8, lookAt: "kitchen" },
    "6.6": {}, "6.6a": { gallop: true }, "6.6b": {}, "6.6c": {},
    "6.7": { swipe: true, letters: [{ at: 0.95, text: "CRASH", kind: "noise" }] },
    "6.8": {},
    "6.9": { g: "mittsOn" },
    "6.10": { g: "strain", mitts: true, look: "oven" },
    "6.11": { swipe: true, letters: [{ at: 0.95, text: "CRASH", kind: "noise" }] },
    "6.11a": { worried: 1, hop: 8 },
    "6.12": { swipe: true, letters: [{ at: 0.95, text: "CRASH! CRASH!", kind: "noise" }] },
    "6.12a": { pose: "sit", worried: 0.8, lookAt: "kitchen", letters: [{ at: 0.3, text: "whine...", kind: "voice" }] },
    "6.13": { g: "lift", look: "oven" },
    "6.13a": { worried: 1, backward: true },
    "6.13b": { creep: true },
    "6.14": { g: "carryTurkey", tiptoe: true, letters: [{ at: 0.3, text: "tip... tip... tip...", kind: "grunt" }] },
    "6.15": { g: "reach", at: "oven", low: true },
    "6.15a": {},
    "6.15b": { lookAt: "kitchen" },
    "6.16": { swipe: true },
    "6.17": { worried: 1, letters: [{ at: 0.2, text: "yelp!", kind: "voice" }] },
    "6.18": { smug: true },
    "6.19": {},
    "6.20": { g: "setTurkey", look: "counter" },
    "6.21": { g: "carve", look: "counter" },
    // ---- scene 7 ----
    "7.1": { march: true },
    "7.2": { twitch: true },
    "7.3": {}, "7.3a": { gallop: true },
    "7.3b": { lookAt: "cat" },
    "7.3c": {},
    "7.4": { innocent: true },
    "7.5": {},
    "7.5a": { g: "stop" },
    "7.6": { g: "pat", on: "cat head", look: "cat", standing: true, letters: [{ at: 0.9, text: "good kitty", kind: "voice" }] },
    "7.7": { eye: 0.5, look: 0.8 },
    "7.7b": { g: "look", look: "dog", bang: "!" },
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
    "8.13": { stub: "the dog licks his hand", lookAt: "robot" },
    "8.14": { g: "pluck", look: "robot" },
    "8.15": { g: "hang", noBox: true, look: "tree", high: true },
    "8.16": { look: "tree", lookWhileWalking: false },
  };

  // Gestures that are only part done: the closest still pose, captioned.
  // `part`: only while that part of a seq is under way.
  const STUBS = {
    "1.4": { text: "he climbs out of the cab", part: 0 },
    "1.25": { text: "he thinks of the shears in the truck" },
    "3.10": { text: "he stands the tree up and screws it into the stand", part: 1 },
    "4.6": { text: "he goes cross-eyed at the purple on his brow" },
    "5.2b": { text: "she takes out a dish" },
    "5.7": { text: "she pulls on the mitts", part: 1 },
    "6.1b": { text: "she slips off the mitts and holds them out" },
    "6.9": { text: "she pulls the mitts onto his hands", part: 1 },
    "8.9a": { text: "the dog gobbles the slice" },
    "8.13": { text: "the dog licks his hand" },
  };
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
