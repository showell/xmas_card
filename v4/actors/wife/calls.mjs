// She calls someone from where she stands (Steve 12-23: she "says 'Honey,
// please help me with the oven!'"): she turns to face the way she calls
// (`facing`: toward the doorway he will come through), her right hand up
// beside her mouth, and says it: her words in a speech bubble
// (draw/speech.mjs) as long as they take to say (a beat, and PER_WORD a
// word), heard all through the house ("she calls him", loud). Then her hand
// comes down. Seconds.
//
//   calls(gait) -> tasks
//     "calls" { words, facing, sound }   sound: the name it is heard by ("she calls him")

import { turnedTo } from "../../pace/turning.mjs";
import { toWorld, handsPose, restOf, STANDING_BEND, PLANNED } from "./hands.mjs";
import { handPlan } from "./hand_plan.mjs";

const BEAT = 0.5, PER_WORD = 0.3;
// Her hand beside her mouth: [forward, up, right] of her, metres.
const MOUTH = [0.14, 1.12, 0.1];

export const sayingTime = (words) => BEAT + PER_WORD * words.split(/\s+/).length;

export const calls = () => ({
  calls(me, view, s, mem) {
    if (!mem.facing) {
      if (!turnedTo(me, s.facing, 0.03, 0.1)) return { walk: { speed: 0, heading: s.facing }, pose: { hands: 0, lean: 0, hip: 52, headTilt: 0 }, poseRates: PLANNED };
      mem.facing = true;
    }
    if (!mem.frames) {
      const rest = restOf(me, STANDING_BEND), says = sayingTime(s.words);
      mem.frames = handPlan(me, { hands: [null, rest[1]], bend: STANDING_BEND, headTilt: 0 }, [
        { right: toWorld(me, MOUTH), headTilt: -0.1, at: () => ({ says: { words: s.words, by: "wife" }, sounds: [{ name: s.sound, at: [me.x, me.z], loud: true }], events: [{ name: s.sound }] }) },
        { right: toWorld(me, MOUTH), seconds: says, bend: STANDING_BEND },
        { right: "rest", bend: STANDING_BEND, headTilt: 0, at: () => ({ says: { off: true } }) },
      ]);
      mem.k = 0;
    }
    const f = mem.frames[mem.k++], last = mem.k >= mem.frames.length;
    const { hands, bend, headTilt, events, sounds, ...things } = f;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...(last ? { hands: 0 } : handsPose(me, hands)), ...bend, headTilt }, poseRates: PLANNED, ...things, events: events ?? [], sounds: sounds ?? [], done: last, keep: last };
  },
});
