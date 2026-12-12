// Scene 1's shots and edit list (docs/shots.md, scene 1, shots 1 to 9; the
// crew's and the editor's principles in docs/roles.md), on the solved story
// of scene1.mjs. The story's seconds below are the beat sheet's
// (tools/beats.mjs), and from the dog's bolt on they are read from the solved
// story by event name; every segment's movie length is computed from the
// story span it shows and its rate, never guessed.
//
//   solveScene1() -> the solved story
//   SCENE1_SHOTS, SCENE1_EDIT   the crew's shots and the editor's edit list
//   story                       scene 1 as a story module for the screen: { title, solve, edit }
//
// The pacing (roles.md, the editor 2 and 4): every story beat gets about two
// seconds on screen. The world plays most beats in half a second, so the
// editor slows them (a rate below 1) rather than freezing them: a payoff
// (the sproings, the fling, the aha) slowest, a stare a little less, a setup
// (the walks, the drags) at its own pace or a little quicker. A hold (rate 0)
// is used once, on the shut door at the end.

import { buildInventory } from "../world/inventory.mjs";
import { buildWorld } from "../world/machines.mjs";
import { buildFloorPlan } from "../world/floorplan.mjs";
import { solveStory } from "../world/events.mjs";
import { inventory } from "./inventory.mjs";
import { machines, GROUPS } from "./machines.mjs";
import { floorPlan } from "./floorplan.mjs";
import { events } from "./scene1.mjs";

export function solveScene1() {
  const world = buildWorld({ inventory: buildInventory(inventory()), machines: machines(), groups: GROUPS });
  return solveStory(world, events(), buildFloorPlan(world, floorPlan()));
}

// The neighbour's upstairs window across the street (v1's camera 1, world.js:
// "the neighbour's house (camera 1)"), much higher than any later exterior
// shot, and the framing it holds: the truck's parking spot, the lawn, the
// front door and the front window with the cat on its sill.
const NEIGHBOUR_WINDOW = [6.0, 5.6, -15.8];
const ESTABLISHING_HOLD = { box: { x0: 1.2, x1: 16.2, y0: 0, y1: 3.2, z0: 9.5, z1: 16.4 } };

// Story seconds the shots below key their moves to (the beat sheet).
const T = {
  truckInFrame: 3.4,       // the truck (him at its wheel) whole in the frame, pulling in from the east
  allInFrame: 9.4,          // the dog clear of the doorway: truck, robot, dog and cat all in frame
  focusFrom: 10.4, focusTo: 12.7,
  lift: 12.76,              // he lifts the bagged tree off the truck: the cut on motion
  knot: 17.35, thirdSnip: 19.85,
  knockedOver: 19.98,       // the sproing throws him back into the first cameraman
  stepIn: [31.4, 33.8],      // the second cameraman steps in as the tree reaches the door
  shoves: [34.37, 37.27, 40.17],   // each shove; then its spring back, and his three looks
  sitsUpFacingSouth: 51.78, looksWest: 52.28, aha: 52.78, hand: 53.28, getsUp: 53.78,
};

// From the dog's bolt on, the edit reads its story seconds from the solved
// story by event name, so a change in the blocking upstream carries through.
const SOLVED = solveScene1();
const eventTimes = (name) => {
  const ev = [...SOLVED.events.values()].find((e) => e.event.name === name);
  if (!ev) throw new Error(`[editor] the edit names the event "${name}", which isn't in scene 1`);
  return { start: ev.startSeconds, end: ev.endSeconds };
};
const start = (name) => eventTimes(name).start, end = (name) => eventTimes(name).end;
// He hits the ground a little over half way through the topple (the fall law's impact).
T.toppled = start("he topples onto his back") + 0.34;

export const SCENE1_SHOTS = {
  // Shot 1. The establishing wide, from the neighbour's house: a tripod at
  // his upstairs window, still, holding the arrival.
  "the establishing wide": { camera: "tripod", room: "street", stand: NEIGHBOUR_WINDOW, hold: ESTABLISHING_HOLD,
    subjects: ["front door", "cat"], framing: "wide" },
  // ...and, with truck, robot, dog and cat all in one frame, it focuses in
  // on him: a gentle yaw west and a tighter lens, the cat the first to leave.
  "the wide, focusing in": { camera: "tripod", room: "street", stand: NEIGHBOUR_WINDOW, hold: ESTABLISHING_HOLD,
    subjects: ["robot", "truck"], framing: "wide",
    moves: [{ kind: "yaw", from: T.focusFrom, to: T.focusTo, degrees: -1.5 }, { kind: "tighten", from: T.focusFrom, to: T.focusTo, factor: 1.95 }] },
  // Shots 2 and 3. The first exterior cameraman, handheld at his height:
  // the greeting and the knot, edging in through the knot until he is right
  // on the bagged tree; the sproing throws the robot back into him, and the
  // frame goes down with him (the take is kept).
  "the first cameraman": { camera: "handheld", subjects: ["robot", "tree", "dog"], framing: "medium",
    moves: [{ kind: "tighten", from: T.knot, to: T.thirdSnip, factor: 1.12 }, { kind: "fall", at: T.knockedOver, seconds: 0.35 }] },
  // Shots 4 and 9. The second exterior cameraman, further back, south of
  // the lawn and a little west, handheld at his height: the aftermath and
  // the doorway in one take, the dog watching in the same frame. As the tree
  // reaches the door he steps in, round to the west-south-west (the same
  // side of the dog and the robot), to a medium-wide that still holds the
  // door, the tree and the dog, the dog watching in the near foreground:
  // the shoves read side on, his reactions turned to us read as a face, and
  // the cat in the front window stays out of the frame.
  "the second cameraman": { camera: "handheld", subjects: ["robot", "tree", "dog", "front door"], framing: "wide", standDegrees: 12,
    moves: [{ kind: "step", from: T.stepIn[0], to: T.stepIn[1], standDegrees: 40, framing: "medium" }] },
  // Shot 9, from the failed shoves' angle: the same stand, the bagged tree
  // and the door (the dog has fled inside).
  "the carry-in": { camera: "handheld", subjects: ["robot", "tree", "front door"], framing: "wide", standDegrees: 12 },
  // Shot 9's last beat: the shut door and the house's string of lights,
  // held. Still, from where the carry-in's cameraman stands, framed up to
  // the eaves so the lights are in.
  "the shut door and the lights": { camera: "tripod", room: "lawn", stand: [10.4, 1.45, 4.6], hold: { box: { x0: 9.6, x1: 15.6, y0: 0, y1: 5.2, z0: 15.5, z1: 16.5 } },
    subjects: ["front door"], framing: "wide" },
  // Shot 5. The revelation: north-pointing, on his face as he sits up
  // facing south; the slow push-in to the aha, held wide enough for the
  // hand over his face.
  // From the stepped-in cameraman's side, south-east, with the dog watching
  // in frame: the cat in the window behind him stays out of the frame, and
  // the dog whole in it, never cut at its edge.
  "the revelation": { camera: "handheld", subjects: ["robot", "dog"], framing: "medium", standDegrees: -40,
    moves: [{ kind: "tighten", from: T.aha - 0.25, to: T.aha + 0.25, factor: 1.25 }] },
  // Over his shoulder, looking west at the bag and the rope: the one shot
  // that points west.
  "over his shoulder": { camera: "over the shoulder", subjects: ["robot", "bag", "rope"], looksAt: [8.6, 13.0], framing: "wide",
    heading: "west", why: "shots.md 5 and roles.md, the crew 9: he looks back toward the truck and sees the rope" },
  // Shots 6 and 8. West-south-west of the action and low-ish: the robot,
  // the tree and the open front door in one wide, the careless re-bag and
  // then the careful one.
  // (West-south-west is 67 degrees off north; the crew points within 60 of
  // it, so 55: far enough round that the dog isn't in the line of sight.)
  "the re-bag wide": { camera: "handheld", subjects: ["robot", "tree", "front door", "dog"], framing: "wide", standDegrees: 55 },
  "the careful re-bag wide": { camera: "handheld", subjects: ["robot", "tree", "front door"], framing: "wide", standDegrees: 55 },
  // Shot 7. Entwined, close: the second cameraman steps in from the south,
  // close on his hops and the topple; on its impact, a cut to him looking
  // down, so lying on his back he is face up to us, his blink and his
  // wriggle in one frame. A little east of south, so the cat in the window
  // stays out of frame.
  "entwined, close": { camera: "handheld", subjects: ["robot"], framing: "close", standDegrees: -15, pitchDegrees: 10 },
  "entwined, looking down": { camera: "handheld", subjects: ["robot"], framing: "close", standDegrees: -15, pitchDegrees: 55 },
};

// One segment of the edit: a shot from story second `from` to `to` at
// `rate` story seconds per movie second; its movie length follows.
const seg = (shot, from, to, rate, why, extra = {}) => ({ seconds: round((to - from) / rate), clock: { story: from, rate }, panes: { full: shot }, why, ...extra });
const round = (s) => Math.round(s * 1000) / 1000;
const hold = (shot, at, seconds, why) => ({ seconds, clock: { story: at, rate: 0 }, panes: { full: shot }, why });

export const SCENE1_EDIT = {
  shots: SCENE1_SHOTS,
  segments: [
    // ---- Shot 1 ----
    seg("the establishing wide", T.truckInFrame, T.allInFrame, 1, "shots.md 1: the arrival, held unbroken: the truck pulls in, she lets the dog out and shuts the door"),
    seg("the wide, focusing in", T.allInFrame, T.lift, 1, "shots.md 1: all four in one frame, then the yaw and the tighten; the cat leaves first"),
    // ---- Shot 2 ----
    seg("the first cameraman", T.lift, 15.61, 1, "shots.md 2: a cut on his lift; the carry and the dog bounding up"),
    seg("the first cameraman", 15.61, 16.11, 0.3, "the warm look, held (a payoff of the greeting)"),
    seg("the first cameraman", 16.11, T.knot, 1, "the carry's end and the tired set-down"),
    seg("the first cameraman", T.knot, 18.35, 0.4, "the tug and the scissors from his hatch, slowed to read"),
    seg("the first cameraman", 18.35, T.thirdSnip, 0.4, "three snips, his frustration building"),
    // ---- Shot 3 ----
    seg("the first cameraman", T.thirdSnip, 20.4, 0.4, "shots.md 3: the first sproing knocks the cameraman over; the take is kept"),
    // ---- Shot 4: one unbroken take ----
    seg("the second cameraman", 20.45, 21.95, 0.4, "shots.md 4: a real cut; the aftermath in one frame, the dog at the tail of his startle"),
    seg("the second cameraman", 21.95, 25.62, 1.5, "hasty, straight to the door"),
    seg("the second cameraman", 25.62, 26.07, 0.4, "he swings the door wide open"),
    seg("the second cameraman", 26.07, 29.74, 1.5, "hasty, back for the tree"),
    seg("the second cameraman", 29.74, 30.24, 0.4, "he takes hold of the opened tree"),
    seg("the second cameraman", 30.24, 33.87, 1.25, "he drags it to the door; the cameraman steps in"),
    seg("the second cameraman", 33.87, 34.37, 0.25, "it jams in the doorway"),
    // The escalation breathes: every beat its two seconds (roles.md, the editor 2).
    ...T.shoves.flatMap((s, i) => [
      seg("the second cameraman", s, s + 0.5, 0.25, `shove ${i + 1}: the tree squashed into the doorway, deeper than the last`),
      seg("the second cameraman", s + 0.5, s + 1.4, 0.45, `the spring back from shove ${i + 1}, as hard as the shove`),
      seg("the second cameraman", s + 1.4, s + 1.9, 0.25, `after shove ${i + 1}: he stares up at the door frame, measuring it`),
      seg("the second cameraman", s + 1.9, s + 2.4, 0.25, `after shove ${i + 1}: he turns to us, baffled`),
      seg("the second cameraman", s + 2.4, s + 2.9, 0.25, `after shove ${i + 1}: he looks along the branches`),
    ]),
    seg("the second cameraman", 43.07, 43.57, 0.25, "steam and a stomp"),
    seg("the second cameraman", 43.57, 47.94, 1.75, "he backs up for a charge, a long way back"),
    seg("the second cameraman", 47.94, 49.78, 0.9, "the run-up and the charge"),
    seg("the second cameraman", 49.78, 50.68, 0.45, "the charge hits: the tree squashed deepest"),
    seg("the second cameraman", 50.68, 51.1, 0.2, "shots.md 4: the tree flings him back, held; the director calls cut"),
    // ---- Shot 5: the revelation, three beats ----
    seg("the revelation", 51.15, T.looksWest, 0.5, "shots.md 5: he sits up dazed, facing south, his face to the camera"),
    seg("over his shoulder", T.looksWest, T.aha, 0.25, "shots.md 5: over his shoulder, west, the bag and the rope: a cut on his look"),
    seg("the revelation", T.aha, T.getsUp, 0.25, "shots.md 5: back to the camera, the slow push-in to the aha, the hand over his face held"),
    seg("the revelation", T.getsUp, 54.0, 1, "he gets up: the cut on motion"),
    // ---- Shot 6: the second sproing, one wide ----
    seg("the re-bag wide", 54.0, 61.04, 1.75, "shots.md 6: hasty, for the bag and the rope and back"),
    seg("the re-bag wide", 61.04, 62.04, 0.5, "the rope down, the bag yanked over carelessly"),
    seg("the re-bag wide", 62.04, 63.41, 0.4, "the second sproing; the bag lands on him; the dog startles"),
    seg("the re-bag wide", 63.41, start("he hops twice, stiffly"), 0.75, "the dog bolts through the open door, in the same frame as its cause"),
    // ---- Shot 7: entwined, close ----
    seg("entwined, close", start("he hops twice, stiffly"), T.toppled, 0.5, "shots.md 7: close from the south: the two stiff hops and the topple"),
    seg("entwined, looking down", T.toppled, start("he blinks"), 0.5, "a cut on the impact: looking down at him, face up"),
    seg("entwined, looking down", start("he blinks"), end("he blinks"), 0.25, "he lies there face up and blinks, held"),
    seg("entwined, looking down", start("he wriggles free"), end("he wriggles free"), 1, "he wriggles free, in the same frame"),
    // ---- Shot 8: the careful re-bag ----
    seg("the careful re-bag wide", start("he gets up again") - 0.2, start("he re-bags it carefully and ties a bow"), 1.25, "shots.md 8: the careless one's frame: up, the bag, the rope"),
    seg("the careful re-bag wide", start("he re-bags it carefully and ties a bow"), end("he re-bags it carefully and ties a bow"), 1, "he re-bags it carefully and ties the shorter rope in a bow"),
    // ---- Shot 9 ----
    seg("the carry-in", start("he carries the tree in") - 0.25, start("he heels the door shut"), 1, "shots.md 9: the failed shoves' angle; this time it slides through, ahead of him"),
    seg("the carry-in", start("he heels the door shut"), end("he heels the door shut"), 0.4, "the heel kick, slowed: his heel and the door swinging shut"),
    hold("the shut door and the lights", end("he heels the door shut"), 2.5, "the shut door with the house lights, held for a beat before we go inside"),
  ],
};

export const story = { title: "scene 1: outdoors", solve: solveScene1, edit: SCENE1_EDIT };
