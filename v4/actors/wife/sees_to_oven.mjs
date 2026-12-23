// She sees to the oven when its timer buzzes (Steve 12-23: "She then hears
// the oven timer buzzer and carefully opens the oven and sees steam come
// out. She gently closes the oven"): she steps back off where she was and walks to her place beside the
// oven's door, to its side, clear of its swing and of the steam that will
// rise in front of it; presses the timer's button (it stops); takes the
// handle's near end and draws the door open, slowly ("she opens the
// oven"), only part way (OPEN); lets it rest there (a sprung oven door stays
// where it is left) and straightens, her face back from the steam, and
// looks; then takes the handle again and brings the door up gently till it
// shuts ("she closes the oven"), and her hand comes down. The oven is
// house/oven_works.mjs's. Metres, radians and seconds.
//
//   seesToOven(gait) -> tasks
//     "sees to the oven" { marks: { stance [x, z], facing } }

import { followPath } from "../../pace/follow_path.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { handleAt, buttonAt } from "../../furniture/oven.mjs";
import { OVEN } from "../../house/oven_works.mjs";
import { handsPose, restOf, STANDING_BEND, PLANNED } from "./hands.mjs";
import { handPlan } from "./hand_plan.mjs";

const WALK = 1.1;
// How far she opens it (radians), and how long it takes her, opening and shutting: careful, and gentle
// (Steve 12-23: "she opens it carefully, so only about half the angle as the current draft": 0.8 then).
const OPEN = 0.4, OPENING = 1.0, SHUTTING = 0.8;
// She looks in this long, standing back; where on the handle her hand takes it (metres right of its
// middle as the oven faces: its near end, the west, her side).
const LOOKS = 0.9, GRIP = 0.28;

export const seesToOven = (gait) => ({
  "sees to the oven"(me, view, s, mem) {
    const m = s.marks, free = { pose: { hands: 0, lean: 0, hip: 52, headTilt: 0 }, poseRates: PLANNED };
    if (!mem.there) {
      // (Up to her place from behind it, straight in: walking along the counter to it, her arm on its
      // side would catch its edge.)
      mem.points = mem.points ?? [[m.stance[0] - Math.sin(m.facing) * 0.35, m.stance[1] - Math.cos(m.facing) * 0.35], m.stance];
      const out = followPath(me, mem.points, mem, WALK, gait);
      if (out.done) mem.there = true;
      else return { walk: out, ...free };
    }
    if (!mem.facing) {
      if (!turnedTo(me, m.facing, 0.03, 0.1)) return { walk: { speed: 0, heading: m.facing }, ...free };
      mem.facing = true;
    }
    if (!mem.frames) {
      const rest = restOf(me, STANDING_BEND), handle = (a) => handleAt(OVEN, a, GRIP);
      let angle = 0;
      const door = (a) => ({ oven: { door: a } });
      // (Her left hand hangs free all through, at her side as she bends.)
      mem.frames = handPlan(me, { hands: [null, rest[1]], bend: STANDING_BEND, headTilt: 0 }, [
        // The timer's button: it stops.
        { right: buttonAt(OVEN), headTilt: 0.35, at: () => ({ oven: { silenced: true }, events: [{ name: "she silences the timer" }] }) },
        // The handle, and the door drawn open, slowly, part way.
        { right: handle(0) },
        { seconds: OPENING, path: (u) => [null, handle(OPEN * u)], during: (u) => { angle = OPEN * u; return { ...door(angle), ...(u < 0.2 && !mem.said ? ((mem.said = true), { events: [{ name: "she opens the oven" }] }) : {}) }; } },
        // She lets it rest there, straightens, and looks in, back from the steam.
        { right: "rest", bend: STANDING_BEND, headTilt: 0.25 },
        { right: "rest", bend: STANDING_BEND, seconds: LOOKS },
        // The handle again, and the door up, gently, till it shuts.
        { right: handle(OPEN), headTilt: 0.35 },
        { seconds: SHUTTING, path: (u) => [null, handle(OPEN * (1 - u))], during: (u) => door(OPEN * (1 - u)), at: () => ({ events: [{ name: "she closes the oven" }] }) },
        { right: "rest", bend: STANDING_BEND, headTilt: 0 },
      ]);
      mem.k = 0;
    }
    const f = mem.frames[mem.k++], last = mem.k >= mem.frames.length;
    const { hands, bend, headTilt, events, ...things } = f;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...(last ? { hands: 0 } : handsPose(me, hands)), ...bend, headTilt }, poseRates: PLANNED, ...things, events: events ?? [], done: last, keep: last };
  },
});
