// The lettering: every word the card puts on screen, in one list. A silent
// film letters only what its picture can't carry: a few big physical sound
// effects that are the gag, her one line, and the title card (drawn by
// render.js, not listed). His grunts, mutterings, sighs and the like are
// never lettered: his body and his steam carry them. Thought bubbles hold
// pictures, never words.
//
// Each entry: the event, the key in it (`start`, `end`, a share of the
// event 0..1, or a "#mark" its law publishes), the text, its kind, and why
// it earns its place. Kinds: `noise` (a thing's sound), `cry` (a body's
// involuntary cry, at most one in the card) and `speech` (her line, the
// event's `says`, in a bubble).
//
// render.js letters these and nothing else; an event's `sounds` are what
// the story hears (the cover for the cat's swipes, the screenplay), not
// lettering. The check `lettering` (check.mjs, art_checks.mjs) fails an
// entry with no event, key or why, a second cry, a `says` not listed, and
// any word a pose puts on screen (a "!", a caption) that isn't on the list.
"use strict";

Story.letteringKinds = ["noise", "cry", "speech"];
Story.lettering = [
  { id: "1.28", at: 0.6, text: "SNIP!", kind: "noise", why: "the dull scissors cut the twine at last: the cause of the spring" },
  { id: "1.29", at: 0.05, text: "SPROING!", kind: "noise", why: "the tree bursts open and flattens him: the first gag" },
  { id: "2.8", at: 0.05, text: "SPROING!", kind: "noise", why: "the jammed tree springs back and flings him" },
  { id: "2.16b", at: "#jump", text: "CLINK", kind: "noise", why: "the shears jump to his palm: the magnet's first showing, which scene 4 pays off" },
  { id: "2.20", at: 0.05, text: "SPROING!", kind: "noise", why: "the netting flies off the untied tree" },
  { id: "3.6", at: 0.05, text: "SPROING!", kind: "noise", why: "the tree springs open indoors, over the dog" },
  { id: "3.13", at: 0.3, text: "CRASH", kind: "noise", why: "he trips over the dog and the box goes down: the blame gag" },
  { id: "4.3", at: "#jump", text: "CLINK", kind: "noise", why: "an ornament snaps off the tree onto him: the magnet gag" },
  { id: "4.4a", at: "#jump", text: "CLINK", kind: "noise", why: "the second snap: the gag repeats" },
  { id: "4.5a", at: "#jump", text: "CLINK", kind: "noise", why: "the third snap: the gag tops itself" },
  { id: "5.8", at: "start", text: "Dear! The turkey!", kind: "speech", why: "her one line: it sends him to the kitchen" },
  { id: "6.1a", at: "#bang", text: "BANG", kind: "noise", why: "the oven door: the noise the cat waits for, seen in the other pane" },
  { id: "6.4", at: "#pull2", text: "OW!", kind: "cry", why: "the hot pan bare-handed: the card's one cry" },
  { id: "6.7", at: 0.95, text: "CRASH", kind: "noise", why: "the gold one smashes, unheard in the kitchen" },
  { id: "6.11", at: 0.95, text: "CRASH", kind: "noise", why: "the silver one smashes on his grunt" },
  { id: "6.12", at: 0.95, text: "CRASH! CRASH!", kind: "noise", why: "two more, the mischief at its height" },
  { id: "6.15a", at: "#bang", text: "BANG", kind: "noise", why: "the oven shuts, and on it the green drops onto the dog's ear" },
];
