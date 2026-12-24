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

import { handleAt, buttonAt } from "../../furniture/oven.mjs";
import { OVEN } from "../../house/oven_works.mjs";
import { STANDING_BEND } from "./hands.mjs";
import { job } from "./job.mjs";

// How far she opens it (radians), and how long it takes her, opening and shutting: careful, and gentle
// (Steve 12-23: "she opens it carefully, so only about half the angle as the current draft": 0.8 then).
const OPEN = 0.4, OPENING = 1.0, SHUTTING = 0.8;
// She looks in this long, standing back; where on the handle her hand takes it (metres right of its
// middle as the oven faces: its near end, the west, her side).
const LOOKS = 0.9, GRIP = 0.28;

export const seesToOven = (gait) => ({
  "sees to the oven": job(gait, (me, view, s) => {
    const m = s.marks, handle = (a) => handleAt(OVEN, a, GRIP), door = (a) => ({ oven: { door: a } });
    let said = false;
    return {
      // (Up to her place from behind it, straight in: walking along the counter to it, her arm on its
      // side would catch its edge.)
      stance: m.stance, facing: m.facing, via: [[m.stance[0] - Math.sin(m.facing) * 0.35, m.stance[1] - Math.cos(m.facing) * 0.35]],
      // (Her left hand hangs free all through, at her side as she bends.)
      free: true,
      moves: () => [
        // The timer's button: it stops.
        { right: buttonAt(OVEN), headTilt: 0.35, at: () => ({ oven: { silenced: true }, events: [{ name: "she silences the timer" }] }) },
        // The handle, and the door drawn open, slowly, part way.
        { right: handle(0) },
        { seconds: OPENING, path: (u) => [null, handle(OPEN * u)], during: (u) => ({ ...door(OPEN * u), ...(!said ? ((said = true), { events: [{ name: "she opens the oven" }] }) : {}) }) },
        // She lets it rest there, straightens, and looks in, back from the steam.
        { right: "rest", bend: STANDING_BEND, headTilt: 0.25 },
        { right: "rest", bend: STANDING_BEND, seconds: LOOKS },
        // The handle again, and the door up, gently, till it shuts.
        { right: handle(OPEN), headTilt: 0.35 },
        { seconds: SHUTTING, path: (u) => [null, handle(OPEN * (1 - u))], during: (u) => door(OPEN * (1 - u)), at: () => ({ events: [{ name: "she closes the oven" }] }) },
        { right: "rest", bend: STANDING_BEND, headTilt: 0 },
      ],
    };
  }),
});
