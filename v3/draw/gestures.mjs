// The actors' gestures, by name, as poses for v1's art (art/robot.mjs,
// art/pets.mjs): what a snapshot's gesture, face and body state look like,
// cribbed from v1's scene1.js keyframes (the lift, the tugs, the hatch and
// the snips, bowled over and sitting dazed with stars, the door shove, the
// fling flat on his back, the aha and the hand over his face, the netting
// over him, the heel kick) and its dogAt (trot, bound, sit, startle,
// crouch, bolt). No story logic and no timing of its own: `u` is how far
// through its event the actor is (0 to 1), from the solved story's event
// times, which the set carries.
//
//   robotLook(o, u, t) -> { pose fields, extras: { hatch, scissors, bagOn, slip, idea, stars, hop } }
//   dogLook(o, u, t, walking) -> { options for Pets.dog, lift }
//   catLook(o, t) -> options for Pets.cat

import { Motion as M } from "./art/motion.mjs";

// The gestures and faces drawn here; any other is captioned over its actor (a stub).
export const DRAWN_GESTURES = new Set([
  "lifts it without effort", "carries the bagged tree", "sets it down, tired", "tugs at the knot", "opens his chest hatch, takes the scissors",
  "snips; the dull blades slip", "snips harder, hamming it a little", "snips; the rope parts; he lets the scissors drop",
  "thrown back south, falling", "sprawled", "gets up", "swings the door wide open", "grabs it by the tip", "drags it by the tip",
  "pushes it at the door", "shoves", "shoves harder", "shoves hardest", "rocked back by the spring", "stares up at the door frame, measuring it",
  "turns to us, baffled", "looks along the branches", "the charge hits",
  "steam from his vent, a stomp", "backs up", "charges, shoulder first", "flung back south, flat", "flat on his back",
  "turns his head west", "the aha, a thought bubble", "hand over his face, held", "gathers them up", "drops the rope",
  "yanks the bag over it, carelessly", "two stiff hops in the bag", "topples like a log, onto his back, face up",
  "lies there and blinks", "wriggles free of the bag", "picks up the bag", "picks up the rope",
  "bags it carefully, then ties the shorter rope in a bow", "carries it in; it slides through", "heels the door shut, arms full",
  "trots out, tail up", "bounds up, tail wagging", "sits, watching", "startled: leaps back", "crouched, ears flat", "eases up",
  "settles, watching", "watching", "startles visibly: jumps, ears back", "bolts", "watches the lawn, a slow blink",
  "opens the door", "shuts the door",
]);
export const DRAWN_FACES = new Set(["frustrated", "warm look", "mild smile", "dazed"]);

const bell = (u) => Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
const FLAT = -Math.PI / 2;

// The doorway escalation (shots.md 4): how far each push drives the tree's
// base into the doorway, in metres: each shove a little harder, the charge
// hardest. The spring back is as big as the push, overshooting at him.
export const DOOR_PUSH_METRES = { "shove 1": 0.3, "shove 2": 0.5, "shove 3": 0.75, "he charges": 1.0 };
// The share of the fling event spent in the air, before he lands (the fall
// law's impact, about a half of it).
const FLING_AIR = 0.55;
const springBack = (a, u) => a * Math.exp(-3 * u) * Math.cos(3 * Math.PI * u) * (1 - u * u);
// How far the tree at the door is pushed in at this moment (negative: sprung
// back past its rest, at him), and how far he has stepped in after it, read
// from his event and its progress `u`. -> { tree, him }
export function doorPush(o, u) {
  const ev = o?.event ?? "";
  const shove = /^shove \d$/.test(ev) ? ev : (/^the tree springs back from (shove \d)$/.exec(ev) ?? [])[1];
  if (/^shove \d$/.test(ev)) { const p = DOOR_PUSH_METRES[ev] * M.smooth(Math.min(1, u * 1.6)); return { tree: p, him: 0.8 * p }; }
  if (shove) { const p = springBack(DOOR_PUSH_METRES[shove], u); return { tree: p, him: Math.min(0.8 * p, 0.8 * DOOR_PUSH_METRES[shove]) }; }
  const charge = DOOR_PUSH_METRES["he charges"];
  if (ev === "the tree springs back from the charge") { const p = charge * M.smooth(Math.min(1, u * 4)); return { tree: p, him: 0.8 * p }; }
  if (ev === "it flings him back") return { tree: springBack(charge, u), him: 0.8 * charge * (1 - M.smooth(Math.min(1, u / FLING_AIR))) };
  return { tree: 0, him: 0 };
}

// The robot. `o` is his snapshot; `u` his event's progress.
export function robotLook(o, u, t) {
  const g = o.gesture ?? "", body = o.states["robot body"] ?? "standing", face = o.face;
  const holding = o.hands?.holding ?? [];
  const p = { hip: 52, lean: 0, tilt: 0, headTilt: 0, hands: [null, null], feetOverride: null, mood: "calm", steam: 0 };
  const x = { hatch: 0, scissors: null, bagOn: false, slip: 0, idea: null, stars: false, hop: 0, bang: null, palm: false, droop: 0, blink: false, smile: false, ahead: doorPush(o, u).him };
  // His face, the event's (the face machine's state reads the same).
  if (face === "frustrated") p.mood = "strain";
  if (face === "warm look" || face === "mild smile") x.smile = true;
  if (face === "dazed") x.stars = true;
  // Holding something big (the tree, the bag and the rope): both hands forward.
  if (holding.includes("tree")) p.hands = [{ local: true, x: 26, y: -66 }, { local: true, x: 22, y: -62 }];
  else if (holding.length) p.hands = [{ local: true, x: 22, y: -58 }, { local: true, x: 20, y: -56 }];

  // The body's state first: down, sitting, entwined.
  if (body === "thrown back" || body === "flung back") {
    const e = M.easeIn(u);
    p.tilt = FLAT * e; p.hip = M.lerp(52, 40, e);
    p.hands = [{ local: true, x: 4, y: -150 }, { local: true, x: 14, y: -150 }];
    p.feetOverride = [{ dx: M.lerp(-7, 18, e), lift: 10 * bell(u) }, { dx: M.lerp(7, 30, e), lift: 10 * bell(u) }];
  } else if (body === "lying" || body === "toppled, entwined") {
    p.tilt = FLAT; p.hip = 46;
    p.hands = [{ local: true, x: -12, y: -40 }, { local: true, x: 8, y: -44 }];
    p.feetOverride = [{ dx: 12, lift: 0 }, { dx: 24, lift: 0 }];
  } else if (body === "sitting, dazed") {
    p.hip = 14; p.tilt = -0.15; p.lean = -0.3;
    p.feetOverride = [{ dx: 26, lift: 0 }, { dx: 36, lift: 0 }];
    p.hands = [{ local: true, x: -22, y: -6 }, { local: true, x: -18, y: -6 }];
  }
  if (body === "entwined, on his feet" || body === "toppled, entwined") {
    x.bagOn = true;
    p.hands = [{ local: true, x: 2, y: -60 }, { local: true, x: 6, y: -60 }];   // pinned to his sides
    if (body === "entwined, on his feet") p.feetOverride = [{ dx: -3, lift: 0 }, { dx: 4, lift: 0 }];
  }

  switch (g) {
    case "lifts it without effort":
      p.lean = 0.2 * bell(u); p.hands = [{ local: true, x: 30, y: M.lerp(-40, -66, u) }, { local: true, x: 26, y: M.lerp(-36, -62, u) }];
      break;
    case "sets it down, tired":
      p.hip = M.lerp(52, 40, u); p.lean = 0.35 * u;
      p.hands = [{ local: true, x: 32, y: M.lerp(-66, -26, u) }, { local: true, x: 28, y: M.lerp(-62, -22, u) }];
      p.feetOverride = [{ dx: -14, lift: 0 }, { dx: 10, lift: 0 }];
      break;
    case "tugs at the knot": {
      const tug = Math.sin(u * 4 * Math.PI);
      p.hip = 42; p.lean = 0.45 + 0.08 * tug; p.mood = "strain";
      p.hands = [{ local: true, x: 38 - 6 * tug, y: -24 }, { local: true, x: 34 - 6 * tug, y: -22 }];
      p.feetOverride = [{ dx: -14, lift: 0 }, { dx: 10, lift: 0 }];
      break;
    }
    case "opens his chest hatch, takes the scissors":
      x.hatch = bell(u);
      p.hands = [null, { local: true, x: 16, y: -80 + 10 * u }];
      if (u > 0.55) x.scissors = { open: 0.2 };
      break;
    case "snips; the dull blades slip":
    case "snips harder, hamming it a little":
    case "snips; the rope parts; he lets the scissors drop": {
      const hard = g.startsWith("snips harder");
      p.hip = hard ? 34 : 42; p.lean = hard ? 0.55 : 0.45; p.mood = "strain"; p.steam = hard ? 0.4 : 0;
      const shake = hard ? Math.sin(t * 60) * 1.5 : 0;
      p.hands = [{ local: true, x: 30, y: -30 }, { local: true, x: 36 + shake, y: -24 }];
      p.feetOverride = [{ dx: -14, lift: 0 }, { dx: 10, lift: 0 }];
      x.scissors = { open: 0.15 + 0.6 * Math.abs(Math.cos(u * (hard ? 3 : 2) * Math.PI)) };
      if (g.startsWith("snips; the rope parts") && u > 0.8) x.scissors = null;   // let drop
      break;
    }
    case "sprawled": case "flat on his back":
      p.hands = [{ local: true, x: -20, y: -60 }, { local: true, x: 20, y: -66 }];
      break;
    case "gets up": {
      // From sitting to standing (v1's getUp): legs drawn back under him.
      const e = M.smooth(u);
      p.hip = M.lerp(14, 52, e); p.tilt = M.lerp(-0.15, 0, e); p.lean = 0.5 * bell(u);
      p.feetOverride = [{ dx: M.lerp(26, -7, e), lift: 10 * bell(u) }, { dx: M.lerp(36, 7, e), lift: 6 * bell(u) }];
      p.hands = [null, null];
      break;
    }
    case "swings the door wide open": {
      const r = bell(u);
      p.lean = 0.15 * r; p.hands = [null, { local: true, x: M.lerp(-6, 42, r), y: M.lerp(-48, -100, r) }];
      break;
    }
    case "grabs it by the tip":
      p.hip = M.lerp(52, 40, bell(u)); p.lean = 0.5 * bell(u);
      p.hands = [{ local: true, x: 32, y: -24 }, { local: true, x: 28, y: -20 }];
      break;
    case "drags it by the tip":
      p.lean = 0.25; p.hands = [{ local: true, x: 30, y: -58 }, { local: true, x: 26, y: -54 }];
      break;
    case "pushes it at the door": case "shoves": case "shoves harder": case "shoves hardest": {
      // Each shove a little harder: a deeper lean, a lower hip, the back
      // foot further back, his arms driving the tree in.
      const k = { "pushes it at the door": 0, shoves: 1, "shoves harder": 2, "shoves hardest": 3 }[g];
      const push = M.smooth(Math.min(1, u * 1.6));
      p.lean = 0.25 + 0.14 * k * push; p.hip = 52 - 4 * k * push; p.mood = k ? "strain" : "calm"; p.steam = k === 3 ? 0.4 : 0;
      p.hands = [{ local: true, x: 34 + 14 * push, y: -74 }, { local: true, x: 30 + 14 * push, y: -70 }];
      p.feetOverride = [{ dx: -16 - 7 * k * push, lift: 0 }, { dx: 12, lift: 0 }];
      break;
    }
    case "rocked back by the spring": {
      // The tree springs back at him: rocked back on his heels, arms up.
      const k = M.clamp(1 - u * 1.4, 0, 1);
      p.lean = -0.35 * k; p.mood = "strain";
      p.hands = [{ local: true, x: 22, y: M.lerp(-70, -96, k) }, { local: true, x: 26, y: M.lerp(-66, -92, k) }];
      p.feetOverride = [{ dx: -10, lift: 0 }, { dx: 10, lift: 8 * k }];
      break;
    }
    case "stares up at the door frame, measuring it":
      // Up at the frame: his head back, a hand held up flat, sizing it.
      p.headTilt = -0.45 * M.smooth(Math.min(1, u * 3));
      p.hands = [null, { local: true, x: 26, y: M.lerp(-70, -150, M.smooth(Math.min(1, u * 3))) }]; x.palm = u > 0.3;
      break;
    case "turns to us, baffled":
      // His reaction, to the camera: brow up, head cocked.
      p.mood = "puzzled"; p.headTilt = 0.18 * M.smooth(Math.min(1, u * 3));
      break;
    case "looks along the branches":
      // Along the tree: bent to it, head down, a hand running along it.
      p.lean = 0.3; p.headTilt = 0.35; p.hip = 48;
      p.hands = [null, { local: true, x: M.lerp(26, 46, u), y: -52 }];
      break;
    case "steam from his vent, a stomp": {
      // Steam, and two heavy stomps.
      p.steam = 1; p.mood = "cross";
      const stomp = Math.abs(Math.sin(u * 2 * Math.PI));
      p.hip = 52 - 4 * stomp; p.lean = -0.1;
      p.feetOverride = [{ dx: -7, lift: 0 }, { dx: 9, lift: 30 * stomp }];
      p.hands = [{ local: true, x: -6, y: -56 }, { local: true, x: 4, y: -56 }];
      break;
    }
    case "the charge hits":
      // Shoulder first into the tree, driving it in.
      p.lean = 0.6; p.mood = "cross"; p.hip = 46;
      p.hands = [{ local: true, x: 10, y: -72 }, { local: true, x: 14, y: -68 }];
      p.feetOverride = [{ dx: -30, lift: 0 }, { dx: 8, lift: 6 }];
      break;
    case "backs up": p.mood = "cross"; p.steam = 0.5; break;
    case "charges, shoulder first": p.lean = 0.5; p.mood = "cross"; p.hands = [{ local: true, x: 8, y: -70 }, { local: true, x: 12, y: -66 }]; break;
    case "flung back south, flat":
      // Thrown: up and back through the air before he lands flat.
      p.mood = "cross"; p.steam = 0.6 * (1 - u);
      x.hop = 75 * bell(Math.min(1, u / FLING_AIR));
      p.hands = [{ local: true, x: -10, y: -150 }, { local: true, x: 6, y: -150 }];
      break;
    case "turns his head west": p.headTilt = 0.1; break;
    case "the aha, a thought bubble":
      x.idea = u; p.headTilt = -0.3;
      if (u > 0.75) { x.bang = "aha!"; p.mood = "aha"; p.headTilt = -0.15; }
      break;
    case "hand over his face, held": {
      // Palm flat over his eye, and his head drops into it.
      const e = M.smooth(Math.min(1, u * 2.5));
      p.hands = [p.hands[0], { local: true, x: M.lerp(6, 18, e), y: -p.hip + M.lerp(8, -57, e) }];
      p.headTilt = 0.6 * e; x.palm = e > 0.5; p.mood = "glum"; x.droop = e;
      break;
    }
    case "gathers them up": case "picks up the bag": case "picks up the rope": {
      const dip = bell(u);
      p.hip = M.lerp(52, 36, dip); p.lean = 0.6 * dip;
      p.hands = [{ local: true, x: 28, y: M.lerp(-56, -12, dip) }, { local: true, x: 30, y: M.lerp(-54, -10, dip) }];
      break;
    }
    case "drops the rope":
      p.hands = [p.hands[0], { local: true, x: 24, y: M.lerp(-56, -30, u) }];
      break;
    case "yanks the bag over it, carelessly":
      p.lean = 0.3; p.hands = [{ local: true, x: 40, y: M.lerp(-110, -40, M.easeIn(u)) }, { local: true, x: 36, y: M.lerp(-106, -36, M.easeIn(u)) }];
      break;
    case "two stiff hops in the bag":
      x.hop = 14 * Math.abs(Math.sin(u * 2 * Math.PI));
      break;
    case "topples like a log, onto his back, face up":
      p.tilt = FLAT * M.easeIn(Math.min(1, u * 1.8)); p.hip = 52;
      p.feetOverride = [{ dx: -3, lift: 0 }, { dx: 4, lift: 0 }];
      break;
    case "lies there and blinks": x.blink = u > 0.3 && u < 0.5 || u > 0.7 && u < 0.85; break;
    case "wriggles free of the bag":
      x.slip = M.smooth(u); p.tilt = FLAT + 0.08 * Math.sin(t * 14) * (1 - u);
      break;
    case "bags it carefully, then ties the shorter rope in a bow": {
      const w = Math.sin(u * 6 * Math.PI);
      p.lean = 0.35; p.hip = 46;
      p.hands = [{ local: true, x: 34 + 4 * w, y: -46 }, { local: true, x: 30 - 4 * w, y: -42 }];
      break;
    }
    case "heels the door shut, arms full": {
      const k = bell(u);
      p.feetOverride = [{ dx: -7 - 25 * k, lift: 34 * k }, { dx: 7, lift: 0 }];
      break;
    }
    default: break;
  }
  return { ...p, extras: x };
}

// The dog: Pets.dog's options, and how far he is off the ground (cm).
export function dogLook(o, u, t, walking, running) {
  const g = o.gesture ?? "";
  if (g === "startled: leaps back") return { opts: { pose: "gallop", u: 0.5, worried: 1 }, lift: 22 * bell(u) };
  if (g === "crouched, ears flat") return { opts: { pose: "lying", up: 1, worried: 1 }, lift: 0 };
  if (g === "eases up") return { opts: { pose: "sit", rise: 0, worried: 1 - u }, lift: 0 };
  if (g === "startles visibly: jumps, ears back") return { opts: { pose: "stand", worried: 1, perk: 1 }, lift: 20 * bell(Math.min(1, u * 1.5)) };
  if (running || g === "bolts") return { opts: { pose: "gallop", u: (t * 2.6) % 1, worried: g === "bolts" ? 0.6 : 0, wag: g.includes("wagging") ? 1 : 0 }, lift: 0 };
  if (walking) return { opts: { pose: "trot", wag: g.includes("tail up") ? 0.6 : 0 }, lift: 0 };
  return { opts: { pose: "sit", wag: 0 }, lift: 0 };
}

// The cat on the sill: sitting, watching the lawn; a slow blink.
export function catLook(o, t) {
  const blink = o.gesture && o.gesture.includes("slow blink") ? 0.5 + 0.5 * Math.cos(t * 1.6) : 1;
  return { pose: "sit", eye: blink, flick: 0.5 + 0.5 * Math.sin(t * 1.1) };
}
